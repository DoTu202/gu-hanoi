import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { emitSessionExpired } from "./sessionEvents";

export const STORAGE_KEYS = {
  ACCESS_TOKEN: "@hanoi_coffee_access_token",
  REFRESH_TOKEN: "@hanoi_coffee_refresh_token",
  USER_DATA: "@hanoi_coffee_user_data",
};

const IPV4_REGEX = /^\d{1,3}(\.\d{1,3}){3}$/;

function isTunnelDomain(host: string): boolean {
  return (
    host.endsWith(".on.expo.app") ||
    host.endsWith(".exp.direct") ||
    host.endsWith(".ngrok.io") ||
    host.endsWith(".ngrok-free.app") ||
    host.endsWith(".loca.lt")
  );
}

/**
 * Ordered candidate API URLs.
 * - Release build: only `EXPO_PUBLIC_API_URL` (https), baked in at build time. A missing or
 *   http URL throws at startup so a misconfigured build fails in QA instead of silently
 *   calling a developer machine.
 * - Development (Expo Go, simulators, emulators): `EXPO_PUBLIC_API_URL` if set, then the Metro
 *   host, `EXPO_PUBLIC_DEV_LAN_IP` (the backend machine's Wi-Fi IP, for physical devices in
 *   --tunnel mode), the Android emulator alias and localhost.
 */
export function getCandidateApiBaseUrls(): string[] {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (!__DEV__) {
    if (!envUrl || !envUrl.startsWith("https://")) {
      throw new Error(
        "EXPO_PUBLIC_API_URL phải là URL https của backend khi build bản phát hành (vd. https://api.example.com/api/v1)."
      );
    }
    return [envUrl];
  }

  const candidates: string[] = [];
  if (envUrl) {
    candidates.push(envUrl);
  }
  const devLanIp = process.env.EXPO_PUBLIC_DEV_LAN_IP?.trim();
  const devLanUrl = devLanIp && IPV4_REGEX.test(devLanIp) ? `http://${devLanIp}:3000/api/v1` : null;

  const debuggerHost =
    Constants.expoConfig?.hostUri ||
    (
      Constants as unknown as {
        manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } };
      }
    )?.manifest2?.extra?.expoGo?.debuggerHost;

  if (debuggerHost) {
    const host = debuggerHost.split(":")[0];
    if (host && IPV4_REGEX.test(host) && host !== "127.0.0.1") {
      // Standard LAN mode: debuggerHost is already the Mac's LAN IPv4
      candidates.push(`http://${host}:3000/api/v1`);
    } else if (host && isTunnelDomain(host)) {
      // Expo --tunnel mode:
      // 1) The backend machine's LAN IP, if configured (same Wi-Fi, no proxy hop)
      // 2) The Expo tunnel URL (proxied by metro.config.js -> 127.0.0.1:3000)
      if (devLanUrl) candidates.push(devLanUrl);
      candidates.push(`https://${host}/api/v1`);
      candidates.push(`http://${host}/api/v1`);
    }
  }

  // LAN IP and simulator loopbacks as fallbacks
  if (devLanUrl) candidates.push(devLanUrl);

  if (Platform.OS === "android") {
    candidates.push("http://10.0.2.2:3000/api/v1");
  }
  candidates.push("http://localhost:3000/api/v1");
  candidates.push("http://127.0.0.1:3000/api/v1");

  return Array.from(new Set(candidates));
}

export function resolveApiBaseUrl(): string {
  return getCandidateApiBaseUrls()[0];
}

export let API_BASE_URL = resolveApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 7000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Continue without authentication if local storage is unavailable.
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/** Đã có ít nhất một response từ `API_BASE_URL` hiện tại (tức là URL này trỏ tới đúng backend). */
let baseUrlConfirmed = false;

const IDEMPOTENT_METHODS = new Set(["get", "head", "options", "put", "delete"]);

/**
 * Có được gửi lại request sang URL ứng viên khác không.
 * - Chưa xác nhận URL nào: request gần như chắc chắn chưa tới server → được thử tiếp.
 * - Đã xác nhận URL: POST/PATCH bị timeout có thể đã được server xử lý, gửi lại sẽ tạo bản trùng
 *   (đánh giá, tin nhắn…). Chỉ thử tiếp khi kết nối không thành lập được (Network Error) hoặc 502.
 */
function canFailOver(error: AxiosError, method: string | undefined): boolean {
  if (!baseUrlConfirmed) return true;
  if (IDEMPOTENT_METHODS.has((method ?? "get").toLowerCase())) return true;
  return error.response?.status === 502 || error.code === AxiosError.ERR_NETWORK;
}

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Đổi refresh token lấy access token mới. Mọi request 401 đồng thời dùng chung một lần gọi
 * `/auth/refresh` (tránh rotate token nhiều lần). Thất bại thì xoá phiên và phát `sessionExpired`.
 */
function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const refreshToken = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
        if (!refreshToken) throw new Error("Missing refresh token");
        const refreshRes = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });
        const { accessToken, refreshToken: nextRefresh } = refreshRes.data;
        await AsyncStorage.multiSet([
          [STORAGE_KEYS.ACCESS_TOKEN, accessToken],
          [STORAGE_KEYS.REFRESH_TOKEN, nextRefresh],
        ]);
        return accessToken as string;
      } catch (error) {
        // Mất mạng / timeout: chưa biết refresh token còn hợp lệ không, nên giữ phiên để thử lại sau.
        // Chỉ đăng xuất khi server thực sự từ chối (có response) hoặc máy không còn refresh token.
        if (axios.isAxiosError(error) && !error.response) {
          return null;
        }
        await AsyncStorage.multiRemove([
          STORAGE_KEYS.ACCESS_TOKEN,
          STORAGE_KEYS.REFRESH_TOKEN,
          STORAGE_KEYS.USER_DATA,
        ]);
        emitSessionExpired();
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

// Automatically fail over across candidate API URLs on network errors, and refresh expired JWTs on 401.
apiClient.interceptors.response.use(
  (response) => {
    baseUrlConfirmed = true;
    return response;
  },
  async (error: AxiosError) => {
    // Backend trả lỗi HTTP (trừ 502 của proxy) nghĩa là URL đang dùng là đúng.
    if (error.response && error.response.status !== 502) {
      baseUrlConfirmed = true;
    }
    // Request bị huỷ chủ động (AbortSignal từ TanStack Query): không failover, không retry.
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
      _candidateIndex?: number;
    };

    // 1. Network error or 502 Bad Gateway -> try next candidate baseURL (LAN <-> Tunnel <-> Localhost)
    if (
      originalRequest &&
      (!error.response || error.response.status === 502) &&
      originalRequest.url &&
      canFailOver(error, originalRequest.method)
    ) {
      const candidates = getCandidateApiBaseUrls();
      // Request mới bắt đầu từ vị trí của URL nó đã dùng, để không quay lại các URL đã hỏng trước đó.
      const currentIndex =
        originalRequest._candidateIndex ??
        Math.max(0, candidates.indexOf(originalRequest.baseURL ?? ""));
      const nextIndex = currentIndex + 1;

      if (nextIndex < candidates.length) {
        const nextBaseUrl = candidates[nextIndex];
        originalRequest._candidateIndex = nextIndex;
        originalRequest.baseURL = nextBaseUrl;
        API_BASE_URL = nextBaseUrl;
        apiClient.defaults.baseURL = nextBaseUrl;
        baseUrlConfirmed = false;
        return apiClient(originalRequest);
      }
    }

    // 2. 401 Unauthorized -> refresh access token once (single-flight), then replay the request
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login") &&
      !originalRequest.url?.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;
      const newAccess = await refreshAccessToken();
      if (newAccess) {
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        }
        return apiClient(originalRequest);
      }
    }
    return Promise.reject(error);
  }
);

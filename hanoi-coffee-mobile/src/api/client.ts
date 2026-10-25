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

// Local Mac LAN IP detected on en0 for physical devices when Expo runs in --tunnel mode
const MAC_LAN_FALLBACK_IP = "10.255.177.132";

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

// Build ordered candidate API URLs for Expo Go (LAN & Tunnel), iOS Simulator, and Android Emulator.
export function getCandidateApiBaseUrls(): string[] {
  const candidates: string[] = [];

  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    candidates.push(envUrl.replace(/\/+$/, ""));
  }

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
      // 1) Try Mac LAN IP directly first (works immediately on same Wi-Fi without restarting Metro)
      // 2) Fallback to Expo Tunnel URL (proxied by metro.config.js -> 127.0.0.1:3000)
      candidates.push(`http://${MAC_LAN_FALLBACK_IP}:3000/api/v1`);
      candidates.push(`https://${host}/api/v1`);
      candidates.push(`http://${host}/api/v1`);
    }
  }

  // Always include Mac LAN IP and simulator loopbacks as safety fallbacks
  candidates.push(`http://${MAC_LAN_FALLBACK_IP}:3000/api/v1`);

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
      } catch {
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
  (response) => response,
  async (error: AxiosError) => {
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
      originalRequest.url
    ) {
      const candidates = getCandidateApiBaseUrls();
      const nextIndex = (originalRequest._candidateIndex ?? 0) + 1;

      if (nextIndex < candidates.length) {
        const nextBaseUrl = candidates[nextIndex];
        originalRequest._candidateIndex = nextIndex;
        originalRequest.baseURL = nextBaseUrl;
        API_BASE_URL = nextBaseUrl;
        apiClient.defaults.baseURL = nextBaseUrl;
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

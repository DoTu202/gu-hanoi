import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";

type ClientModule = typeof import("../client");
type Adapter = (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>;

const ok = (config: InternalAxiosRequestConfig, data: unknown = {}): AxiosResponse => ({
  data,
  status: 200,
  statusText: "OK",
  headers: {},
  config,
});

const httpError = (config: InternalAxiosRequestConfig, status: number) =>
  new AxiosError(`HTTP ${status}`, "ERR_BAD_RESPONSE", config, null, {
    data: {},
    status,
    statusText: "",
    headers: {},
    config,
  });

const networkError = (config: InternalAxiosRequestConfig) =>
  new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);

/**
 * Nạp lại `client.ts` cho mỗi test: module giữ `API_BASE_URL` và `refreshInFlight` ở cấp module.
 * `adapter` thay cho tầng mạng của axios, ghi lại mọi request đã gửi.
 */
function loadClient(adapter: Adapter) {
  let client!: ClientModule;
  let events!: typeof import("../sessionEvents");
  let isolatedAxios!: typeof axios;
  jest.isolateModules(() => {
    client = require("../client");
    events = require("../sessionEvents");
    isolatedAxios = require("axios").default;
  });
  const sent: InternalAxiosRequestConfig[] = [];
  client.apiClient.defaults.adapter = (config) => {
    sent.push({ ...config, headers: config.headers });
    return adapter(config);
  };
  // `/auth/refresh` đi qua `axios.post` của bản axios mà client đã nạp.
  const mockRefresh = () => jest.spyOn(isolatedAxios, "post");
  return { ...client, ...events, sent, mockRefresh };
}

const DEV_LAN_IP = "192.168.1.20";
const ACCESS = "hanoi_coffee.access_token";
const REFRESH = "hanoi_coffee.refresh_token";

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
  // Ba URL ứng viên ở chế độ dev: LAN IP, localhost, 127.0.0.1.
  process.env.EXPO_PUBLIC_DEV_LAN_IP = DEV_LAN_IP;
  delete process.env.EXPO_PUBLIC_API_URL;
});

afterAll(() => {
  delete process.env.EXPO_PUBLIC_DEV_LAN_IP;
});

describe("URL backend theo môi trường", () => {
  const globalWithDev = globalThis as unknown as { __DEV__: boolean };
  const asRelease = <T,>(fn: () => T): T => {
    globalWithDev.__DEV__ = false;
    try {
      return fn();
    } finally {
      globalWithDev.__DEV__ = true;
    }
  };

  it("bản phát hành chỉ dùng EXPO_PUBLIC_API_URL, không thử IP LAN hay localhost", () => {
    process.env.EXPO_PUBLIC_API_URL = "https://api.guhanoi.vn/api/v1/";
    const urls = asRelease(() => loadClient(async (c) => ok(c)).getCandidateApiBaseUrls());
    expect(urls).toEqual(["https://api.guhanoi.vn/api/v1"]);
  });

  it("bản phát hành thiếu URL hoặc dùng http thì báo lỗi ngay khi mở app", () => {
    expect(() => asRelease(() => loadClient(async (c) => ok(c)))).toThrow(/EXPO_PUBLIC_API_URL/);
    process.env.EXPO_PUBLIC_API_URL = "http://10.0.0.5:3000/api/v1";
    expect(() => asRelease(() => loadClient(async (c) => ok(c)))).toThrow(/https/);
  });

  it("dev: EXPO_PUBLIC_API_URL đứng đầu, rồi IP LAN cấu hình, rồi localhost", () => {
    process.env.EXPO_PUBLIC_API_URL = "http://10.0.0.5:3000/api/v1";
    const urls = loadClient(async (c) => ok(c)).getCandidateApiBaseUrls();
    expect(urls[0]).toBe("http://10.0.0.5:3000/api/v1");
    expect(urls).toContain(`http://${DEV_LAN_IP}:3000/api/v1`);
  });

  it("dev: không cấu hình hoặc IP LAN sai định dạng thì không có IP viết cứng nào", () => {
    delete process.env.EXPO_PUBLIC_DEV_LAN_IP;
    expect(loadClient(async (c) => ok(c)).getCandidateApiBaseUrls()).toEqual([
      "http://localhost:3000/api/v1",
      "http://127.0.0.1:3000/api/v1",
    ]);
    process.env.EXPO_PUBLIC_DEV_LAN_IP = "may-cua-tu.local";
    expect(loadClient(async (c) => ok(c)).getCandidateApiBaseUrls()).toHaveLength(2);
  });
});

describe("apiClient", () => {
  it("gắn access token đã lưu vào header Authorization", async () => {
    await SecureStore.setItemAsync(ACCESS, "token-A");
    const { apiClient, sent } = loadClient(async (config) => ok(config));

    await apiClient.get("/auth/me");

    expect(sent[0].headers.Authorization).toBe("Bearer token-A");
  });

  it("token lưu ở bản cũ (AsyncStorage, không mã hoá) được chuyển sang SecureStore rồi xoá", async () => {
    await AsyncStorage.multiSet([
      ["@hanoi_coffee_access_token", "legacy-access"],
      ["@hanoi_coffee_refresh_token", "legacy-refresh"],
      ["@hanoi_coffee_user_data", '{"email":"user@gu.vn"}'],
    ]);
    const { apiClient, sent } = loadClient(async (config) => ok(config));

    await apiClient.get("/auth/me");

    // Người dùng không bị đăng xuất khi cập nhật app.
    expect(sent[0].headers.Authorization).toBe("Bearer legacy-access");
    expect(await SecureStore.getItemAsync(REFRESH)).toBe("legacy-refresh");
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });

  it("danh sách URL ứng viên không trùng lặp và kết thúc bằng localhost", () => {
    const { getCandidateApiBaseUrls } = loadClient(async (config) => ok(config));
    const urls = getCandidateApiBaseUrls();
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls[urls.length - 1]).toBe("http://127.0.0.1:3000/api/v1");
  });

  it("lỗi mạng thì thử URL ứng viên tiếp theo và ghi nhớ URL chạy được", async () => {
    const { apiClient, getCandidateApiBaseUrls, sent } = loadClient(async (config) =>
      config.baseURL === "http://localhost:3000/api/v1" ? ok(config, { ok: true }) : Promise.reject(networkError(config))
    );
    const urls = getCandidateApiBaseUrls();

    const res = await apiClient.get("/shops/styles");

    expect(res.data).toEqual({ ok: true });
    expect(sent.map((c) => c.baseURL)).toEqual(urls.slice(0, urls.indexOf("http://localhost:3000/api/v1") + 1));
    expect(apiClient.defaults.baseURL).toBe("http://localhost:3000/api/v1");
  });

  it("hết URL ứng viên thì trả lỗi mạng cho caller", async () => {
    const { apiClient, getCandidateApiBaseUrls, sent } = loadClient(async (config) =>
      Promise.reject(networkError(config))
    );

    await expect(apiClient.get("/shops/styles")).rejects.toMatchObject({ code: "ERR_NETWORK" });
    expect(sent).toHaveLength(getCandidateApiBaseUrls().length);
  });

  it("request bị huỷ (AbortSignal) không failover", async () => {
    const { apiClient, sent } = loadClient(async () => Promise.reject(new axios.CanceledError()));
    // CanceledError của bản axios chính vẫn được isCancel nhận ra (kiểm tra cờ __CANCEL__).
    await expect(apiClient.get("/shops/nearby")).rejects.toBeInstanceOf(axios.CanceledError);
    expect(sent).toHaveLength(1);
  });

  describe("chống gửi trùng khi failover", () => {
    const timeoutError = (config: InternalAxiosRequestConfig) =>
      new AxiosError("timeout of 7000ms exceeded", AxiosError.ECONNABORTED, config);

    /** Request đầu tiên thành công (xác nhận URL), các request sau chạy theo `next`. */
    const confirmedThen = (next: Adapter) => {
      let first = true;
      return loadClient(async (config) => {
        if (first) {
          first = false;
          return ok(config);
        }
        return next(config);
      });
    };

    it("đã có response từ backend thì POST bị timeout KHÔNG được gửi lại", async () => {
      const { apiClient, sent } = confirmedThen(async (config) => Promise.reject(timeoutError(config)));
      await apiClient.get("/auth/me");

      await expect(apiClient.post("/shops/s1/reviews", { drinkRating: 9 })).rejects.toMatchObject({
        code: "ECONNABORTED",
      });
      expect(sent.filter((c) => c.method === "post")).toHaveLength(1);
    });

    it("PATCH bị timeout cũng không được gửi lại", async () => {
      const { apiClient, sent } = confirmedThen(async (config) => Promise.reject(timeoutError(config)));
      await apiClient.get("/auth/me");

      await expect(apiClient.patch("/merchant/shops/s1", {})).rejects.toBeDefined();
      expect(sent.filter((c) => c.method === "patch")).toHaveLength(1);
    });

    it("GET bị timeout vẫn thử URL tiếp theo (đọc dữ liệu không tạo bản trùng)", async () => {
      const { apiClient, sent } = confirmedThen(async (config) =>
        config.baseURL === "http://localhost:3000/api/v1" ? ok(config) : Promise.reject(timeoutError(config))
      );
      await apiClient.get("/auth/me");

      await expect(apiClient.get("/shops/styles")).resolves.toBeDefined();
      expect(sent.filter((c) => c.url === "/shops/styles").length).toBeGreaterThan(1);
    });

    it("POST lỗi kết nối (Network Error) hoặc 502 vẫn thử URL tiếp theo vì chưa tới backend", async () => {
      let calls = 0;
      const { apiClient } = confirmedThen(async (config) => {
        calls += 1;
        if (calls === 1) return Promise.reject(networkError(config));
        if (calls === 2) return Promise.reject(httpError(config, 502));
        return ok(config, { sent: true });
      });
      await apiClient.get("/auth/me");

      await expect(apiClient.post("/chat/conversations/s1/messages", {})).resolves.toMatchObject({
        data: { sent: true },
      });
    });

    it("chưa xác nhận được URL nào (mở app lần đầu) thì POST đăng nhập bị timeout vẫn thử tiếp", async () => {
      const { apiClient } = loadClient(async (config) =>
        config.baseURL === "http://localhost:3000/api/v1"
          ? ok(config, { accessToken: "a" })
          : Promise.reject(timeoutError(config))
      );

      await expect(apiClient.post("/auth/login", {})).resolves.toMatchObject({
        data: { accessToken: "a" },
      });
    });

    it("request mới không quay lại các URL đã hỏng trước đó", async () => {
      let localhostUp = true;
      const { apiClient, getCandidateApiBaseUrls, sent } = loadClient(async (config) => {
        if (config.baseURL === "http://localhost:3000/api/v1" && localhostUp) return ok(config);
        if (config.baseURL === "http://127.0.0.1:3000/api/v1") return ok(config);
        return Promise.reject(networkError(config));
      });
      const urls = getCandidateApiBaseUrls();
      await apiClient.get("/auth/me"); // tìm ra localhost
      localhostUp = false;
      sent.length = 0;

      await apiClient.get("/shops/styles");

      expect(sent.map((c) => c.baseURL)).toEqual([
        "http://localhost:3000/api/v1",
        "http://127.0.0.1:3000/api/v1",
      ]);
      expect(urls.indexOf("http://127.0.0.1:3000/api/v1")).toBe(urls.length - 1);
    });
  });

  describe("401 và refresh token", () => {
    beforeEach(async () => {
      await SecureStore.setItemAsync(ACCESS, "old-access");
      await SecureStore.setItemAsync(REFRESH, "old-refresh");
    });

    it("các request 401 đồng thời chỉ refresh một lần rồi gửi lại bằng token mới", async () => {
      const { apiClient, sent, mockRefresh } = loadClient(async (config) =>
        config.headers.Authorization === "Bearer new-access"
          ? ok(config, { url: config.url })
          : Promise.reject(httpError(config, 401))
      );
      const refresh = mockRefresh().mockResolvedValue({
        data: { accessToken: "new-access", refreshToken: "new-refresh" },
      });

      const [a, b] = await Promise.all([apiClient.get("/auth/me"), apiClient.get("/notifications")]);

      expect(a.data).toEqual({ url: "/auth/me" });
      expect(b.data).toEqual({ url: "/notifications" });
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(refresh.mock.calls[0][1]).toEqual({ refreshToken: "old-refresh" });
      expect(sent).toHaveLength(4);
      expect(await SecureStore.getItemAsync(ACCESS)).toBe("new-access");
      expect(await SecureStore.getItemAsync(REFRESH)).toBe("new-refresh");
    });

    it("refresh token bị từ chối thì xoá phiên và phát sự kiện hết phiên", async () => {
      const { apiClient, onSessionExpired, mockRefresh } = loadClient(async (config) =>
        Promise.reject(httpError(config, 401))
      );
      mockRefresh().mockRejectedValue(httpError({ headers: {} } as InternalAxiosRequestConfig, 401));
      const expired = jest.fn();
      onSessionExpired(expired);

      await expect(apiClient.get("/auth/me")).rejects.toMatchObject({ response: { status: 401 } });

      expect(expired).toHaveBeenCalledTimes(1);
      expect(await SecureStore.getItemAsync(ACCESS)).toBeNull();
      expect(await SecureStore.getItemAsync(REFRESH)).toBeNull();
    });

    it("mất mạng lúc refresh thì KHÔNG đăng xuất người dùng", async () => {
      const { apiClient, onSessionExpired, mockRefresh } = loadClient(async (config) =>
        Promise.reject(httpError(config, 401))
      );
      mockRefresh().mockRejectedValue(networkError({ headers: {} } as InternalAxiosRequestConfig));
      const expired = jest.fn();
      onSessionExpired(expired);

      await expect(apiClient.get("/auth/me")).rejects.toBeDefined();

      expect(expired).not.toHaveBeenCalled();
      expect(await SecureStore.getItemAsync(REFRESH)).toBe("old-refresh");
    });

    it("sai mật khẩu khi đăng nhập (401 từ /auth/login) không kích hoạt refresh", async () => {
      const { apiClient, mockRefresh } = loadClient(async (config) =>
        Promise.reject(httpError(config, 401))
      );
      const refresh = mockRefresh();

      await expect(apiClient.post("/auth/login", {})).rejects.toMatchObject({
        response: { status: 401 },
      });
      expect(refresh).not.toHaveBeenCalled();
    });

    it("request đã gửi lại sau refresh mà vẫn 401 thì không lặp vô hạn", async () => {
      const { apiClient, sent, mockRefresh } = loadClient(async (config) =>
        Promise.reject(httpError(config, 401))
      );
      const refresh = mockRefresh().mockResolvedValue({
        data: { accessToken: "new-access", refreshToken: "new-refresh" },
      });

      await expect(apiClient.get("/admin/users")).rejects.toMatchObject({ response: { status: 401 } });
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(sent).toHaveLength(2);
    });
  });
});

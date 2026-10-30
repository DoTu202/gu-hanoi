const mockSignIn = jest.fn();
const mockConfigure = jest.fn();
jest.mock(
  "@react-native-google-signin/google-signin",
  () => ({
    GoogleSignin: {
      configure: (...args: unknown[]) => mockConfigure(...args),
      hasPlayServices: jest.fn(async () => true),
      signIn: (...args: unknown[]) => mockSignIn(...args),
      signOut: jest.fn(async () => null),
    },
    statusCodes: { SIGN_IN_CANCELLED: "CANCELLED", IN_PROGRESS: "IN_PROGRESS" },
    isErrorWithCode: (e: unknown) => typeof (e as { code?: unknown })?.code === "string",
  }),
  { virtual: false }
);

type GoogleModule = typeof import("../googleSignIn");

// Assigning undefined to process.env stores the string "undefined".
const setClientId = (id?: string) => {
  if (id) process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = id;
  else delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
};

// Each case loads the module fresh: WEB_CLIENT_ID and Platform are read at import time.
const load = (opts: { os: "android" | "ios"; expoGo?: boolean; clientId?: string }): GoogleModule => {
  let mod!: GoogleModule;
  jest.isolateModules(() => {
    setClientId(opts.clientId);
    const rn = require("react-native");
    rn.Platform.OS = opts.os;
    const constants = require("expo-constants");
    constants.default.executionEnvironment = opts.expoGo ? "storeClient" : "standalone";
    mod = require("../googleSignIn");
  });
  return mod;
};

// Read inside the isolated registry: Platform.OS doesn't keep the override outside it.
const availableOn = (opts: Parameters<typeof load>[0]): boolean => {
  let available = false;
  jest.isolateModules(() => {
    setClientId(opts.clientId);
    require("react-native").Platform.OS = opts.os;
    require("expo-constants").default.executionEnvironment = opts.expoGo ? "storeClient" : "standalone";
    available = require("../googleSignIn").isGoogleSignInAvailable();
  });
  return available;
};

afterEach(() => {
  delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  mockSignIn.mockReset();
});

describe("googleSignIn", () => {
  it("chỉ bật trên bản build Android có client ID", () => {
    expect(availableOn({ os: "android", clientId: "web-id" })).toBe(true);
    expect(availableOn({ os: "android", expoGo: true, clientId: "web-id" })).toBe(false);
    expect(availableOn({ os: "ios", clientId: "web-id" })).toBe(false);
    expect(availableOn({ os: "android" })).toBe(false);
  });

  it("trả ID token và cấu hình webClientId một lần", async () => {
    const mod = load({ os: "android", clientId: "web-id" });
    mockSignIn.mockResolvedValue({ type: "success", data: { idToken: "id-token-1" } });

    expect(await mod.signInWithGoogle()).toBe("id-token-1");
    expect(await mod.signInWithGoogle()).toBe("id-token-1");
    expect(mockConfigure).toHaveBeenLastCalledWith({ webClientId: "web-id" });
  });

  it("huỷ chọn tài khoản thì trả null, lỗi khác thì ném ra", async () => {
    const mod = load({ os: "android", clientId: "web-id" });
    mockSignIn.mockResolvedValueOnce({ type: "cancelled", data: null });
    expect(await mod.signInWithGoogle()).toBeNull();

    mockSignIn.mockRejectedValueOnce({ code: "CANCELLED" });
    expect(await mod.signInWithGoogle()).toBeNull();

    mockSignIn.mockRejectedValueOnce(new Error("DEVELOPER_ERROR"));
    await expect(mod.signInWithGoogle()).rejects.toThrow("DEVELOPER_ERROR");
  });
});

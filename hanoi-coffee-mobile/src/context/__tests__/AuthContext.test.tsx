import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { apiClient } from "../../api/client";
import { emitSessionExpired } from "../../api/sessionEvents";
import { queryClient } from "../../api/queryClient";
import {
  forgetPushToken,
  registerForPushNotifications,
  unregisterPushNotifications,
} from "../../notifications/pushRegistration";
import { AuthProvider, useAuth } from "../AuthContext";

jest.mock("../../api/client", () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));
jest.mock("../../notifications/pushRegistration", () => ({
  registerForPushNotifications: jest.fn(async () => null),
  unregisterPushNotifications: jest.fn(async () => undefined),
  forgetPushToken: jest.fn(async () => undefined),
}));

const api = apiClient as unknown as Record<"get" | "post" | "patch" | "delete", jest.Mock>;
const ACCESS = "hanoi_coffee.access_token";
const REFRESH = "hanoi_coffee.refresh_token";
const ME = { id: "u1", email: "user@hanoicoffee.vn", fullName: "Gu User", role: "USER" };

const renderAuth = async () => {
  const hook = await renderHook(() => useAuth(), {
    wrapper: ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>,
  });
  await waitFor(() => expect(hook.result.current.isLoadingAuth).toBe(false));
  return hook.result;
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  api.get.mockResolvedValue({ data: ME });
  api.post.mockResolvedValue({ data: {} });
});

describe("AuthContext", () => {
  it("useAuth ngoài Provider báo lỗi rõ ràng", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useAuth())).rejects.toThrow(/AuthProvider/);
    jest.restoreAllMocks();
  });

  it("mở app không có token thì không gọi API và chưa đăng nhập", async () => {
    const auth = await renderAuth();
    expect(auth.current.user).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("mở app có token đã lưu thì khôi phục phiên và đăng ký push", async () => {
    await SecureStore.setItemAsync(ACCESS, "a");
    const auth = await renderAuth();
    expect(auth.current.user).toEqual(ME);
    expect(api.get).toHaveBeenCalledWith("/auth/me");
    await waitFor(() => expect(registerForPushNotifications).toHaveBeenCalled());
  });

  it("token đã lưu nhưng /auth/me lỗi thì về trạng thái chưa đăng nhập", async () => {
    await SecureStore.setItemAsync(ACCESS, "a");
    api.get.mockRejectedValue(new Error("401"));
    const auth = await renderAuth();
    expect(auth.current.user).toBeNull();
  });

  it("đăng nhập chuẩn hoá email, lưu token và tải hồ sơ", async () => {
    api.post.mockResolvedValue({ data: { accessToken: "acc", refreshToken: "ref" } });
    const auth = await renderAuth();

    await act(() => auth.current.login("  User@HanoiCoffee.VN ", "Password@123"));

    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "user@hanoicoffee.vn",
      password: "Password@123",
    });
    expect(await SecureStore.getItemAsync(ACCESS)).toBe("acc");
    expect(await SecureStore.getItemAsync(REFRESH)).toBe("ref");
    // Hồ sơ (có email) không còn được lưu dạng rõ trên máy.
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
    expect(auth.current.user).toEqual(ME);
  });

  it("đăng nhập thất bại thì ném lỗi cho màn hình và không lưu gì", async () => {
    api.post.mockRejectedValue({ response: { status: 401 } });
    const auth = await renderAuth();
    await expect(act(() => auth.current.login("a@b.vn", "sai"))).rejects.toEqual({
      response: { status: 401 },
    });
    expect(await SecureStore.getItemAsync(ACCESS)).toBeNull();
    expect(auth.current.user).toBeNull();
  });

  it("đăng xuất gỡ push trước, rồi xoá phiên và cache kể cả khi request lỗi", async () => {
    await SecureStore.setItemAsync(ACCESS, "a");
    const auth = await renderAuth();
    const clear = jest.spyOn(queryClient, "clear");
    api.post.mockRejectedValue(new Error("offline"));

    await act(() => auth.current.logout());

    expect(unregisterPushNotifications).toHaveBeenCalled();
    expect(auth.current.user).toBeNull();
    expect(await SecureStore.getItemAsync(ACCESS)).toBeNull();
    expect(clear).toHaveBeenCalled();
  });

  it("phiên hết hạn (interceptor phát sự kiện) thì đưa về màn đăng nhập", async () => {
    await SecureStore.setItemAsync(ACCESS, "a");
    const auth = await renderAuth();
    expect(auth.current.user).not.toBeNull();

    await act(async () => emitSessionExpired());
    expect(auth.current.user).toBeNull();
  });

  it("đổi mật khẩu lưu cặp token mới và trả thông báo của server", async () => {
    api.post.mockResolvedValue({
      data: { accessToken: "acc2", refreshToken: "ref2", message: "Đã đổi mật khẩu" },
    });
    const auth = await renderAuth();

    let message = "";
    await act(async () => {
      message = await auth.current.changePassword("cũ", "mới123");
    });

    expect(message).toBe("Đã đổi mật khẩu");
    expect(await SecureStore.getItemAsync(ACCESS)).toBe("acc2");
  });

  it("xoá tài khoản không gọi /auth/logout, chỉ quên push token và xoá phiên", async () => {
    await SecureStore.setItemAsync(ACCESS, "a");
    api.delete.mockResolvedValue({});
    const auth = await renderAuth();

    await act(() => auth.current.deleteAccount("Password@123"));

    expect(api.delete).toHaveBeenCalledWith("/auth/me", { data: { password: "Password@123" } });
    expect(api.post).not.toHaveBeenCalledWith("/auth/logout");
    expect(forgetPushToken).toHaveBeenCalled();
    expect(auth.current.user).toBeNull();
  });

  it("đăng ký: chưa lưu token, chưa đăng nhập; trả email cần xác minh", async () => {
    api.post.mockResolvedValue({ data: { verificationRequired: true, email: "new@gu.vn" } });
    const auth = await renderAuth();

    let pending = { email: "" };
    await act(async () => {
      pending = await auth.current.register({
        email: " New@Gu.VN ",
        password: "Test1234!",
        fullName: "Gu",
      });
    });

    expect(api.post).toHaveBeenCalledWith(
      "/auth/register",
      expect.objectContaining({ email: "new@gu.vn" })
    );
    expect(pending).toEqual({ email: "new@gu.vn" });
    expect(await SecureStore.getItemAsync(ACCESS)).toBeNull();
    expect(auth.current.user).toBeNull();
  });

  it("nhập đúng mã xác minh: lưu token và vào app", async () => {
    api.post.mockResolvedValue({ data: { accessToken: "accV", refreshToken: "refV" } });
    const auth = await renderAuth();

    await act(() => auth.current.verifyEmail(" New@Gu.vn", "654321"));

    expect(api.post).toHaveBeenCalledWith("/auth/verify-email", {
      email: "new@gu.vn",
      code: "654321",
    });
    expect(await SecureStore.getItemAsync(ACCESS)).toBe("accV");
    expect(auth.current.user).toEqual(ME);
  });

  it("quên mật khẩu: gửi email đã chuẩn hoá, trả thông báo của server", async () => {
    api.post.mockResolvedValue({ data: { message: "Nếu email này đã đăng ký..." } });
    const auth = await renderAuth();

    let message = "";
    await act(async () => {
      message = await auth.current.requestPasswordReset(" Me@Gu.VN ");
    });

    expect(api.post).toHaveBeenCalledWith("/auth/forgot-password", { email: "me@gu.vn" });
    expect(message).toBe("Nếu email này đã đăng ký...");
  });

  it("đặt lại mật khẩu bằng mã: lưu token mới và vào app luôn", async () => {
    api.post.mockResolvedValue({ data: { accessToken: "acc3", refreshToken: "ref3" } });
    const auth = await renderAuth();

    await act(() => auth.current.resetPassword("Me@Gu.vn", "123456", "MatKhauMoi9"));

    expect(api.post).toHaveBeenCalledWith("/auth/reset-password", {
      email: "me@gu.vn",
      code: "123456",
      newPassword: "MatKhauMoi9",
    });
    expect(await SecureStore.getItemAsync(ACCESS)).toBe("acc3");
    expect(await SecureStore.getItemAsync(REFRESH)).toBe("ref3");
    expect(auth.current.user).toEqual(ME);
  });

  it("đăng nhập Google: gửi ID token (vai trò, tên quán chỉ khi là chủ quán) và lưu token", async () => {
    api.post.mockResolvedValue({ data: { accessToken: "accG", refreshToken: "refG" } });
    const auth = await renderAuth();

    await act(() => auth.current.loginWithGoogle("google-id-token", "USER", "Bỏ qua"));
    expect(api.post).toHaveBeenLastCalledWith("/auth/google", {
      idToken: "google-id-token",
      role: "USER",
      businessName: undefined,
    });

    await act(() => auth.current.loginWithGoogle("google-id-token", "SHOP_OWNER", " Nomi "));
    expect(api.post).toHaveBeenLastCalledWith("/auth/google", {
      idToken: "google-id-token",
      role: "SHOP_OWNER",
      businessName: "Nomi",
    });
    expect(await SecureStore.getItemAsync(ACCESS)).toBe("accG");
    expect(auth.current.user).toEqual(ME);
  });

  it("xoá tài khoản Google (không mật khẩu) không gửi mật khẩu", async () => {
    await SecureStore.setItemAsync(ACCESS, "a");
    api.delete.mockResolvedValue({});
    const auth = await renderAuth();

    await act(() => auth.current.deleteAccount());

    expect(api.delete).toHaveBeenCalledWith("/auth/me", { data: {} });
    expect(auth.current.user).toBeNull();
  });

  it("cập nhật hồ sơ gu tải lại hồ sơ và làm mới gợi ý quán", async () => {
    api.patch.mockResolvedValue({});
    const auth = await renderAuth();
    const invalidate = jest.spyOn(queryClient, "invalidateQueries");

    await act(() => auth.current.updateTasteProfile({ preferredDistricts: ["Tây Hồ"] } as never));

    expect(api.patch).toHaveBeenCalledWith("/auth/me/taste-profile", {
      preferredDistricts: ["Tây Hồ"],
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["shops"] });
  });
});

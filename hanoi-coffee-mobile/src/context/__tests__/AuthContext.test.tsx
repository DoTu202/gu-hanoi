import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
  STORAGE_KEYS: {
    ACCESS_TOKEN: "@hanoi_coffee_access_token",
    REFRESH_TOKEN: "@hanoi_coffee_refresh_token",
    USER_DATA: "@hanoi_coffee_user_data",
  },
  apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));
jest.mock("../../notifications/pushRegistration", () => ({
  registerForPushNotifications: jest.fn(async () => null),
  unregisterPushNotifications: jest.fn(async () => undefined),
  forgetPushToken: jest.fn(async () => undefined),
}));

const api = apiClient as unknown as Record<"get" | "post" | "patch" | "delete", jest.Mock>;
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
    await AsyncStorage.setItem("@hanoi_coffee_access_token", "a");
    const auth = await renderAuth();
    expect(auth.current.user).toEqual(ME);
    expect(api.get).toHaveBeenCalledWith("/auth/me");
    await waitFor(() => expect(registerForPushNotifications).toHaveBeenCalled());
  });

  it("token đã lưu nhưng /auth/me lỗi thì về trạng thái chưa đăng nhập", async () => {
    await AsyncStorage.setItem("@hanoi_coffee_access_token", "a");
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
    expect(await AsyncStorage.getItem("@hanoi_coffee_access_token")).toBe("acc");
    expect(await AsyncStorage.getItem("@hanoi_coffee_refresh_token")).toBe("ref");
    expect(JSON.parse((await AsyncStorage.getItem("@hanoi_coffee_user_data"))!)).toEqual(ME);
    expect(auth.current.user).toEqual(ME);
  });

  it("đăng nhập thất bại thì ném lỗi cho màn hình và không lưu gì", async () => {
    api.post.mockRejectedValue({ response: { status: 401 } });
    const auth = await renderAuth();
    await expect(act(() => auth.current.login("a@b.vn", "sai"))).rejects.toEqual({
      response: { status: 401 },
    });
    expect(await AsyncStorage.getItem("@hanoi_coffee_access_token")).toBeNull();
    expect(auth.current.user).toBeNull();
  });

  it("đăng xuất gỡ push trước, rồi xoá phiên và cache kể cả khi request lỗi", async () => {
    await AsyncStorage.setItem("@hanoi_coffee_access_token", "a");
    const auth = await renderAuth();
    const clear = jest.spyOn(queryClient, "clear");
    api.post.mockRejectedValue(new Error("offline"));

    await act(() => auth.current.logout());

    expect(unregisterPushNotifications).toHaveBeenCalled();
    expect(auth.current.user).toBeNull();
    expect(await AsyncStorage.getItem("@hanoi_coffee_access_token")).toBeNull();
    expect(clear).toHaveBeenCalled();
  });

  it("phiên hết hạn (interceptor phát sự kiện) thì đưa về màn đăng nhập", async () => {
    await AsyncStorage.setItem("@hanoi_coffee_access_token", "a");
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
    expect(await AsyncStorage.getItem("@hanoi_coffee_access_token")).toBe("acc2");
  });

  it("xoá tài khoản không gọi /auth/logout, chỉ quên push token và xoá phiên", async () => {
    await AsyncStorage.setItem("@hanoi_coffee_access_token", "a");
    api.delete.mockResolvedValue({});
    const auth = await renderAuth();

    await act(() => auth.current.deleteAccount("Password@123"));

    expect(api.delete).toHaveBeenCalledWith("/auth/me", { data: { password: "Password@123" } });
    expect(api.post).not.toHaveBeenCalledWith("/auth/logout");
    expect(forgetPushToken).toHaveBeenCalled();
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

import { apiClient } from "../client";
import {
  AuthResponse,
  ChangePasswordResponse,
  UpdateProfilePayload,
  UserProfile,
} from "../../types/api.types";

/**
 * Tài khoản của người dùng đang đăng nhập. Lưu token/xoá phiên do AuthContext đảm nhiệm.
 * Sai mật khẩu trả 400 (không phải 401) nên interceptor không tự refresh rồi gửi lại.
 */
export const accountApi = {
  async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    const res = await apiClient.patch<UserProfile>("/auth/me", payload);
    return res.data;
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<ChangePasswordResponse> {
    const res = await apiClient.post<ChangePasswordResponse>("/auth/change-password", {
      currentPassword,
      newPassword,
    });
    return res.data;
  },

  async deleteAccount(password?: string): Promise<void> {
    await apiClient.delete("/auth/me", { data: password ? { password } : {} });
  },

  /** Mã xác minh gửi lúc đăng ký; đúng mã thì server trả cặp token như khi đăng nhập. */
  async verifyEmail(email: string, code: string): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>("/auth/verify-email", { email, code });
    return res.data;
  },

  async resendVerification(email: string): Promise<void> {
    await apiClient.post("/auth/resend-verification", { email });
  },

  /** Gửi mã 6 số qua email. Server trả cùng một thông báo dù email có đăng ký hay không. */
  async requestPasswordReset(email: string): Promise<string> {
    const res = await apiClient.post<{ message: string }>("/auth/forgot-password", { email });
    return res.data.message;
  },

  /** Đúng mã thì server đổi mật khẩu và trả cặp token như khi đăng nhập. */
  async resetPassword(email: string, code: string, newPassword: string): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>("/auth/reset-password", {
      email,
      code,
      newPassword,
    });
    return res.data;
  },
};

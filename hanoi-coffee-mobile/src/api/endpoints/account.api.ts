import { apiClient } from "../client";
import {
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

  async deleteAccount(password: string): Promise<void> {
    await apiClient.delete("/auth/me", { data: { password } });
  },
};

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiClient } from "../api/client";
import { clearTokens, getAccessToken, saveTokens } from "../api/tokenStorage";
import { queryClient, queryKeys } from "../api/queryClient";
import { onSessionExpired } from "../api/sessionEvents";
import { accountApi } from "../api/endpoints/account.api";
import { signOutOfGoogle } from "../auth/googleSignIn";
import {
  forgetPushToken,
  registerForPushNotifications,
  unregisterPushNotifications,
} from "../notifications/pushRegistration";
import {
  AuthResponse,
  UpdateProfilePayload,
  UserProfile,
  UserRole,
  UserTasteProfile,
} from "../types/api.types";

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role?: UserRole;
  businessName?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  isLoadingAuth: boolean;
  /** Email chưa xác minh: ném lỗi mà `isEmailNotVerifiedError` (api/authErrors) nhận ra. */
  login: (email: string, password: string) => Promise<void>;
  /** Chưa đăng nhập: trả email cần xác minh, mã đã được gửi tới đó (xem `verifyEmail`). */
  register: (payload: RegisterPayload) => Promise<{ email: string }>;
  /** Nhập mã xác minh email, rồi đăng nhập luôn. */
  verifyEmail: (email: string, code: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateTasteProfile: (dto: Partial<UserTasteProfile>) => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
  /** Trả về thông báo từ server; các thiết bị khác bị đăng xuất. */
  changePassword: (currentPassword: string, newPassword: string) => Promise<string>;
  /** `password` bỏ trống với tài khoản chỉ đăng nhập bằng Google. */
  deleteAccount: (password?: string) => Promise<void>;
  /** Gửi mã đặt lại mật khẩu; trả thông báo của server. */
  requestPasswordReset: (email: string) => Promise<string>;
  /** Đặt mật khẩu mới bằng mã trong email, rồi đăng nhập luôn. */
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  /** ID token từ Google; vai trò chỉ dùng khi tài khoản Google này mới. */
  loginWithGoogle: (idToken: string, role?: UserRole, businessName?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function persistTokens(auth: Pick<AuthResponse, "accessToken" | "refreshToken">) {
  await saveTokens(auth.accessToken, auth.refreshToken);
}

/**
 * Phiên đăng nhập (user + JWT). Bookmark đã chuyển sang `useBookmarks` (TanStack Query)
 * để thao tác lưu quán không làm toàn bộ consumer của context render lại.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  const clearLocalSession = useCallback(() => {
    setUser(null);
    // Xoá cache dữ liệu của tài khoản cũ (bookmark, quán sở hữu, hàng đợi kiểm duyệt…).
    queryClient.clear();
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await apiClient.get<UserProfile>("/auth/me");
      setUser(res.data);
    } catch {
      setUser(null);
    }
  }, []);

  // Khôi phục phiên đã lưu khi mở app.
  useEffect(() => {
    (async () => {
      try {
        const token = await getAccessToken();
        if (token) await refreshProfile();
      } finally {
        setIsLoadingAuth(false);
      }
    })();
  }, [refreshProfile]);

  // Refresh token hết hạn (interceptor đã xoá token) → đưa người dùng về màn đăng nhập.
  useEffect(() => onSessionExpired(clearLocalSession), [clearLocalSession]);

  // Đăng ký push cho thiết bị mỗi khi có người dùng đăng nhập (không chặn giao diện).
  const userId = user?.id;
  useEffect(() => {
    if (userId) void registerForPushNotifications();
  }, [userId]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiClient.post<AuthResponse>("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });
      await persistTokens(res.data);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const loginWithGoogle = useCallback(
    async (idToken: string, role?: UserRole, businessName?: string) => {
      const res = await apiClient.post<AuthResponse>("/auth/google", {
        idToken,
        role,
        businessName: role === "SHOP_OWNER" ? businessName?.trim() || undefined : undefined,
      });
      await persistTokens(res.data);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await apiClient.post<{ email: string }>("/auth/register", {
      ...payload,
      email: payload.email.trim().toLowerCase(),
    });
    return { email: res.data.email };
  }, []);

  const verifyEmail = useCallback(
    async (email: string, code: string) => {
      const res = await accountApi.verifyEmail(email.trim().toLowerCase(), code);
      await persistTokens(res);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const resendVerification = useCallback(
    (email: string) => accountApi.resendVerification(email.trim().toLowerCase()),
    []
  );

  const logout = useCallback(async () => {
    try {
      // Gỡ push token trước khi xoá JWT (API này cần đăng nhập).
      await unregisterPushNotifications();
      await apiClient.post("/auth/logout");
    } catch {
      // Luôn xoá phiên cục bộ, kể cả khi request lỗi.
    } finally {
      await clearTokens();
      await signOutOfGoogle();
      clearLocalSession();
    }
  }, [clearLocalSession]);

  const updateTasteProfile = useCallback(
    async (dto: Partial<UserTasteProfile>) => {
      await apiClient.patch("/auth/me/taste-profile", dto);
      await refreshProfile();
      // Gợi ý ở Trang chủ xếp hạng theo Hồ sơ Gu nên cần tải lại.
      await queryClient.invalidateQueries({ queryKey: queryKeys.shops.all });
    },
    [refreshProfile]
  );

  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const profile = await accountApi.updateProfile(payload);
    setUser(profile);
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const res = await accountApi.changePassword(currentPassword, newPassword);
      // Token cũ đã bị server vô hiệu hoá; thiết bị này tiếp tục bằng cặp token mới.
      await persistTokens(res);
      return res.message;
    },
    []
  );

  const deleteAccount = useCallback(
    async (password?: string) => {
      await accountApi.deleteAccount(password);
      // Server đã xoá token thiết bị cùng tài khoản; chỉ cần quên token cục bộ.
      await forgetPushToken();
      // Tài khoản không còn nên không gọi /auth/logout; chỉ xoá phiên cục bộ.
      await clearTokens();
      clearLocalSession();
    },
    [clearLocalSession]
  );

  const requestPasswordReset = useCallback(
    (email: string) => accountApi.requestPasswordReset(email.trim().toLowerCase()),
    []
  );

  const resetPassword = useCallback(
    async (email: string, code: string, newPassword: string) => {
      const res = await accountApi.resetPassword(email.trim().toLowerCase(), code, newPassword);
      await persistTokens(res);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoadingAuth,
      login,
      register,
      verifyEmail,
      resendVerification,
      logout,
      refreshProfile,
      updateTasteProfile,
      updateProfile,
      changePassword,
      deleteAccount,
      requestPasswordReset,
      resetPassword,
      loginWithGoogle,
    }),
    [
      user,
      isLoadingAuth,
      login,
      register,
      verifyEmail,
      resendVerification,
      logout,
      refreshProfile,
      updateTasteProfile,
      updateProfile,
      changePassword,
      deleteAccount,
      requestPasswordReset,
      resetPassword,
      loginWithGoogle,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được đặt bên trong <AuthProvider>");
  }
  return ctx;
}

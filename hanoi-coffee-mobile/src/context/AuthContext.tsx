import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient, STORAGE_KEYS } from "../api/client";
import { queryClient } from "../api/queryClient";
import { onSessionExpired } from "../api/sessionEvents";
import {
  AuthResponse,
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
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateTasteProfile: (dto: Partial<UserTasteProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function persistTokens(auth: AuthResponse) {
  await AsyncStorage.multiSet([
    [STORAGE_KEYS.ACCESS_TOKEN, auth.accessToken],
    [STORAGE_KEYS.REFRESH_TOKEN, auth.refreshToken],
  ]);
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
      await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(res.data));
    } catch {
      setUser(null);
    }
  }, []);

  // Khôi phục phiên đã lưu khi mở app.
  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
        if (token) await refreshProfile();
      } finally {
        setIsLoadingAuth(false);
      }
    })();
  }, [refreshProfile]);

  // Refresh token hết hạn (interceptor đã xoá token) → đưa người dùng về màn đăng nhập.
  useEffect(() => onSessionExpired(clearLocalSession), [clearLocalSession]);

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

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const res = await apiClient.post<AuthResponse>("/auth/register", payload);
      await persistTokens(res.data);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Luôn xoá phiên cục bộ, kể cả khi request lỗi.
    } finally {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.ACCESS_TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.USER_DATA,
      ]);
      clearLocalSession();
    }
  }, [clearLocalSession]);

  const updateTasteProfile = useCallback(
    async (dto: Partial<UserTasteProfile>) => {
      await apiClient.patch("/auth/me/taste-profile", dto);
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
      logout,
      refreshProfile,
      updateTasteProfile,
    }),
    [user, isLoadingAuth, login, register, logout, refreshProfile, updateTasteProfile]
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

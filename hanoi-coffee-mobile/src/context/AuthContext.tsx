import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient, STORAGE_KEYS } from "../api/client";
import {
  AuthResponse,
  BookmarkedShopEntry,
  UserProfile,
  UserRole,
  UserTasteProfile,
} from "../types/api.types";

interface AuthContextValue {
  user: UserProfile | null;
  isLoadingAuth: boolean;
  bookmarkedShopIds: string[];
  bookmarkedEntries: BookmarkedShopEntry[];
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    role?: UserRole;
    businessName?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateTasteProfile: (dto: Partial<UserTasteProfile>) => Promise<void>;
  toggleBookmark: (shopId: string) => Promise<boolean>;
  fetchBookmarks: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [bookmarkedEntries, setBookmarkedEntries] = useState<
    BookmarkedShopEntry[]
  >([]);

  const bookmarkedShopIds = bookmarkedEntries.map((item) => item.shop.id);

  const fetchBookmarks = useCallback(async () => {
    try {
      const res = await apiClient.get<{
        count: number;
        items: BookmarkedShopEntry[];
      }>("/shops/bookmarks/me");
      setBookmarkedEntries(res.data.items || []);
    } catch {
      // Bookmark loading is optional and should not block authentication.
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await apiClient.get<UserProfile>("/auth/me");
      setUser(res.data);
      await AsyncStorage.setItem(
        STORAGE_KEYS.USER_DATA,
        JSON.stringify(res.data),
      );
      await fetchBookmarks();
    } catch {
      setUser(null);
    }
  }, [fetchBookmarks]);

  // Restore the saved session when the app starts.
  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
        if (token) {
          await refreshProfile();
        }
      } finally {
        setIsLoadingAuth(false);
      }
    })();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const res = await apiClient.post<AuthResponse>("/auth/login", {
      email: email.trim().toLowerCase(),
      password,
    });

    await AsyncStorage.multiSet([
      [STORAGE_KEYS.ACCESS_TOKEN, res.data.accessToken],
      [STORAGE_KEYS.REFRESH_TOKEN, res.data.refreshToken],
    ]);

    await refreshProfile();
  };

  const register = async (payload: {
    email: string;
    password: string;
    fullName: string;
    role?: UserRole;
    businessName?: string;
  }) => {
    const res = await apiClient.post<AuthResponse>("/auth/register", payload);

    await AsyncStorage.multiSet([
      [STORAGE_KEYS.ACCESS_TOKEN, res.data.accessToken],
      [STORAGE_KEYS.REFRESH_TOKEN, res.data.refreshToken],
    ]);

    await refreshProfile();
  };

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Always clear the local session, even if the request fails.
    } finally {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.ACCESS_TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.USER_DATA,
      ]);
      setUser(null);
      setBookmarkedEntries([]);
    }
  };

  const updateTasteProfile = async (dto: Partial<UserTasteProfile>) => {
    await apiClient.patch("/auth/me/taste-profile", dto);
    await refreshProfile();
  };

  const toggleBookmark = async (shopId: string): Promise<boolean> => {
    const res = await apiClient.post<{ bookmarked: boolean; message: string }>(
      `/shops/${shopId}/bookmark`,
    );
    await fetchBookmarks();
    return res.data.bookmarked;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoadingAuth,
        bookmarkedShopIds,
        bookmarkedEntries,
        login,
        register,
        logout,
        refreshProfile,
        updateTasteProfile,
        toggleBookmark,
        fetchBookmarks,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được đặt bên trong <AuthProvider>");
  }
  return ctx;
}

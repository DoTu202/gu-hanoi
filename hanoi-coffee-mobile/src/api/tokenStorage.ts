import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Lưu JWT trong Keychain (iOS) / Keystore (Android) qua expo-secure-store, không để dạng
 * rõ trong AsyncStorage (máy root/jailbreak hoặc bản sao lưu đọc được).
 * Khoá SecureStore chỉ được chứa chữ, số, `.`, `-`, `_`.
 */
const KEYS = {
  access: "hanoi_coffee.access_token",
  refresh: "hanoi_coffee.refresh_token",
};

/** Nơi các bản trước lưu token (AsyncStorage, không mã hoá) và một bản hồ sơ cache không ai đọc. */
const LEGACY_KEYS = [
  "@hanoi_coffee_access_token",
  "@hanoi_coffee_refresh_token",
  "@hanoi_coffee_user_data",
];

// SecureStore không có trên web: ở đó token dùng AsyncStorage (localStorage).
const secure = Platform.OS !== "web";
const read = (key: string) =>
  secure ? SecureStore.getItemAsync(key) : AsyncStorage.getItem(key);
const write = (key: string, value: string) =>
  secure ? SecureStore.setItemAsync(key, value) : AsyncStorage.setItem(key, value);
const remove = (key: string) =>
  secure ? SecureStore.deleteItemAsync(key) : AsyncStorage.removeItem(key);

let migration: Promise<void> | null = null;

/** Chuyển token từ chỗ lưu cũ một lần, để người dùng không bị đăng xuất khi cập nhật app. */
function migrateLegacyTokens(): Promise<void> {
  if (!migration) {
    migration = (async () => {
      try {
        const [[, access], [, refresh]] = await AsyncStorage.multiGet(LEGACY_KEYS.slice(0, 2));
        if (access && refresh && !(await read(KEYS.refresh))) {
          await write(KEYS.access, access);
          await write(KEYS.refresh, refresh);
        }
        // Chỉ xoá bản cũ sau khi đã chép sang được; lỗi thì để lần mở app sau thử lại.
        await AsyncStorage.multiRemove(LEGACY_KEYS);
      } catch {
        migration = null;
      }
    })();
  }
  return migration;
}

export async function getAccessToken(): Promise<string | null> {
  await migrateLegacyTokens();
  return read(KEYS.access);
}

export async function getRefreshToken(): Promise<string | null> {
  await migrateLegacyTokens();
  return read(KEYS.refresh);
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await Promise.all([write(KEYS.access, accessToken), write(KEYS.refresh, refreshToken)]);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([remove(KEYS.access), remove(KEYS.refresh)]);
}

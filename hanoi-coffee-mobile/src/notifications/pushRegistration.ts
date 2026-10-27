import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { apiClient } from "../api/client";

const PUSH_TOKEN_KEY = "@hanoi_coffee_push_token";
export const DEFAULT_CHANNEL_ID = "default";

// Hiện banner kể cả khi app đang mở (SDK 58: shouldShowBanner/shouldShowList thay shouldShowAlert).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Xin quyền, lấy Expo push token và gửi lên backend. Trả về `null` (không throw) khi không thể:
 * simulator/web, người dùng từ chối quyền, thiếu EAS projectId, hoặc Expo Go trên Android
 * (từ SDK 53 cần development build để nhận push). Hộp thư trong app vẫn hoạt động.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === "web" || !Device.isDevice) return null;

  try {
    // Android 13+: phải có channel trước khi xin quyền / lấy token.
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
        name: "Thông báo chung",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    let { granted } = await Notifications.getPermissionsAsync();
    if (!granted) {
      ({ granted } = await Notifications.requestPermissionsAsync());
    }
    if (!granted) return null;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) {
      console.warn("Chưa có EAS projectId (chạy `npx eas-cli@latest init`), bỏ qua đăng ký push.");
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await apiClient.post("/notifications/devices", {
      token,
      platform: Platform.OS === "ios" ? "ios" : "android",
    });
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    return token;
  } catch (error) {
    console.warn("Không đăng ký được push notification:", error);
    return null;
  }
}

/** Gỡ token của thiết bị này khỏi tài khoản (gọi khi đăng xuất, trước khi xoá JWT). */
export async function unregisterPushNotifications(): Promise<void> {
  const token = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  if (!token) return;
  try {
    await apiClient.delete("/notifications/devices", { data: { token } });
  } catch {
    // Server sẽ tự xoá token chết khi gửi push thất bại.
  }
  await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
}

/** Xoá token lưu cục bộ mà không gọi API (tài khoản đã bị xoá phía server). */
export async function forgetPushToken(): Promise<void> {
  await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
}

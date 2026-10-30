import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

/**
 * Đăng nhập Google (thư viện native `@react-native-google-signin/google-signin`).
 * Chỉ bật trên bản build Android (development build / APK): Expo Go không có module native
 * này, còn iOS chờ có Apple Developer để làm cùng Sign in with Apple (App Store 4.8).
 * `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` là OAuth client loại Web: backend kiểm tra ID token theo nó.
 */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

type GoogleSigninModule = typeof import("@react-native-google-signin/google-signin");

// Nạp lúc cần, để Expo Go (không có module native) không crash khi import.
const loadModule = (): GoogleSigninModule =>
  require("@react-native-google-signin/google-signin") as GoogleSigninModule;

export function isGoogleSignInAvailable(): boolean {
  return (
    Platform.OS === "android" &&
    Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
    Boolean(WEB_CLIENT_ID)
  );
}

let configured = false;

/** ID token của tài khoản Google đã chọn, hoặc `null` nếu người dùng huỷ. */
export async function signInWithGoogle(): Promise<string | null> {
  const { GoogleSignin, isErrorWithCode, statusCodes } = loadModule();
  if (!configured) {
    GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    configured = true;
  }
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (res.type !== "success") return null;
    if (!res.data.idToken) throw new Error("Google không trả về ID token.");
    return res.data.idToken;
  } catch (error) {
    if (
      isErrorWithCode(error) &&
      (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS)
    ) {
      return null;
    }
    throw error;
  }
}

/** Quên tài khoản Google trên máy khi đăng xuất, để lần sau được chọn lại tài khoản. */
export async function signOutOfGoogle(): Promise<void> {
  if (!isGoogleSignInAvailable() || !configured) return;
  try {
    await loadModule().GoogleSignin.signOut();
  } catch {
    // Không chặn đăng xuất khỏi app.
  }
}

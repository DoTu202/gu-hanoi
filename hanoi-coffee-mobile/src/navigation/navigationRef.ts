import { createNavigationContainerRef } from "@react-navigation/native";
import { RootStackParamList } from "./types";

/** Điều hướng từ ngoài cây component (vd. khi người dùng bấm vào push notification). */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

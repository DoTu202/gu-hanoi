import { useCallback } from "react";
import { Alert } from "react-native";
import * as Clipboard from "expo-clipboard";

/**
 * Custom Hook: Sao chép text vào bộ nhớ tạm và báo bằng Alert (Pass Wi-Fi, địa chỉ quán…).
 */
export function useCopyToClipboard() {
  const copy = useCallback(
    async (text: string, alertTitle: string, alertMessage?: string) => {
      await Clipboard.setStringAsync(text);
      Alert.alert(
        alertTitle,
        alertMessage ?? `"${text}" đã được lưu vào bộ nhớ tạm.`
      );
    },
    []
  );

  return { copy };
}

import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { COLORS } from "../../theme/theme";

export interface LoadingViewProps {
  message?: string;
}

/** Màn hình chờ toàn trang (lần tải dữ liệu đầu tiên). */
export const LoadingView: React.FC<LoadingViewProps> = ({ message }) => (
  <View style={styles.container}>
    <ActivityIndicator size="large" color={COLORS.primary} />
    {message ? <Text style={styles.message}>{message}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  message: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});

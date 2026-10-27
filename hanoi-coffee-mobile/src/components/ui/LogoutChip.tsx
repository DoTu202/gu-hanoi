import React from "react";
import { Alert, Platform, StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";

export interface LogoutChipProps {
  label?: string;
  /** Nếu có, hỏi xác nhận bằng Alert trước khi đăng xuất (bỏ qua trên web). */
  confirm?: { title: string; message: string };
}

/** Chip đăng xuất màu đỏ nhạt đặt trên header tối (Admin, Chủ quán). */
export const LogoutChip: React.FC<LogoutChipProps> = ({ label = "Đăng xuất", confirm }) => {
  const { logout } = useAuth();
  const { isSmallPhone } = useResponsive();

  const handlePress = () => {
    if (!confirm || Platform.OS === "web") {
      logout();
      return;
    }
    Alert.alert(confirm.title, confirm.message, [
      { text: "Hủy", style: "cancel" },
      { text: "Đăng xuất", style: "destructive", onPress: () => logout() },
    ]);
  };

  return (
    <TouchableOpacity
      style={[styles.chip, isSmallPhone && styles.chipIconOnly]}
      onPress={handlePress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name="log-out-outline" size={15} color={COLORS.danger} />
      {isSmallPhone ? null : (
        <Text style={styles.text} numberOfLines={1}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    flexShrink: 0,
  },
  chipIconOnly: {
    width: 36,
    height: 36,
    paddingHorizontal: 0,
    paddingVertical: 0,
    justifyContent: "center",
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.danger,
  },
});

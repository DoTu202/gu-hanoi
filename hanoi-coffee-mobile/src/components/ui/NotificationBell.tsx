import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useUnreadNotificationCount } from "../../hooks/useNotifications";
import { RootStackNavigation } from "../../navigation/types";
import { COLORS } from "../../theme/theme";

export interface NotificationBellProps {
  /** `dark`: đặt trên header tối; `light`: trên nền sáng. */
  variant?: "dark" | "light";
}

/** Chuông mở Trung tâm thông báo, kèm badge số chưa đọc. */
export const NotificationBell: React.FC<NotificationBellProps> = ({ variant = "dark" }) => {
  const navigation = useNavigation<RootStackNavigation>();
  const unread = useUnreadNotificationCount();
  const isDark = variant === "dark";

  return (
    <TouchableOpacity
      style={[styles.button, isDark ? styles.buttonDark : styles.buttonLight]}
      onPress={() => navigation.navigate("NotificationCenter")}
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
    >
      <Ionicons
        name={unread > 0 ? "notifications" : "notifications-outline"}
        size={18}
        color={isDark ? COLORS.white : COLORS.primary}
      />
      {unread > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 99 ? "99+" : unread}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDark: { backgroundColor: "rgba(255,255,255,0.14)" },
  buttonLight: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: COLORS.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: COLORS.white, fontSize: 10, fontWeight: "800" },
});

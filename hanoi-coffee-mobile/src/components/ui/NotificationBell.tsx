import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useUnreadNotificationCount } from "../../hooks/useNotifications";
import { RootStackNavigation } from "../../navigation/types";
import { COLORS } from "../../theme/theme";

/** Chuông mở Trung tâm thông báo, kèm badge số chưa đọc. */
export const NotificationBell: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const unread = useUnreadNotificationCount();

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => navigation.navigate("NotificationCenter")}
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
    >
      <Ionicons
        name={unread > 0 ? "notifications" : "notifications-outline"}
        size={18}
        color={COLORS.textMain}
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
  badgeText: { color: COLORS.white, fontSize: 10, fontWeight: "700" },
});

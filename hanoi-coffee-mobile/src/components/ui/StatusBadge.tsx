import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ModerationStatus, ShopStatus } from "../../types/api.types";

export interface StatusBadgeProps {
  status: ModerationStatus | ShopStatus;
  mode?: "shop" | "moderation";
}

export const StatusBadge: React.FC<StatusBadgeProps> = React.memo(
  ({ status, mode }) => {
    switch (status) {
      case "APPROVED":
      case "PUBLISHED":
        return (
          <View style={[styles.badge, { backgroundColor: "#E7F6EC" }]}>
            <Ionicons name="checkmark-circle" size={13} color="#1E7A4C" />
            <Text style={[styles.text, { color: "#1E7A4C" }]}>
              {status === "APPROVED" ? "ĐÃ PHÊ DUYỆT" : "ĐANG HIỂN THỊ"}
            </Text>
          </View>
        );
      case "REJECTED":
        return (
          <View style={[styles.badge, { backgroundColor: "#FEE2E2" }]}>
            <Ionicons name="close-circle" size={13} color="#B91C1C" />
            <Text style={[styles.text, { color: "#B91C1C" }]}>TỪ CHỐI</Text>
          </View>
        );
      case "NEEDS_REVISION":
        return (
          <View style={[styles.badge, { backgroundColor: "#E0E7FF" }]}>
            <Ionicons name="create" size={13} color="#4338CA" />
            <Text style={[styles.text, { color: "#4338CA" }]}>CẦN BỔ SUNG</Text>
          </View>
        );
      case "CANCELLED":
        return (
          <View style={[styles.badge, { backgroundColor: "#F3F4F6" }]}>
            <Ionicons name="remove-circle" size={13} color="#4B5563" />
            <Text style={[styles.text, { color: "#4B5563" }]}>ĐÃ RÚT ĐƠN</Text>
          </View>
        );
      case "TEMPORARILY_CLOSED":
        return (
          <View style={[styles.badge, { backgroundColor: "#FEF3C7" }]}>
            <Ionicons name="pause-circle" size={13} color="#B45309" />
            <Text style={[styles.text, { color: "#B45309" }]}>TẠM ĐÓNG</Text>
          </View>
        );
      default:
        return (
          <View style={[styles.badge, { backgroundColor: "#FEF3C7" }]}>
            <Ionicons name="time" size={13} color="#B45309" />
            <Text style={[styles.text, { color: "#B45309" }]}>
              ĐANG CHỜ DUYỆT
            </Text>
          </View>
        );
    }
  }
);

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 4,
  },
  text: {
    fontSize: 10,
    fontWeight: "800",
  },
});

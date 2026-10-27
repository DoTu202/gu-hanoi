import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";
import { ModerationStatus, ShopStatus } from "../../types/api.types";
import { COLORS } from "../../theme/theme";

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
          <View style={[styles.badge, { backgroundColor: COLORS.successSoft }]}>
            <Ionicons name="checkmark-circle" size={13} color={COLORS.success} />
            <Text style={[styles.text, { color: COLORS.success }]}>
              {status === "APPROVED" ? "Đã duyệt" : "Đang hiển thị"}
            </Text>
          </View>
        );
      case "REJECTED":
        return (
          <View style={[styles.badge, { backgroundColor: COLORS.dangerSoft }]}>
            <Ionicons name="close-circle" size={13} color={COLORS.danger} />
            <Text style={[styles.text, { color: COLORS.danger }]}>Từ chối</Text>
          </View>
        );
      case "NEEDS_REVISION":
        return (
          <View style={[styles.badge, { backgroundColor: COLORS.infoSoft }]}>
            <Ionicons name="create" size={13} color={COLORS.info} />
            <Text style={[styles.text, { color: COLORS.info }]}>Cần bổ sung</Text>
          </View>
        );
      case "CANCELLED":
        return (
          <View style={[styles.badge, { backgroundColor: COLORS.subtle }]}>
            <Ionicons name="remove-circle" size={13} color={COLORS.textMuted} />
            <Text style={[styles.text, { color: COLORS.textMuted }]}>Đã rút</Text>
          </View>
        );
      case "TEMPORARILY_CLOSED":
        return (
          <View style={[styles.badge, { backgroundColor: COLORS.warningSoft }]}>
            <Ionicons name="pause-circle" size={13} color={COLORS.warning} />
            <Text style={[styles.text, { color: COLORS.warning }]}>Đang ẩn</Text>
          </View>
        );
      default:
        return (
          <View style={[styles.badge, { backgroundColor: COLORS.warningSoft }]}>
            <Ionicons name="time" size={13} color={COLORS.warning} />
            <Text style={[styles.text, { color: COLORS.warning }]}>
              Chờ duyệt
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
    fontSize: 11,
    fontWeight: "600",
  },
});

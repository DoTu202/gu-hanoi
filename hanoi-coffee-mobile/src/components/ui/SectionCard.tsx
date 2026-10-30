import React, { ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { COLORS, RADIUS, SPACING } from "../../theme/theme";

export interface SectionCardProps {
  title: string;
  icon?: ReactNode;
  /** Link hành động bên phải tiêu đề (vd. "Xem tất cả"). */
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}

/** Thẻ trắng có tiêu đề section (kèm icon và link hành động tuỳ chọn). */
export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  icon,
  actionLabel,
  onAction,
  children,
}) => (
  <View style={styles.card}>
    <View style={styles.titleRow}>
      {icon}
      <Text style={styles.title}>{title}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={styles.action}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  title: { flex: 1, fontSize: 16, fontWeight: "800", color: COLORS.textMain },
  action: { fontSize: 13, fontWeight: "600", color: COLORS.accent },
});

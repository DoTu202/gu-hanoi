import React, { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { COLORS, RADIUS, SHADOW, SPACING } from "../../theme/theme";

export interface OwnerQuickAction {
  key: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  /** Dòng phụ, vd. "Áp dụng ngay" / "Cần duyệt". */
  hint: string;
  onPress: () => void;
}

/** Lưới 2×2 thao tác nhanh trên dashboard Chủ quán. */
export const OwnerQuickActions: React.FC<{ actions: OwnerQuickAction[] }> = ({ actions }) => (
  <View style={styles.grid}>
    {actions.map((action) => (
      <TouchableOpacity
        key={action.key}
        style={styles.tile}
        onPress={action.onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
      >
        <View style={styles.iconBox}>
          <Ionicons name={action.icon} size={20} color={COLORS.accent} />
        </View>
        <Text style={styles.label}>{action.label}</Text>
        <Text style={styles.hint}>{action.hint}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  tile: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 2,
    ...SHADOW.card,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.xs,
  },
  label: { fontSize: 14, fontWeight: "700", color: COLORS.textMain },
  hint: { fontSize: 12, color: COLORS.textMuted },
});

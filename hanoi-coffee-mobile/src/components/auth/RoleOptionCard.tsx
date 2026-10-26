import React, { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { COLORS, RADIUS } from "../../theme/theme";

export interface RoleOptionCardProps {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
}

/** Thẻ chọn vai trò khi đăng ký (Người dùng / Chủ quán). */
export const RoleOptionCard: React.FC<RoleOptionCardProps> = ({
  icon,
  title,
  description,
  selected,
  onPress,
}) => (
  <TouchableOpacity
    style={[styles.card, selected && styles.cardActive]}
    onPress={onPress}
    activeOpacity={0.85}
    accessibilityRole="radio"
    accessibilityState={{ selected }}
  >
    <View style={styles.header}>
      <View style={[styles.iconCircle, selected && styles.iconCircleActive]}>
        <Ionicons name={icon} size={17} color={selected ? COLORS.onPrimary : COLORS.textMuted} />
      </View>
      {selected ? <Ionicons name="checkmark-circle" size={18} color={COLORS.accent} /> : null}
    </View>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.desc}>{description}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    gap: 2,
  },
  cardActive: { borderColor: COLORS.brand, backgroundColor: COLORS.brandSoft },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleActive: { backgroundColor: COLORS.primary },
  title: { fontSize: 14, fontWeight: "700", color: COLORS.textMain },
  desc: { fontSize: 12, color: COLORS.textMuted },
});

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import { PROFILE_ITEM_LABEL } from "../../theme/shopProfile";
import { ProfileCompleteness } from "../../types/api.types";

interface ShopProfileProgressCardProps {
  completeness?: ProfileCompleteness;
  onEdit: () => void;
}

/** % hoàn thiện hồ sơ quán và các mục còn thiếu; bấm để mở form hồ sơ. */
export const ShopProfileProgressCard: React.FC<ShopProfileProgressCardProps> = ({
  completeness,
  onEdit,
}) => {
  const percent = completeness?.percent ?? 0;
  const missing = completeness?.missing ?? [];
  const done = completeness !== undefined && missing.length === 0;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onEdit}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Hồ sơ quán hoàn thiện ${percent}%`}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Ionicons
            name={done ? "checkmark-circle" : "id-card-outline"}
            size={18}
            color={done ? COLORS.success : COLORS.primary}
          />
          <Text style={styles.title}>Hồ sơ quán</Text>
        </View>
        <Text style={styles.percent}>{percent}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <Text style={styles.body}>
        {done
          ? "Hồ sơ đã đầy đủ. Khách thấy rõ điểm mạnh và tìm được quán khi lọc theo tiện nghi, cách pha."
          : `Còn thiếu: ${missing.map((item) => PROFILE_ITEM_LABEL[item]).join(", ")}.`}
      </Text>
      <Text style={styles.link}>{done ? "Sửa hồ sơ quán" : "Hoàn thiện hồ sơ"} ›</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  titleGroup: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 15, fontWeight: "800", color: COLORS.textMain },
  percent: { fontSize: 15, fontWeight: "800", color: COLORS.primary },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.subtle, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4, backgroundColor: COLORS.accent },
  body: { fontSize: 12.5, color: COLORS.textMuted, lineHeight: 18 },
  link: { fontSize: 13, fontWeight: "700", color: COLORS.accent },
});

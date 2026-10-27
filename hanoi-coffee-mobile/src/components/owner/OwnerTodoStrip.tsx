import React, { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { COLORS, RADIUS, SHADOW, SPACING } from "../../theme/theme";

export interface OwnerTodoStripProps {
  unrepliedReviews: number;
  unrepliedMessages: number;
  onOpenReviews: () => void;
  onOpenMessages: () => void;
}

/** Dải "Việc cần làm" đầu dashboard: đánh giá và tin nhắn đang chờ chủ quán trả lời. */
export const OwnerTodoStrip: React.FC<OwnerTodoStripProps> = ({
  unrepliedReviews,
  unrepliedMessages,
  onOpenReviews,
  onOpenMessages,
}) => {
  const allClear = unrepliedReviews === 0 && unrepliedMessages === 0;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{allClear ? "Không có việc tồn đọng" : "Việc cần làm"}</Text>
      <View style={styles.row}>
        <TodoItem
          icon="star-half-outline"
          count={unrepliedReviews}
          label="đánh giá chờ phản hồi"
          onPress={onOpenReviews}
        />
        <TodoItem
          icon="chatbubble-ellipses-outline"
          count={unrepliedMessages}
          label="tin nhắn chờ trả lời"
          onPress={onOpenMessages}
        />
      </View>
    </View>
  );
};

const TodoItem: React.FC<{
  icon: ComponentProps<typeof Ionicons>["name"];
  count: number;
  label: string;
  onPress: () => void;
}> = ({ icon, count, label, onPress }) => {
  const pending = count > 0;
  return (
    <TouchableOpacity
      style={[styles.item, pending && styles.itemPending]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${count} ${label}`}
    >
      <Ionicons name={icon} size={18} color={pending ? COLORS.accent : COLORS.success} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.count, !pending && { color: COLORS.success }]}>
          {pending ? count : "0"}
        </Text>
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOW.card,
  },
  title: { fontSize: 15, fontWeight: "700", color: COLORS.textMain },
  row: { flexDirection: "row", gap: SPACING.xs },
  item: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  itemPending: { backgroundColor: COLORS.brandSoft },
  count: { fontSize: 18, fontWeight: "700", color: COLORS.textMain },
  label: { fontSize: 12, color: COLORS.textMuted },
});

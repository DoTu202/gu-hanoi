import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, RADIUS, SHADOW, SPACING } from "../../theme/theme";

/** Chiều cao phần nội dung của thanh (không gồm vùng an toàn), để màn cha chừa chỗ cuộn. */
export const SHOP_ACTION_BAR_HEIGHT = 72;

export interface ShopActionBarProps {
  onDirections: () => void;
  onRate: () => void;
  /** Chỉ truyền khi người dùng có tab Trò chuyện (role USER). */
  onChat?: () => void;
}

/** Thanh hành động cố định ở đáy màn Chi tiết quán: Chỉ đường (chính), Nhắn quán, Đánh giá. */
export const ShopActionBar: React.FC<ShopActionBarProps> = ({ onDirections, onRate, onChat }) => {
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, SPACING.sm), paddingHorizontal: horizontalPadding },
      ]}
    >
      {onChat ? (
        <SquareAction icon="chatbubble-ellipses-outline" label="Nhắn quán" onPress={onChat} />
      ) : null}
      <SquareAction icon="star-outline" label="Đánh giá" onPress={onRate} />
      <TouchableOpacity
        style={styles.primary}
        onPress={onDirections}
        activeOpacity={0.85}
        accessibilityRole="button"
      >
        <Ionicons name="navigate" size={18} color={COLORS.onPrimary} />
        <Text style={styles.primaryText}>Chỉ đường</Text>
      </TouchableOpacity>
    </View>
  );
};

const SquareAction: React.FC<{
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
}> = ({ icon, label, onPress }) => (
  <TouchableOpacity
    style={styles.square}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <Ionicons name={icon} size={20} color={COLORS.textMain} />
    <Text style={styles.squareText}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    paddingTop: SPACING.sm,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOW.floating,
  },
  square: {
    width: 68,
    height: 52,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: COLORS.subtle,
  },
  squareText: { fontSize: 11, fontWeight: "600", color: COLORS.textMain },
  primary: {
    flex: 1,
    height: 52,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
  },
  primaryText: { fontSize: 15, fontWeight: "700", color: COLORS.onPrimary },
});

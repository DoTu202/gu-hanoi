import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, SHADOW, SPACING } from "../../theme/theme";

/** Chiều cao viên nổi (không gồm khoảng cách tới vùng an toàn), để màn cha chừa chỗ cuộn. */
export const SHOP_ACTION_BAR_HEIGHT = 64;

/** Nhãn nhỏ dưới icon không phóng to quá mức này, để viên nổi không bị vỡ khi tăng cỡ chữ. */
const LABEL_MAX_SCALE = 1.2;

export interface ShopActionBarProps {
  onDirections: () => void;
  onRate: () => void;
  /** Chỉ truyền khi người dùng có tab Trò chuyện (role USER). */
  onChat?: () => void;
}

/**
 * Thanh hành động nổi ở đáy màn Chi tiết quán: một viên màu espresso với Nhắn quán, Đánh giá
 * và nút chính Chỉ đường màu đồng.
 */
export const ShopActionBar: React.FC<ShopActionBarProps> = ({ onDirections, onRate, onChat }) => {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsive();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { bottom: Math.max(insets.bottom, SPACING.sm), paddingHorizontal: horizontalPadding },
      ]}
    >
      <View style={[styles.capsule, { maxWidth: contentMaxWidth }]}>
        {onChat ? (
          <SegmentAction icon="chatbubble-ellipses-outline" label="Nhắn quán" onPress={onChat} />
        ) : null}
        <SegmentAction icon="star-outline" label="Đánh giá" onPress={onRate} />
        <Pressable
          onPress={onDirections}
          accessibilityRole="button"
          accessibilityLabel="Chỉ đường"
          style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
        >
          <Ionicons name="navigate" size={18} color={COLORS.onPrimary} />
          <Text style={styles.primaryText} numberOfLines={1} maxFontSizeMultiplier={LABEL_MAX_SCALE}>
            Chỉ đường
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const SegmentAction: React.FC<{
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
}> = ({ icon, label, onPress }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    style={({ pressed }) => [styles.segment, pressed && styles.segmentPressed]}
  >
    <Ionicons name={icon} size={20} color={COLORS.primarySoft} />
    <Text style={styles.segmentText} numberOfLines={1} maxFontSizeMultiplier={LABEL_MAX_SCALE}>
      {label}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  capsule: {
    width: "100%",
    height: SHOP_ACTION_BAR_HEIGHT,
    borderRadius: SHOP_ACTION_BAR_HEIGHT / 2,
    padding: 6,
    gap: 2,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    ...SHADOW.floating,
  },
  segment: {
    minWidth: 74,
    height: 52,
    paddingHorizontal: 6,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  segmentPressed: { backgroundColor: "rgba(255,255,255,0.08)" },
  segmentText: { fontSize: 11.5, fontWeight: "600", color: COLORS.primarySoft },
  primary: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
  },
  primaryPressed: { opacity: 0.88 },
  primaryText: { fontSize: 16, fontWeight: "700", color: COLORS.onPrimary },
});

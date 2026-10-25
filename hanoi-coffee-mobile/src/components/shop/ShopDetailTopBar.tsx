import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import { BookmarkButton } from "../ui/BookmarkButton";

export interface ShopDetailTopBarProps {
  shopId: string;
  onBack: () => void;
  onRate: () => void;
  /** Chỉ truyền khi người dùng có tab Chat (role USER). */
  onChat?: () => void;
}

/** Thanh trên cùng màn Chi tiết quán: Quay lại, Nhắn quán, Chấm điểm GPS và Lưu quán. */
export const ShopDetailTopBar: React.FC<ShopDetailTopBarProps> = ({
  shopId,
  onBack,
  onRate,
  onChat,
}) => {
  const { rf, horizontalPadding } = useResponsive();

  return (
    <View style={[styles.bar, { paddingHorizontal: horizontalPadding }]}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Ionicons name="arrow-back" size={rf(15)} color={COLORS.textMain} />
        <Text style={styles.backBtnText}>Quay lại</Text>
      </TouchableOpacity>

      <View style={styles.rightActions}>
        {onChat ? (
          <TouchableOpacity style={styles.chatBtn} onPress={onChat}>
            <Ionicons name="chatbubble-ellipses-outline" size={rf(15)} color={COLORS.textMain} />
            <Text style={styles.chatBtnText} numberOfLines={1}>
              Nhắn quán
            </Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.rateBtn} onPress={onRate}>
          <Ionicons name="create-outline" size={rf(15)} color={COLORS.white} />
          <Text style={styles.rateBtnText} numberOfLines={1}>
            Chấm điểm GPS
          </Text>
        </TouchableOpacity>
        <BookmarkButton
          shopId={shopId}
          size={rf(19)}
          inactiveColor={COLORS.textMuted}
          style={styles.heartBtn}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 10,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backBtnText: { fontWeight: "700", color: COLORS.textMain, fontSize: 12 },
  rightActions: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  chatBtn: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  chatBtnText: { flexShrink: 1, fontWeight: "700", color: COLORS.textMain, fontSize: 12 },
  rateBtn: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  rateBtnText: { flexShrink: 1, fontWeight: "700", color: COLORS.white, fontSize: 12 },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});

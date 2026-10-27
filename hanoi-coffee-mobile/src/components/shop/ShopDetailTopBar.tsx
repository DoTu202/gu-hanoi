import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import { BookmarkButton } from "../ui/BookmarkButton";

export interface ShopDetailTopBarProps {
  shopId: string;
  onBack: () => void;
}

/** Thanh trên cùng màn Chi tiết quán: Quay lại và Lưu quán (hành động chính nằm ở thanh đáy). */
export const ShopDetailTopBar: React.FC<ShopDetailTopBarProps> = ({ shopId, onBack }) => {
  const { horizontalPadding } = useResponsive();

  return (
    <View style={[styles.bar, { paddingHorizontal: horizontalPadding }]}>
      <TouchableOpacity style={styles.roundBtn} onPress={onBack} accessibilityLabel="Quay lại">
        <Ionicons name="chevron-back" size={20} color={COLORS.textMain} />
      </TouchableOpacity>
      <BookmarkButton
        shopId={shopId}
        size={19}
        inactiveColor={COLORS.textMain}
        style={styles.roundBtn}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
});

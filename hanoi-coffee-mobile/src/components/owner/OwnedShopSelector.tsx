import React from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";
import { OwnedShopItem } from "../../types/api.types";

export interface OwnedShopSelectorProps {
  shops: OwnedShopItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

/** Thanh chip cuộn ngang để Chủ quán chuyển giữa các cơ sở mình sở hữu (đặt trên header tối). */
export const OwnedShopSelector: React.FC<OwnedShopSelectorProps> = ({
  shops,
  selectedIndex,
  onSelect,
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.row}
  >
    {shops.map((shop, idx) => {
      const isSelected = idx === selectedIndex;
      const thumbUri = getShopCoverImage(
        shop.slug,
        shop.coverImageUrl,
        shop.tags?.[0]?.tag?.code || "SPECIALTY"
      );
      return (
        <TouchableOpacity
          key={shop.id}
          style={[styles.chip, isSelected && styles.chipActive]}
          onPress={() => onSelect(idx)}
          activeOpacity={0.85}
        >
          <Image source={{ uri: thumbUri }} style={styles.thumb} />
          <Text
            style={[styles.chipText, isSelected && styles.chipTextActive]}
            numberOfLines={1}
          >
            {shop.name}
          </Text>
          {isSelected ? (
            <Ionicons name="checkmark-circle" size={14} color={COLORS.white} />
          ) : null}
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);

const styles = StyleSheet.create({
  row: {
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 7,
  },
  chipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.subtle,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#E5DCD3",
    maxWidth: 150,
  },
  chipTextActive: {
    color: COLORS.white,
  },
});

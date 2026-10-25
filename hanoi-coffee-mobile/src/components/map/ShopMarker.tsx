import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Marker } from "react-native-maps";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS, getStyleMeta } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";

export interface ShopMarkerProps {
  shop: NearbyShopItem;
  isSelected: boolean;
  showLabel: boolean;
  onPress: (shop: NearbyShopItem) => void;
}

/**
 * Marker quán trên bản đồ (pill điểm + nhãn tên khi zoom gần/được chọn).
 * Memo hóa để khi chọn một quán, các marker khác không render lại.
 */
export const ShopMarker: React.FC<ShopMarkerProps> = React.memo(
  ({ shop, isSelected, showLabel, onPress }) => {
    const styleMeta = getStyleMeta(shop.primaryStyleCode);
    const markerTint = isSelected ? COLORS.accent : shop.markerColor || styleMeta.color;

    return (
      <Marker
        coordinate={{ latitude: shop.latitude, longitude: shop.longitude }}
        pinColor={markerTint}
        zIndex={isSelected ? 99 : 1}
        onPress={() => onPress(shop)}
      >
        <View collapsable={false} style={styles.wrapper}>
          <View
            style={[
              styles.pill,
              { backgroundColor: markerTint },
              isSelected && styles.pillSelected,
            ]}
          >
            <MaterialCommunityIcons
              name={styleMeta.iconName}
              size={isSelected ? 13 : 11}
              color={COLORS.white}
            />
            <Text style={styles.pillText}>{shop.experienceScore.toFixed(1)}</Text>
            <Ionicons name="star" size={9} color="#FDE68A" />
          </View>
          {showLabel ? (
            <View style={[styles.labelBox, isSelected && styles.labelBoxSelected]}>
              <Text
                style={[styles.labelText, isSelected && { color: COLORS.white }]}
                numberOfLines={1}
              >
                {shop.name}
              </Text>
            </View>
          ) : null}
        </View>
      </Marker>
    );
  }
);

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    backgroundColor: "transparent",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  pillSelected: {
    borderColor: "#FBBF24",
    transform: [{ scale: 1.12 }],
  },
  pillText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 11,
  },
  labelBox: {
    backgroundColor: "rgba(255,255,255,0.96)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
    maxWidth: 120,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  labelBoxSelected: {
    backgroundColor: COLORS.textMain,
    borderColor: COLORS.textMain,
  },
  labelText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: COLORS.textMain,
  },
});

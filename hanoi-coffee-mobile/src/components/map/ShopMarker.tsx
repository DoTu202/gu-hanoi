import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { Marker } from "react-native-maps";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS, getStyleMeta } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";

/** Thời gian giữ `tracksViewChanges` bật sau mỗi thay đổi để native kịp chụp lại view (kể cả font icon). */
const TRACK_VIEW_CHANGES_MS = 800;

export interface ShopMarkerProps {
  shop: NearbyShopItem;
  isSelected: boolean;
  showLabel: boolean;
  onPress: (shop: NearbyShopItem) => void;
}

/**
 * Marker quán trên bản đồ (pill điểm + nhãn tên khi zoom gần/được chọn).
 * Memo hóa để khi chọn một quán, các marker khác không render lại.
 * `tracksViewChanges` chỉ bật ngắn sau khi nội dung marker đổi: để luôn bật sẽ khiến native
 * chụp lại mọi marker liên tục và bản đồ bị giật khi có nhiều quán.
 */
export const ShopMarker: React.FC<ShopMarkerProps> = React.memo(
  ({ shop, isSelected, showLabel, onPress }) => {
    const styleMeta = getStyleMeta(shop.primaryStyleCode);
    const markerTint = isSelected ? COLORS.accent : shop.markerColor || styleMeta.color;
    const [tracksViewChanges, setTracksViewChanges] = useState<boolean>(true);

    useEffect(() => {
      setTracksViewChanges(true);
      const timer = setTimeout(() => setTracksViewChanges(false), TRACK_VIEW_CHANGES_MS);
      return () => clearTimeout(timer);
    }, [isSelected, showLabel, markerTint, shop.experienceScore, shop.name]);

    return (
      <Marker
        coordinate={{ latitude: shop.latitude, longitude: shop.longitude }}
        pinColor={markerTint}
        zIndex={isSelected ? 99 : 1}
        tracksViewChanges={tracksViewChanges}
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
            <Ionicons name="star" size={9} color={COLORS.star} />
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
  },
  // Mỗi lần tải lại danh sách, `shop` là object mới dù nội dung y hệt: chỉ so các trường
  // marker thật sự hiển thị, để 95 marker không render lại sau mỗi lần đổi tâm tìm kiếm.
  (prev, next) =>
    prev.isSelected === next.isSelected &&
    prev.showLabel === next.showLabel &&
    prev.onPress === next.onPress &&
    prev.shop.id === next.shop.id &&
    prev.shop.latitude === next.shop.latitude &&
    prev.shop.longitude === next.shop.longitude &&
    prev.shop.name === next.shop.name &&
    prev.shop.experienceScore === next.shop.experienceScore &&
    prev.shop.markerColor === next.shop.markerColor &&
    prev.shop.primaryStyleCode === next.shop.primaryStyleCode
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
    borderColor: COLORS.star,
    transform: [{ scale: 1.12 }],
  },
  pillText: {
    color: COLORS.white,
    fontWeight: "700",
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

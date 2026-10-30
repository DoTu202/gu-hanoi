import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, RADIUS, SHADOW, SPACING, getStyleMeta } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";
import { BookmarkButton } from "../ui/BookmarkButton";
import { ShopPhoto } from "../ui/ShopPhoto";

export interface HomeShopCardProps {
  shop: NearbyShopItem;
  onOpenDetail: (shop: NearbyShopItem) => void;
  onLocateOnMap: (shop: NearbyShopItem) => void;
}

/** "Đang mở" / "Tạm nghỉ" / "Đã đóng" theo dữ liệu nearby. */
function openStatus(shop: NearbyShopItem) {
  if (shop.isOpenNow) {
    return { label: "Đang mở", dot: COLORS.success };
  }
  if (shop.temporarilyClosedUntil) {
    return { label: "Tạm nghỉ", dot: COLORS.warning };
  }
  return { label: "Đã đóng", dot: COLORS.danger };
}

/**
 * Thẻ quán trên feed Trang chủ (photo-first): ảnh lớn bo góc, thông tin gọn bên dưới.
 * Chạm cả thẻ để mở chi tiết; nút định vị trên ảnh để xem trên bản đồ; tim để lưu quán.
 */
export const HomeShopCard: React.FC<HomeShopCardProps> = React.memo(
  ({ shop, onOpenDetail, onLocateOnMap }) => {
    const { rf, isTablet } = useResponsive();
    const styleMeta = getStyleMeta(shop.primaryStyleCode);
    const distance =
      shop.distanceMeters >= 1000
        ? `${(shop.distanceMeters / 1000).toFixed(1)} km`
        : `${shop.distanceMeters} m`;
    const status = openStatus(shop);

    return (
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onOpenDetail(shop)}
        style={[styles.card, { flex: isTablet ? 0.5 : 1, marginHorizontal: isTablet ? 6 : 0 }]}
        accessibilityRole="button"
        accessibilityLabel={`${shop.name}, ${status.label}, cách ${distance}`}
      >
        <ShopPhoto
          uri={shop.coverImageUrl}
          styleCode={shop.primaryStyleCode}
          style={[styles.photo, { height: rf(212) }]}
        >
          <View style={styles.photoTop}>
            <View style={styles.glassPill}>
              <View style={[styles.statusDot, { backgroundColor: status.dot }]} />
              <Text style={styles.glassPillText}>{status.label}</Text>
            </View>
            <BookmarkButton shopId={shop.id} size={rf(19)} style={styles.roundBtn} />
          </View>
          <TouchableOpacity
            style={[styles.roundBtn, styles.mapBtn]}
            onPress={() => onLocateOnMap(shop)}
            hitSlop={6}
            accessibilityLabel={`Xem ${shop.name} trên bản đồ`}
          >
            <Ionicons name="navigate" size={rf(16)} color={COLORS.accent} />
          </TouchableOpacity>
        </ShopPhoto>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={[styles.shopName, { fontSize: rf(17) }]} numberOfLines={1}>
              {shop.name}
            </Text>
            <View style={styles.score}>
              <Ionicons name="star" size={rf(13)} color={COLORS.star} />
              <Text style={[styles.scoreText, { fontSize: rf(14) }]}>
                {shop.experienceScore.toFixed(1)}
              </Text>
            </View>
          </View>
          <Text style={[styles.meta, { fontSize: rf(13) }]} numberOfLines={1}>
            <Text style={styles.metaStyle}>{styleMeta.nameVi}</Text>
            {`  ·  ${shop.district}  ·  ${distance}`}
          </Text>
          {shop.shortSummary ? (
            <Text style={[styles.summary, { fontSize: rf(13) }]} numberOfLines={2}>
              {shop.shortSummary}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  }
);

const styles = StyleSheet.create({
  card: { marginBottom: SPACING.xs },
  photo: { borderRadius: RADIUS.xl },
  photoTop: {
    position: "absolute",
    top: SPACING.sm,
    left: SPACING.sm,
    right: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  glassPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  glassPillText: { fontSize: 12, fontWeight: "700", color: COLORS.textMain },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },
  mapBtn: { position: "absolute", right: SPACING.sm, bottom: SPACING.sm },
  body: { paddingTop: SPACING.sm, paddingHorizontal: 2, gap: 3 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  shopName: { flex: 1, fontWeight: "800", color: COLORS.textMain },
  score: { flexDirection: "row", alignItems: "center", gap: 3 },
  scoreText: { fontWeight: "700", color: COLORS.textMain },
  meta: { color: COLORS.textMuted },
  metaStyle: { fontWeight: "700", color: COLORS.textMain },
  summary: { color: COLORS.textMain, lineHeight: 19, marginTop: 2 },
});

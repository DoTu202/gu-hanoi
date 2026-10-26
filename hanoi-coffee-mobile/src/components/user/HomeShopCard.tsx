import React from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS, RADIUS, SHADOW, SPACING, getStyleMeta } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";
import { BookmarkButton } from "../ui/BookmarkButton";

export interface HomeShopCardProps {
  shop: NearbyShopItem;
  onOpenDetail: (shop: NearbyShopItem) => void;
  onLocateOnMap: (shop: NearbyShopItem) => void;
}

/** "Đang mở" / "Tạm nghỉ" / "Đã đóng" theo dữ liệu nearby. */
function openStatus(shop: NearbyShopItem) {
  if (shop.isOpenNow) {
    return { label: "Đang mở", icon: "time-outline" as const, fg: COLORS.success, bg: COLORS.successSoft };
  }
  if (shop.temporarilyClosedUntil) {
    return { label: "Tạm nghỉ", icon: "pause-circle-outline" as const, fg: COLORS.warning, bg: COLORS.warningSoft };
  }
  return { label: "Đã đóng", icon: "moon-outline" as const, fg: COLORS.danger, bg: COLORS.dangerSoft };
}

/**
 * Thẻ quán trên feed Trang chủ. Chạm cả thẻ để mở chi tiết; nút nhỏ bên phải để định vị
 * trên bản đồ; tim để lưu quán.
 */
export const HomeShopCard: React.FC<HomeShopCardProps> = React.memo(
  ({ shop, onOpenDetail, onLocateOnMap }) => {
    const { rf, isTablet } = useResponsive();
    const styleMeta = getStyleMeta(shop.primaryStyleCode);
    const distance =
      shop.distanceMeters >= 1000
        ? `${(shop.distanceMeters / 1000).toFixed(1)} km`
        : `${shop.distanceMeters} m`;
    const coverUri = getShopCoverImage(shop.slug, shop.coverImageUrl, shop.primaryStyleCode);
    const status = openStatus(shop);

    return (
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onOpenDetail(shop)}
        style={[styles.card, { flex: isTablet ? 0.5 : 1, marginHorizontal: isTablet ? 6 : 0 }]}
        accessibilityRole="button"
        accessibilityLabel={`${shop.name}, ${status.label}, cách ${distance}`}
      >
        <View style={styles.coverWrapper}>
          <Image source={{ uri: coverUri }} style={styles.coverImg} resizeMode="cover" />
          <View style={styles.coverTop}>
            <View style={styles.scoreBadge}>
              <Ionicons name="star" size={rf(11)} color={COLORS.star} />
              <Text style={styles.scoreText}>{shop.experienceScore.toFixed(1)}</Text>
            </View>
            <BookmarkButton shopId={shop.id} size={rf(19)} style={styles.heartBtn} />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.metaRow}>
            <View style={[styles.pill, { backgroundColor: status.bg }]}>
              <Ionicons name={status.icon} size={rf(12)} color={status.fg} />
              <Text style={[styles.pillText, { color: status.fg }]}>{status.label}</Text>
            </View>
            <View style={[styles.pill, { backgroundColor: COLORS.subtle }]}>
              <MaterialCommunityIcons name={styleMeta.iconName} size={rf(12)} color={styleMeta.color} />
              <Text style={[styles.pillText, { color: COLORS.textMain }]} numberOfLines={1}>
                {styleMeta.nameVi}
              </Text>
            </View>
          </View>

          <View style={styles.titleRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.shopName, { fontSize: rf(16) }]} numberOfLines={1}>
                {shop.name}
              </Text>
              <Text style={[styles.shopAddress, { fontSize: rf(12.5) }]} numberOfLines={1}>
                {shop.district} · {distance} · {shop.addressLine}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.mapBtn}
              onPress={() => onLocateOnMap(shop)}
              hitSlop={6}
              accessibilityLabel={`Xem ${shop.name} trên bản đồ`}
            >
              <Ionicons name="navigate" size={rf(16)} color={COLORS.accent} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.summaryText, { fontSize: rf(13) }]} numberOfLines={2}>
            {shop.shortSummary}
          </Text>

          <View style={styles.pillarRow}>
            <Pillar label="Đồ uống" value={shop.drinkScore} />
            <View style={styles.pillarDivider} />
            <Pillar label="Phục vụ" value={shop.serviceScore} />
            <View style={styles.pillarDivider} />
            <Pillar label="Không gian" value={shop.spaceScore} />
          </View>
        </View>
      </TouchableOpacity>
    );
  }
);

const Pillar: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <View style={styles.pillar}>
    <Text style={styles.pillarValue}>{value.toFixed(1)}</Text>
    <Text style={styles.pillarLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    overflow: "hidden",
    ...SHADOW.card,
  },
  coverWrapper: {
    height: 176,
    backgroundColor: COLORS.subtle,
  },
  coverImg: { width: "100%", height: "100%" },
  coverTop: {
    position: "absolute",
    top: SPACING.sm,
    left: SPACING.sm,
    right: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  scoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(43, 29, 20, 0.72)",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  scoreText: { color: COLORS.white, fontWeight: "700", fontSize: 12.5 },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: SPACING.md, gap: SPACING.xs },
  metaRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    maxWidth: "62%",
  },
  pillText: { fontSize: 11.5, fontWeight: "600" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  shopName: { fontWeight: "700", color: COLORS.textMain },
  shopAddress: { color: COLORS.textMuted, marginTop: 2 },
  mapBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryText: { color: COLORS.textMain, lineHeight: 19 },
  pillarRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.xs,
    marginTop: 4,
  },
  pillar: { flex: 1, alignItems: "center" },
  pillarValue: { fontSize: 14, fontWeight: "700", color: COLORS.textMain },
  pillarLabel: { fontSize: 11, color: COLORS.textMuted },
  pillarDivider: { width: 1, height: 22, backgroundColor: COLORS.border },
});

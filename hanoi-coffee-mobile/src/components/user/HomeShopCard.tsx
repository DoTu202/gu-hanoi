import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS, getStyleMeta } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";
import { BookmarkButton } from "../ui/BookmarkButton";

export interface HomeShopCardProps {
  shop: NearbyShopItem;
  onOpenDetail: (shop: NearbyShopItem) => void;
  onLocateOnMap: (shop: NearbyShopItem) => void;
}

/**
 * Card quán lớn trên feed Trang chủ: ảnh bìa + điểm + trạng thái mở cửa,
 * điểm 3 trụ cột và 2 nút "Định vị Map" / "Đọc Review & Menu".
 */
export const HomeShopCard: React.FC<HomeShopCardProps> = React.memo(
  ({ shop, onOpenDetail, onLocateOnMap }) => {
    const { rf, rs, isTablet } = useResponsive();
    const styleMeta = getStyleMeta(shop.primaryStyleCode);
    const distKm = (shop.distanceMeters / 1000).toFixed(1);
    const coverUri = getShopCoverImage(shop.slug, shop.coverImageUrl, shop.primaryStyleCode);
    const openColor = shop.isOpenNow ? COLORS.success : COLORS.danger;

    return (
      <View
        style={[
          styles.card,
          { flex: isTablet ? 0.5 : 1, marginHorizontal: isTablet ? 6 : 0, padding: rs(12) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.coverWrapper}
          onPress={() => onOpenDetail(shop)}
        >
          <Image source={{ uri: coverUri }} style={styles.coverImg} resizeMode="cover" />
          <View style={styles.coverOverlayTop}>
            <View style={styles.badgeRow}>
              <View
                style={[styles.scoreBadge, { backgroundColor: shop.markerColor || styleMeta.color }]}
              >
                <MaterialCommunityIcons name={styleMeta.iconName} size={rf(11)} color={COLORS.white} />
                <Text style={styles.scoreBadgeText}>{shop.experienceScore.toFixed(1)}</Text>
                <Ionicons name="star" size={rf(10)} color="#FDE68A" />
              </View>
              <View
                style={[
                  styles.openBadge,
                  {
                    backgroundColor: shop.isOpenNow
                      ? "rgba(209, 250, 229, 0.95)"
                      : "rgba(254, 226, 226, 0.95)",
                  },
                ]}
              >
                <Ionicons
                  name={shop.isOpenNow ? "time-outline" : "close-circle-outline"}
                  size={rf(11)}
                  color={openColor}
                />
                <Text style={{ fontSize: rf(10), fontWeight: "700", color: openColor }}>
                  {shop.isOpenNow ? "Đang mở cửa" : "Đã đóng cửa"}
                </Text>
              </View>
            </View>

            <BookmarkButton shopId={shop.id} size={rf(19)} style={styles.heartBtn} />
          </View>
        </TouchableOpacity>

        <View>
          <Text style={[styles.shopName, { fontSize: rf(16) }]} numberOfLines={1}>
            {shop.name}
          </Text>
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={rf(13)} color={COLORS.textMuted} />
            <Text style={[styles.shopAddress, { fontSize: rf(12) }]} numberOfLines={1}>
              {shop.addressLine}, {shop.district} • Cách {distKm} km
            </Text>
          </View>
        </View>

        <Text style={[styles.summaryText, { fontSize: rf(13) }]} numberOfLines={2}>
          {shop.shortSummary}
        </Text>

        <View style={styles.pillarRow}>
          <PillarPill
            icon={<MaterialCommunityIcons name="coffee-outline" size={rf(13)} color={COLORS.primary} />}
            label="Đồ uống"
            value={shop.drinkScore}
            fontSize={rf(11)}
          />
          <PillarPill
            icon={<Ionicons name="happy-outline" size={rf(13)} color={COLORS.success} />}
            label="Phục vụ"
            value={shop.serviceScore}
            fontSize={rf(11)}
          />
          <PillarPill
            icon={<Ionicons name="leaf-outline" size={rf(13)} color="#2563EB" />}
            label="Không gian"
            value={shop.spaceScore}
            fontSize={rf(11)}
          />
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.mapJumpBtn} onPress={() => onLocateOnMap(shop)}>
            <Ionicons name="navigate-outline" size={rf(14)} color={COLORS.textMain} />
            <Text style={[styles.mapJumpBtnText, { fontSize: rf(12) }]}>Định vị Map</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.detailJumpBtn} onPress={() => onOpenDetail(shop)}>
            <Text style={[styles.detailJumpBtnText, { fontSize: rf(12) }]}>Đọc Review & Menu</Text>
            <Ionicons name="arrow-forward" size={rf(14)} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }
);

const PillarPill: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: number | string;
  fontSize: number;
}> = ({ icon, label, value, fontSize }) => (
  <View style={styles.pillarPill}>
    {icon}
    <Text style={[styles.pillarText, { fontSize }]} numberOfLines={1}>
      {label}: <Text style={styles.pillarBold}>{value}</Text>
    </Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  coverWrapper: {
    width: "100%",
    height: 158,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: COLORS.subtle,
    position: "relative",
  },
  coverImg: {
    width: "100%",
    height: "100%",
  },
  coverOverlayTop: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  scoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  scoreBadgeText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 11,
  },
  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  heartBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  shopName: {
    fontWeight: "800",
    color: COLORS.textMain,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  shopAddress: {
    color: COLORS.textMuted,
    flex: 1,
  },
  summaryText: {
    color: COLORS.textMain,
    lineHeight: 19,
  },
  pillarRow: {
    flexDirection: "row",
    gap: 6,
  },
  pillarPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  pillarText: {
    flexShrink: 1,
    color: COLORS.textMain,
  },
  pillarBold: {
    fontWeight: "800",
  },
  actionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  mapJumpBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingVertical: 10,
    borderRadius: 12,
  },
  mapJumpBtnText: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  detailJumpBtn: {
    flex: 1.35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 12,
  },
  detailJumpBtnText: {
    fontWeight: "700",
    color: COLORS.white,
  },
});

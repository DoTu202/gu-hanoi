import React from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS, getStyleMeta } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";
import { BookmarkButton } from "../ui/BookmarkButton";

export interface SelectedShopCardProps {
  shop: NearbyShopItem;
  position: number;
  total: number;
  onStep: (direction: -1 | 1) => void;
  onClose: () => void;
  onOpenDetail: (shop: NearbyShopItem) => void;
  onOpenDirections: (shop: NearbyShopItem) => void;
  onCopyWifi: (shop: NearbyShopItem) => void;
}

/** Card nổi đáy bản đồ cho quán đang chọn: điều hướng trước/sau, thông tin nhanh và 3 nút hành động. */
export const SelectedShopCard: React.FC<SelectedShopCardProps> = ({
  shop,
  position,
  total,
  onStep,
  onClose,
  onOpenDetail,
  onOpenDirections,
  onCopyWifi,
}) => {
  const { rf, contentMaxWidth } = useResponsive();
  const styleMeta = getStyleMeta(shop.primaryStyleCode);
  const coverUri = getShopCoverImage(shop.slug, shop.coverImageUrl, shop.primaryStyleCode);

  return (
    <View style={styles.wrapper}>
      <View style={[styles.card, { maxWidth: contentMaxWidth }]}>
        <View style={styles.topNavRow}>
          <View style={styles.stepperPill}>
            <TouchableOpacity style={styles.stepperBtn} onPress={() => onStep(-1)}>
              <Ionicons name="chevron-back" size={14} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.stepperText}>
              {position} / {total}
            </Text>
            <TouchableOpacity style={styles.stepperBtn} onPress={() => onStep(1)}>
              <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.styleTagPill}>
            <MaterialCommunityIcons name={styleMeta.iconName} size={12} color={styleMeta.color} />
            <Text style={[styles.styleTagText, { color: styleMeta.color }]} numberOfLines={1}>
              {styleMeta.nameVi}
            </Text>
          </View>

          <View style={styles.topRightBtns}>
            <BookmarkButton
              shopId={shop.id}
              size={rf(16)}
              inactiveColor={COLORS.textMuted}
              style={styles.iconBtn}
            />
            <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
              <Ionicons name="close" size={rf(16)} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bodyRow}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.imageContainer}
            onPress={() => onOpenDetail(shop)}
          >
            <Image source={{ uri: coverUri }} style={styles.image} resizeMode="cover" />
            <View style={styles.imageScoreOverlay}>
              <Ionicons name="star" size={11} color={COLORS.star} />
              <Text style={styles.imageScoreText}>{shop.experienceScore.toFixed(1)}</Text>
            </View>
            <View
              style={[
                styles.imageStatusBadge,
                {
                  backgroundColor: shop.isOpenNow
                    ? "rgba(5, 150, 105, 0.92)"
                    : "rgba(220, 38, 38, 0.92)",
                },
              ]}
            >
              <View style={styles.statusDot} />
              <Text style={styles.imageStatusText}>
                {shop.isOpenNow ? "Đang mở" : shop.temporarilyClosedUntil ? "Tạm nghỉ" : "Đóng cửa"}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.infoContent}>
            <View>
              <Text style={[styles.shopName, { fontSize: rf(15) }]} numberOfLines={1}>
                {shop.name}
              </Text>
              <View style={styles.addrRow}>
                <Ionicons name="location-outline" size={rf(12)} color={COLORS.accent} />
                <Text style={[styles.shopAddr, { fontSize: rf(11) }]} numberOfLines={1}>
                  {shop.addressLine}, {shop.district} • {(shop.distanceMeters / 1000).toFixed(1)} km
                </Text>
              </View>
            </View>

            <View style={styles.pillarStrip}>
              <View style={styles.pillarBox}>
                <MaterialCommunityIcons name="coffee-outline" size={rf(12)} color={COLORS.primary} />
                <Text style={styles.pillarBoxText}>{shop.drinkScore}</Text>
              </View>
              <View style={styles.pillarBox}>
                <Ionicons name="happy-outline" size={rf(12)} color={COLORS.success} />
                <Text style={styles.pillarBoxText}>{shop.serviceScore}</Text>
              </View>
              <View style={styles.pillarBox}>
                <Ionicons name="leaf-outline" size={rf(12)} color={COLORS.info} />
                <Text style={styles.pillarBoxText}>{shop.spaceScore}</Text>
              </View>
            </View>

            <Text style={[styles.summary, { fontSize: rf(11.5) }]} numberOfLines={2}>
              {shop.shortSummary}
            </Text>
          </View>
        </View>

        <View style={styles.buttonsRow}>
          <TouchableOpacity style={styles.wifiCopyBtn} onPress={() => onCopyWifi(shop)}>
            <Ionicons name="wifi" size={rf(13)} color={COLORS.primary} />
            <Text style={[styles.wifiCopyText, { fontSize: rf(11) }]} numberOfLines={1}>
              {shop.wifiPassword || "Free"}
            </Text>
            <Ionicons name="copy-outline" size={rf(11)} color={COLORS.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.directionsBtn} onPress={() => onOpenDirections(shop)}>
            <Ionicons name="navigate-outline" size={rf(13)} color={COLORS.accent} />
            <Text style={[styles.directionsBtnText, { fontSize: rf(11.5) }]} numberOfLines={1}>
              Chỉ đường
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.openDetailBtn} onPress={() => onOpenDetail(shop)}>
            <Text style={[styles.openDetailBtnText, { fontSize: rf(11.5) }]} numberOfLines={1}>
              Chi tiết
            </Text>
            <Ionicons name="arrow-forward" size={rf(13)} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

/** Chiều cao xấp xỉ của card (dùng để đẩy cột nút nổi lên trên). */
export const SELECTED_SHOP_CARD_OFFSET = 236;

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    alignItems: "center",
  },
  card: {
    width: "100%",
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    shadowColor: COLORS.textMain,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  topNavRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stepperPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.subtle,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 4,
  },
  stepperBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
    paddingHorizontal: 4,
  },
  styleTagPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  styleTagText: {
    fontSize: 10.5,
    fontWeight: "700",
    flexShrink: 1,
  },
  topRightBtns: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "stretch",
  },
  imageContainer: {
    width: 106,
    height: 112,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: COLORS.subtle,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageScoreOverlay: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(35, 24, 16, 0.84)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
  },
  imageScoreText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
  },
  imageStatusBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.white,
  },
  imageStatusText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "700",
  },
  infoContent: {
    flex: 1,
    justifyContent: "space-between",
    gap: 5,
  },
  shopName: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  addrRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  shopAddr: {
    color: COLORS.textMuted,
    flex: 1,
  },
  pillarStrip: {
    flexDirection: "row",
    gap: 5,
  },
  pillarBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    backgroundColor: COLORS.subtle,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillarBoxText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  summary: {
    color: COLORS.textMain,
    lineHeight: 16,
  },
  buttonsRow: {
    flexDirection: "row",
    gap: 7,
  },
  wifiCopyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  wifiCopyText: {
    fontWeight: "700",
    color: COLORS.textMain,
    flexShrink: 1,
  },
  directionsBtn: {
    flex: 0.95,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: COLORS.brand,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  directionsBtnText: {
    flexShrink: 1,
    fontWeight: "700",
    color: COLORS.accent,
  },
  openDetailBtn: {
    flex: 1.05,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  openDetailBtnText: {
    flexShrink: 1,
    fontWeight: "700",
    color: COLORS.white,
  },
});

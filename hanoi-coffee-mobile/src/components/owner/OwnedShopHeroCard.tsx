import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS, getStyleMeta } from "../../theme/theme";
import { OwnedShopItem } from "../../types/api.types";
import { StatusBadge } from "../ui/StatusBadge";

interface OwnedShopHeroCardProps {
  shop: OwnedShopItem;
  rf: (size: number) => number;
  onViewPublicDetail: (shop: OwnedShopItem) => void;
  onOpenEditOperations: (shop: OwnedShopItem) => void;
}

/**
 * Domain Component (Memoized): Thẻ Hero Showcase của Quán sở hữu trong Merchant Studio.
 * Hiển thị ảnh bìa, trạng thái xuất bản, bộ điểm 3 trụ cột @bemycoffee.hn và 2 nút thao tác nhanh.
 */
export const OwnedShopHeroCard: React.FC<OwnedShopHeroCardProps> = React.memo(
  ({ shop, rf, onViewPublicDetail, onOpenEditOperations }) => {
    const primaryStyleCode = shop.tags?.[0]?.tag?.code || "SPECIALTY";
    const styleMeta = getStyleMeta(primaryStyleCode);

    return (
      <View style={styles.heroCard}>
        <View style={styles.heroCoverWrap}>
          <Image
            source={{
              uri: getShopCoverImage(
                shop.slug,
                shop.coverImageUrl,
                primaryStyleCode
              ),
            }}
            style={styles.heroCoverImg}
            resizeMode="cover"
          />
          <View style={styles.heroOverlayTop}>
            <View style={styles.verifiedBadge}>
              <Ionicons name="shield-checkmark" size={13} color="#10B981" />
              <Text style={styles.verifiedBadgeText}>Chủ Quán Xác Thực</Text>
            </View>
            <StatusBadge mode="shop" status={shop.status || "PUBLISHED"} />
          </View>

          <View style={styles.heroOverlayBottom}>
            <View style={styles.styleTagPill}>
              <MaterialCommunityIcons
                name={styleMeta.iconName}
                size={12}
                color="#FDE68A"
              />
              <Text style={styles.styleTagPillText}>{styleMeta.nameVi}</Text>
            </View>
            <Text
              style={[styles.heroShopName, { fontSize: rf(20) }]}
              numberOfLines={1}
            >
              {shop.name}
            </Text>
            <View style={styles.heroAddressRow}>
              <Ionicons
                name="location-outline"
                size={13}
                color="rgba(255,255,255,0.85)"
              />
              <Text style={styles.heroAddressText} numberOfLines={1}>
                {shop.addressLine}, Quận {shop.district}
              </Text>
            </View>
          </View>
        </View>

        {/* DẢI 4 CHỈ SỐ TRẢI NGHIỆM 3 TRỤ CỘT */}
        <View style={styles.metricsStrip}>
          <View style={styles.metricCell}>
            <View style={styles.metricValueRow}>
              <Text style={[styles.metricValue, { color: COLORS.accent }]}>
                {Number(shop.overallExperienceScore || 8.8).toFixed(1)}
              </Text>
              <Ionicons name="star" size={12} color="#D97706" />
            </View>
            <Text style={styles.metricLabel}>Điểm Tổng</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={styles.metricValue}>
              {Number(shop.editorialDrinkScore || 9.0).toFixed(1)}
            </Text>
            <Text style={styles.metricLabel}>Đồ uống (45%)</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={styles.metricValue}>
              {Number(shop.editorialServiceScore || 8.6).toFixed(1)}
            </Text>
            <Text style={styles.metricLabel}>Dịch vụ (35%)</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={styles.metricValue}>
              {Number(shop.editorialSpaceScore || 9.0).toFixed(1)}
            </Text>
            <Text style={styles.metricLabel}>Không gian (20%)</Text>
          </View>
        </View>

        {/* DẢI NÚT HÀNH ĐỘNG NHANH */}
        <View style={styles.heroActionRow}>
          <TouchableOpacity
            style={styles.secondaryHeroBtn}
            onPress={() => onViewPublicDetail(shop)}
            activeOpacity={0.85}
          >
            <Ionicons name="eye-outline" size={16} color={COLORS.primary} />
            <Text style={styles.secondaryHeroBtnText}>Xem Trang Quán</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryHeroBtn}
            onPress={() => onOpenEditOperations(shop)}
            activeOpacity={0.88}
          >
            <Ionicons name="create-outline" size={16} color={COLORS.white} />
            <Text style={styles.primaryHeroBtnText}>Cập Nhật Vận Hành</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
);

OwnedShopHeroCard.displayName = "OwnedShopHeroCard";

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    marginBottom: 14,
  },
  heroCoverWrap: {
    height: 185,
    width: "100%",
    position: "relative",
    backgroundColor: COLORS.primary,
  },
  heroCoverImg: {
    width: "100%",
    height: "100%",
  },
  heroOverlayTop: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(25, 18, 13, 0.82)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  verifiedBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
  },
  heroOverlayBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingTop: 22,
    paddingBottom: 12,
    backgroundColor: "rgba(25, 18, 13, 0.65)",
  },
  styleTagPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    backgroundColor: "rgba(200, 90, 50, 0.9)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 4,
  },
  styleTagPillText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "800",
  },
  heroShopName: {
    color: COLORS.white,
    fontWeight: "800",
  },
  heroAddressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  heroAddressText: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 12,
    flex: 1,
  },
  metricsStrip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: "#FAF6F0",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  metricCell: {
    flex: 1,
    alignItems: "center",
  },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  metricLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
    fontWeight: "600",
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.border,
  },
  heroActionRow: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
  },
  secondaryHeroBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  secondaryHeroBtnText: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  primaryHeroBtn: {
    flex: 1.25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
  },
  primaryHeroBtnText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 13,
  },
});

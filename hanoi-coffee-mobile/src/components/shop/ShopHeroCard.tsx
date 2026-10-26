import React from "react";
import { ImageBackground, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";
import { ShopDetailData } from "../../types/api.types";
import { formatShortPriceRange } from "../../utils/formatters";

export interface ShopHeroCardProps {
  shop: ShopDetailData;
}

/** Ảnh bìa lớn với tên quán, địa chỉ, giờ mở cửa và khoảng giá. */
export const ShopHeroCard: React.FC<ShopHeroCardProps> = ({ shop }) => {
  const { rf, rs } = useResponsive();
  const primaryTag = shop.tags?.[0]?.tag;
  const primaryStyleCode = primaryTag?.code || "SPECIALTY";
  const coverUri = getShopCoverImage(shop.slug, shop.coverImageUrl, primaryStyleCode);

  return (
    <ImageBackground
      source={{ uri: coverUri }}
      style={[styles.card, { backgroundColor: primaryTag?.markerColor || COLORS.primary }]}
      imageStyle={styles.bgImage}
      resizeMode="cover"
    >
      <View style={[styles.overlay, { padding: rs(18) }]}>
        <View style={styles.topRow}>
          <Text style={styles.tagBadge} numberOfLines={1}>
            {primaryTag?.nameVi || "Specialty"} • Quận {shop.district}
          </Text>
          <View style={styles.scoreBadge}>
            <Ionicons name="star" size={12} color={COLORS.textMain} />
            <Text style={styles.scoreText}>{shop.overallExperienceScore} / 10</Text>
          </View>
        </View>

        <View style={{ marginTop: 48, gap: 4 }}>
          <Text style={[styles.title, { fontSize: rf(22) }]}>{shop.name}</Text>
          <View style={styles.addrRow}>
            <Ionicons name="location-outline" size={rf(15)} color={COLORS.subtle} />
            <Text style={[styles.addr, { fontSize: rf(13) }]}>
              {shop.addressLine}, Quận {shop.district}, Hà Nội
            </Text>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Ionicons name="time-outline" size={13} color={COLORS.white} />
              <Text style={styles.metaText}>{shop.openingHours}</Text>
            </View>
            <View style={styles.metaPill}>
              <Ionicons name="cash-outline" size={13} color={COLORS.white} />
              <Text style={styles.metaText}>
                {formatShortPriceRange(shop.priceMin, shop.priceMax)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 22, overflow: "hidden" },
  bgImage: { borderRadius: 22 },
  overlay: {
    backgroundColor: "rgba(28, 18, 12, 0.54)",
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  tagBadge: {
    flexShrink: 1,
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
    backgroundColor: "rgba(0,0,0,0.42)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: "hidden",
  },
  scoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.star,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  scoreText: { fontWeight: "700", color: COLORS.textMain, fontSize: 12 },
  title: { color: COLORS.white, fontWeight: "700", marginTop: 4 },
  addrRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  addr: { color: COLORS.subtle, flex: 1 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.42)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  metaText: { color: COLORS.white, fontSize: 11, fontWeight: "600" },
});

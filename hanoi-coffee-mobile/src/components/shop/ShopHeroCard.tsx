import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, RADIUS, SPACING, getStyleMeta } from "../../theme/theme";
import { ShopDetailData } from "../../types/api.types";
import { formatShortPriceRange } from "../../utils/formatters";
import { ShopPhoto } from "../ui/ShopPhoto";

export interface ShopHeroCardProps {
  shop: ShopDetailData;
}

/** Ảnh bìa lớn, dưới là tên quán, phong cách, điểm, địa chỉ, giờ mở cửa và khoảng giá. */
export const ShopHeroCard: React.FC<ShopHeroCardProps> = ({ shop }) => {
  const { rf } = useResponsive();
  const primaryStyleCode = shop.tags?.[0]?.tag?.code || "SPECIALTY";
  const styleMeta = getStyleMeta(primaryStyleCode);

  return (
    <View style={styles.container}>
      <ShopPhoto
        uri={shop.coverImageUrl}
        styleCode={primaryStyleCode}
        style={[styles.photo, { height: rf(280) }]}
      >
        <View style={styles.scoreBadge}>
          <Ionicons name="star" size={13} color={COLORS.star} />
          <Text style={styles.scoreText}>{shop.overallExperienceScore}</Text>
          <Text style={styles.scoreMax}>/10</Text>
        </View>
      </ShopPhoto>

      <View style={styles.info}>
        <View style={styles.styleRow}>
          <MaterialCommunityIcons name={styleMeta.iconName} size={15} color={styleMeta.color} />
          <Text style={styles.styleText}>{styleMeta.nameVi}</Text>
          <Text style={styles.styleText}>·</Text>
          <Text style={styles.styleText}>Quận {shop.district}</Text>
        </View>
        <Text style={[styles.title, { fontSize: rf(26), lineHeight: rf(32) }]}>{shop.name}</Text>
        <View style={styles.addrRow}>
          <Ionicons name="location-outline" size={rf(15)} color={COLORS.textMuted} />
          <Text style={[styles.addr, { fontSize: rf(13.5) }]}>
            {shop.addressLine}, Quận {shop.district}, Hà Nội
          </Text>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Ionicons name="time-outline" size={14} color={COLORS.accent} />
            <Text style={styles.metaText}>{shop.openingHours}</Text>
          </View>
          <View style={styles.metaPill}>
            <Ionicons name="cash-outline" size={14} color={COLORS.accent} />
            <Text style={styles.metaText}>
              {formatShortPriceRange(shop.priceMin, shop.priceMax)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: SPACING.md },
  photo: { borderRadius: RADIUS.xl },
  scoreBadge: {
    position: "absolute",
    left: SPACING.md,
    bottom: SPACING.md,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  scoreText: { fontWeight: "800", color: COLORS.textMain, fontSize: 15 },
  scoreMax: { fontWeight: "600", color: COLORS.textMuted, fontSize: 12 },
  info: { gap: 6, paddingHorizontal: 2 },
  styleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  styleText: { fontSize: 13, fontWeight: "600", color: COLORS.textMuted },
  title: { color: COLORS.textMain, fontWeight: "800" },
  addrRow: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  addr: { color: COLORS.textMuted, flex: 1 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs, marginTop: 4 },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  metaText: { color: COLORS.textMain, fontSize: 12.5, fontWeight: "600" },
});

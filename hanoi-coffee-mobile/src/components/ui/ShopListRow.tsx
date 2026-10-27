import React, { ReactNode } from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";

export interface ShopListRowShop {
  slug: string;
  name: string;
  coverImageUrl?: string | null;
  primaryStyleCode?: string | null;
  addressLine?: string | null;
  district?: string | null;
  score?: number | string | null;
  summary?: string | null;
}

export interface ShopListRowProps {
  shop: ShopListRowShop;
  onPress?: () => void;
  /** Cột hành động bên phải (nút Xem / Bỏ lưu / Claim…). */
  rightSlot?: ReactNode;
}

/**
 * Hàng quán dạng compact (ảnh vuông + tên + điểm + địa chỉ + tóm tắt).
 * Dùng cho danh sách Đã lưu, kết quả tìm quán để Claim, danh mục Admin…
 */
export const ShopListRow: React.FC<ShopListRowProps> = React.memo(
  ({ shop, onPress, rightSlot }) => {
    const { rf } = useResponsive();
    const coverUri = getShopCoverImage(
      shop.slug,
      shop.coverImageUrl,
      shop.primaryStyleCode
    );
    const hasScore = shop.score !== undefined && shop.score !== null;

    const body = (
      <>
        <Image source={{ uri: coverUri }} style={styles.thumb} resizeMode="cover" />
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={[styles.name, { fontSize: rf(15) }]} numberOfLines={1}>
              {shop.name}
            </Text>
            {hasScore ? (
              <View style={styles.scoreInline}>
                <Text style={styles.scoreText}>{shop.score}</Text>
                <Ionicons name="star" size={11} color={COLORS.warning} />
              </View>
            ) : null}
          </View>

          {shop.addressLine ? (
            <View style={styles.addrRow}>
              <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
              <Text style={styles.addr} numberOfLines={1}>
                {shop.addressLine}
                {shop.district ? `, Quận ${shop.district}` : ""}
              </Text>
            </View>
          ) : null}

          {shop.summary ? (
            <Text style={styles.summary} numberOfLines={2}>
              {shop.summary}
            </Text>
          ) : null}
        </View>
        {rightSlot ? <View style={styles.actionCol}>{rightSlot}</View> : null}
      </>
    );

    if (onPress) {
      return (
        <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
          {body}
        </TouchableOpacity>
      );
    }
    return <View style={styles.card}>{body}</View>;
  }
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontWeight: "700", color: COLORS.textMain, flexShrink: 1 },
  scoreInline: { flexDirection: "row", alignItems: "center", gap: 2 },
  scoreText: { fontSize: 12, fontWeight: "700", color: COLORS.warning },
  addrRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  addr: { fontSize: 12, color: COLORS.textMuted, flex: 1 },
  summary: { fontSize: 12, color: COLORS.textMain, marginTop: 4 },
  actionCol: { gap: 6 },
});

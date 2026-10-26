import React from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS, getStyleMeta } from "../../theme/theme";
import { AdminCatalogShopItem } from "../../types/api.types";

export interface CatalogShopRowProps {
  shop: AdminCatalogShopItem;
  toggling: boolean;
  onOpen: (shop: AdminCatalogShopItem) => void;
  onToggleStatus: (shop: AdminCatalogShopItem) => void;
}

/**
 * Hàng quán trong Danh mục Admin: ảnh + điểm, quận, phong cách, nhãn có chủ,
 * điểm 3 trụ cột và nút bật/tắt trạng thái hiển thị.
 */
export const CatalogShopRow: React.FC<CatalogShopRowProps> = React.memo(
  ({ shop, toggling, onOpen, onToggleStatus }) => {
    const isPublished = (shop.status || "PUBLISHED") === "PUBLISHED";
    const styleCode = shop.tags?.[0]?.tag?.code || "SPECIALTY";
    const styleMeta = getStyleMeta(styleCode);
    const coverUri = getShopCoverImage(shop.slug, shop.coverImageUrl, styleCode);

    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.infoTapArea}
          activeOpacity={0.85}
          onPress={() => onOpen(shop)}
        >
          <View style={styles.thumbWrapper}>
            <Image source={{ uri: coverUri }} style={styles.thumb} resizeMode="cover" />
            <View style={styles.thumbScoreBadge}>
              <Ionicons name="star" size={9} color={COLORS.star} />
              <Text style={styles.thumbScoreText}>
                {shop.overallExperienceScore
                  ? Number(shop.overallExperienceScore).toFixed(1)
                  : "8.8"}
              </Text>
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.metaRow}>
              <Text style={styles.districtTag}>{shop.district}</Text>
              <View
                style={[styles.styleMiniPill, { backgroundColor: styleMeta.color + "18" }]}
              >
                <Text style={[styles.styleMiniText, { color: styleMeta.color }]}>
                  {styleMeta.nameVi}
                </Text>
              </View>
              {shop.ownerId ? (
                <View style={styles.ownerBadge}>
                  <Ionicons name="shield-checkmark" size={10} color={COLORS.success} />
                  <Text style={styles.ownerBadgeText}>Owned</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.shopName} numberOfLines={1}>
              {shop.name}
            </Text>

            <View style={styles.addrRow}>
              <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
              <Text style={styles.addrText} numberOfLines={1}>
                {shop.addressLine}
              </Text>
            </View>

            <Text style={styles.pillarScoreSub}>
              Vị {Number(shop.editorialDrinkScore || 9.0).toFixed(1)} · DV{" "}
              {Number(shop.editorialServiceScore || 8.8).toFixed(1)} · KG{" "}
              {Number(shop.editorialSpaceScore || 9.0).toFixed(1)}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statusToggleBtn,
            isPublished ? styles.btnPublished : styles.btnClosed,
          ]}
          onPress={() => onToggleStatus(shop)}
          disabled={toggling}
        >
          {toggling ? (
            <ActivityIndicator size="small" color={COLORS.textMain} />
          ) : (
            <>
              <Ionicons
                name={isPublished ? "checkmark-circle" : "pause-circle"}
                size={14}
                color={isPublished ? COLORS.success : COLORS.warning}
              />
              <Text
                style={[styles.toggleText, { color: isPublished ? COLORS.success : COLORS.warning }]}
              >
                {isPublished ? "ĐANG MỞ" : "TẠM ĐÓNG"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  infoTapArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumbWrapper: {
    width: 66,
    height: 66,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    backgroundColor: COLORS.subtle,
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  thumbScoreBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "rgba(35, 24, 16, 0.85)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  thumbScoreText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.white,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 2,
  },
  districtTag: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.accent,
  },
  styleMiniPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  styleMiniText: {
    fontSize: 9.5,
    fontWeight: "700",
  },
  ownerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ownerBadgeText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: COLORS.success,
  },
  shopName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textMain,
    marginBottom: 2,
  },
  addrRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  addrText: {
    fontSize: 12,
    color: COLORS.textMuted,
    flex: 1,
  },
  pillarScoreSub: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 3,
  },
  statusToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
  },
  btnPublished: {
    backgroundColor: COLORS.successSoft,
  },
  btnClosed: {
    backgroundColor: COLORS.warningSoft,
  },
  toggleText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
});

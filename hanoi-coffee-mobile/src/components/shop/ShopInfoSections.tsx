import React, { ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../ui/Text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";
import {
  ExperienceReviewItem,
  NoiseLevel,
  PowerOutletLevel,
  SeatingComfort,
  ShopDetailData,
  ShopMenuItem,
  WifiQualityLevel,
} from "../../types/api.types";
import {
  NOISE_LEVEL_LABEL,
  POWER_OUTLET_LABEL,
  SEATING_LABEL,
  WIFI_QUALITY_LABEL,
  brewMethodOptions,
  strengthOptions,
} from "../../theme/shopProfile";
import { SectionCard } from "../ui/SectionCard";
import { ReviewCard } from "../reviews/ReviewCard";
import { formatHourAndDay } from "../../utils/formatters";

/** Các section nhỏ, thuần hiển thị của màn Chi tiết quán. */

export const ShopGallery: React.FC<{ shopId: string; images: string[] }> = ({
  shopId,
  images,
}) => (
  <SectionCard
    title={`Hình ảnh (${images.length})`}
    icon={<Ionicons name="images-outline" size={16} color={COLORS.primary} />}
  >
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.galleryRow}
    >
      {images.map((imgUrl, idx) => (
        <Image
          key={`${shopId}-img-${idx}`}
          source={{ uri: imgUrl }}
          style={styles.galleryThumb}
          resizeMode="cover"
        />
      ))}
    </ScrollView>
  </SectionCard>
);

export const ShopAnnouncement: React.FC<{ text: string }> = ({ text }) => (
  <View style={styles.announcementCard}>
    <View style={styles.announcementHeaderRow}>
      <Ionicons name="megaphone-outline" size={15} color={COLORS.warning} />
      <Text style={styles.announcementTitle}>Thông báo từ chủ quán</Text>
    </View>
    <Text style={styles.announcementBody}>{text}</Text>
  </View>
);

export const ShopQuickInfoGrid: React.FC<{
  wifiPassword?: string | null;
  seatingComfort?: string | null;
  powerOutlets?: string | null;
  onCopyWifi: () => void;
}> = ({ wifiPassword, seatingComfort, powerOutlets, onCopyWifi }) => (
  <View style={styles.infoGrid}>
    <TouchableOpacity
      style={styles.infoBox}
      onPress={onCopyWifi}
      disabled={!wifiPassword}
      accessibilityHint={wifiPassword ? "Chạm để sao chép mật khẩu Wi-Fi" : undefined}
    >
      <View style={styles.infoLabelRow}>
        <Ionicons name="wifi" size={14} color={COLORS.accent} />
        <Text style={styles.infoLabel}>Wi-Fi{wifiPassword ? " · chạm để chép" : ""}</Text>
      </View>
      <View style={styles.infoValueRow}>
        <Text style={styles.infoValue} numberOfLines={1}>
          {wifiPassword || "Không cần mật khẩu"}
        </Text>
        {wifiPassword ? <Ionicons name="copy-outline" size={14} color={COLORS.textMuted} /> : null}
      </View>
    </TouchableOpacity>

    <View style={styles.infoBox}>
      <View style={styles.infoLabelRow}>
        <MaterialCommunityIcons name="table-chair" size={14} color={COLORS.accent} />
        <Text style={styles.infoLabel}>Chỗ ngồi</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={2}>
        {SEATING_LABEL[seatingComfort as SeatingComfort] ?? "Đang cập nhật"}
      </Text>
      {powerOutlets ? (
        <Text style={styles.infoSub}>
          {POWER_OUTLET_LABEL[powerOutlets as PowerOutletLevel] ?? ""}
        </Text>
      ) : null}
    </View>
  </View>
);

/** Top 3 điểm mạnh chủ quán tự chọn; ẩn khi chưa chọn. */
export const ShopStrengths: React.FC<{ codes?: string[] | null }> = ({ codes }) => {
  const options = strengthOptions(codes);
  if (options.length === 0) return null;
  return (
    <SectionCard
      title="Điểm mạnh của quán"
      icon={<Ionicons name="ribbon-outline" size={16} color={COLORS.primary} />}
    >
      <View style={styles.strengthRow}>
        {options.map((o) => (
          <View key={o.code} style={styles.strengthCard}>
            <MaterialCommunityIcons name={o.icon} size={22} color={COLORS.accent} />
            <Text style={styles.strengthLabel} numberOfLines={2}>
              {o.label}
            </Text>
          </View>
        ))}
      </View>
    </SectionCard>
  );
};

type AmenityShop = Pick<
  ShopDetailData,
  | "noiseLevel"
  | "wifiQuality"
  | "hasAc"
  | "hasCarParking"
  | "isPetFriendly"
  | "parkingInfo"
  | "hasPastryOrFood"
  | "allowOutdoorSmoking"
  | "isOpen247"
>;

/** Tiện nghi: độ ồn, Wi-Fi, điều hoà, đỗ xe, thú cưng, đồ ăn, hút thuốc, 24/7. */
export const ShopAmenities: React.FC<{ shop: AmenityShop }> = ({ shop }) => {
  const rows: Array<{ icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; text: string }> = [];
  const noise = NOISE_LEVEL_LABEL[shop.noiseLevel as NoiseLevel];
  if (noise) rows.push({ icon: "volume-medium", text: `Độ ồn: ${noise}` });
  const wifi = WIFI_QUALITY_LABEL[shop.wifiQuality as WifiQualityLevel];
  if (wifi) rows.push({ icon: "wifi", text: shop.wifiQuality === "NONE" ? wifi : `Wi-Fi: ${wifi}` });
  if (shop.hasAc) rows.push({ icon: "air-conditioner", text: "Có điều hoà" });
  if (shop.isOpen247) rows.push({ icon: "clock-outline", text: "Mở cửa 24/7" });
  if (shop.hasPastryOrFood) rows.push({ icon: "silverware-fork-knife", text: "Có bánh, đồ ăn" });
  rows.push(
    shop.hasCarParking
      ? { icon: "car", text: "Có chỗ đỗ ô tô" }
      : { icon: "car", text: "Chỉ gửi xe máy" }
  );
  if (shop.isPetFriendly) rows.push({ icon: "paw", text: "Đón thú cưng" });
  if (shop.allowOutdoorSmoking) rows.push({ icon: "smoking", text: "Có khu hút thuốc ngoài trời" });

  return (
    <SectionCard
      title="Tiện nghi"
      icon={<MaterialCommunityIcons name="table-chair" size={16} color={COLORS.primary} />}
    >
      <View style={styles.amenityWrap}>
        {rows.map((row) => (
          <View key={row.text} style={styles.amenityChip}>
            <MaterialCommunityIcons name={row.icon} size={14} color={COLORS.accent} />
            <Text style={styles.amenityText}>{row.text}</Text>
          </View>
        ))}
      </View>
      {shop.parkingInfo ? <Text style={styles.amenityNote}>Gửi xe: {shop.parkingInfo}</Text> : null}
    </SectionCard>
  );
};

/** Cà phê: cách pha, rang tại quán, nguồn hạt; ẩn khi chủ quán chưa điền gì. */
export const ShopCoffeeProfile: React.FC<{
  brewMethods?: string[] | null;
  roastsInHouse?: boolean;
  beanOriginNote?: string | null;
}> = ({ brewMethods, roastsInHouse, beanOriginNote }) => {
  const methods = brewMethodOptions(brewMethods);
  if (methods.length === 0 && !roastsInHouse && !beanOriginNote) return null;
  return (
    <SectionCard
      title="Cà phê"
      icon={<MaterialCommunityIcons name="coffee-outline" size={16} color={COLORS.primary} />}
    >
      {methods.length > 0 ? (
        <View style={styles.amenityWrap}>
          {methods.map((m) => (
            <View key={m.code} style={styles.amenityChip}>
              <MaterialCommunityIcons name={m.icon} size={14} color={COLORS.accent} />
              <Text style={styles.amenityText}>{m.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {roastsInHouse ? (
        <View style={styles.coffeeLine}>
          <MaterialCommunityIcons name="fire" size={15} color={COLORS.accent} />
          <Text style={styles.coffeeText}>Quán tự rang hạt</Text>
        </View>
      ) : null}
      {beanOriginNote ? (
        <View style={styles.coffeeLine}>
          <MaterialCommunityIcons name="earth" size={15} color={COLORS.accent} />
          <Text style={styles.coffeeText}>Nguồn hạt: {beanOriginNote}</Text>
        </View>
      ) : null}
    </SectionCard>
  );
};

/** Món "khuyên thử" hiện trước dạng chip nổi bật; phần còn lại của thực đơn liệt kê bên dưới. */
export const ShopMenuChips: React.FC<{ items: ShopMenuItem[] }> = ({ items }) => {
  const mustTry = items.filter((item) => item.isMustTry);
  const others = items.filter((item) => !item.isMustTry);
  return (
    <SectionCard
      title={`Thực đơn (${items.length})`}
      icon={<MaterialCommunityIcons name="coffee-to-go-outline" size={16} color={COLORS.primary} />}
    >
      {mustTry.length > 0 ? (
        <View style={styles.drinkWrap}>
          {mustTry.map((item) => (
            <View key={item.id} style={styles.drinkChip}>
              <Ionicons name="sparkles-outline" size={12} color={COLORS.accent} />
              <Text style={styles.drinkChipText}>
                {item.name}
                {item.price ? ` (${Math.round(item.price / 1000)}k)` : ""}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {others.map((item) => (
        <View key={item.id} style={styles.menuRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuName}>{item.name}</Text>
            {item.description ? (
              <Text style={styles.menuDesc} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
          </View>
          {item.price ? (
            <Text style={styles.menuPrice}>{Math.round(item.price / 1000)}k</Text>
          ) : null}
        </View>
      ))}
    </SectionCard>
  );
};

/** Banner "Tạm nghỉ" do chủ quán bật; chỉ render khi mốc mở lại còn ở tương lai. */
export const ShopClosureBanner: React.FC<{ until: string; note?: string | null }> = ({
  until,
  note,
}) => (
  <View style={styles.closureCard}>
    <Ionicons name="pause-circle" size={20} color={COLORS.danger} />
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={styles.closureTitle}>Quán đang tạm nghỉ đến {formatHourAndDay(until)}</Text>
      {note ? <Text style={styles.closureNote}>{note}</Text> : null}
    </View>
  </View>
);

export interface ShopReviewListProps {
  reviews: ExperienceReviewItem[];
  totalCount: number;
  loading?: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  /** Nút hành động cho từng bài (Sửa/Xoá với bài của mình, Báo cáo với bài người khác). */
  renderActions?: (review: ExperienceReviewItem) => ReactNode;
}

export const ShopReviewList: React.FC<ShopReviewListProps> = ({
  reviews,
  totalCount,
  loading = false,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  renderActions,
}) => (
  <SectionCard
    title={`Đánh giá từ cộng đồng (${totalCount})`}
    icon={<Ionicons name="chatbubbles-outline" size={16} color={COLORS.primary} />}
  >
    {loading ? (
      <ActivityIndicator color={COLORS.primary} />
    ) : reviews.length > 0 ? (
      reviews.map((rev) => (
        <ReviewCard key={rev.id} review={rev} actions={renderActions?.(rev)} />
      ))
    ) : (
      <Text style={styles.emptyText}>
        Chưa có đánh giá cộng đồng. Hãy là người đầu tiên chấm điểm GPS tại quán!
      </Text>
    )}
    {hasMore && onLoadMore ? (
      <TouchableOpacity
        style={styles.loadMoreBtn}
        onPress={onLoadMore}
        disabled={loadingMore}
      >
        {loadingMore ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : (
          <Text style={styles.loadMoreText}>Xem thêm đánh giá</Text>
        )}
      </TouchableOpacity>
    ) : null}
  </SectionCard>
);

const styles = StyleSheet.create({
  galleryRow: { gap: 10, paddingVertical: 2 },
  galleryThumb: {
    width: 210,
    height: 140,
    borderRadius: 14,
    backgroundColor: COLORS.subtle,
  },
  announcementCard: {
    backgroundColor: COLORS.warningSoft,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    padding: 12,
    borderRadius: 14,
    gap: 4,
  },
  announcementHeaderRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  announcementTitle: { fontSize: 11, fontWeight: "700", color: COLORS.warning },
  announcementBody: { fontSize: 13, color: COLORS.textMain, lineHeight: 18 },
  infoGrid: { flexDirection: "row", gap: 10 },
  infoBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  infoLabelRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  infoLabel: { fontSize: 12, color: COLORS.textMuted },
  infoSub: { fontSize: 12, color: COLORS.textMuted },
  infoValueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  infoValue: { flexShrink: 1, fontSize: 13, fontWeight: "700", color: COLORS.textMain },
  strengthRow: { flexDirection: "row", gap: 8 },
  strengthCard: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.subtle,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  strengthLabel: { fontSize: 12, fontWeight: "700", color: COLORS.textMain, textAlign: "center" },
  amenityWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amenityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  amenityText: { fontSize: 12, color: COLORS.textMain },
  amenityNote: { fontSize: 12, color: COLORS.textMuted },
  coffeeLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  coffeeText: { flexShrink: 1, fontSize: 13, color: COLORS.textMain },
  drinkWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  drinkChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  drinkChipText: { fontSize: 12, fontWeight: "700", color: COLORS.textMain },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  menuName: { fontSize: 13, fontWeight: "700", color: COLORS.textMain },
  menuDesc: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
  menuPrice: { fontSize: 12.5, fontWeight: "700", color: COLORS.primary },
  closureCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 14,
    padding: 12,
  },
  closureTitle: { fontSize: 13, fontWeight: "700", color: COLORS.danger },
  closureNote: { fontSize: 12, color: COLORS.textMain },
  emptyText: { color: COLORS.textMuted, fontSize: 12 },
  loadMoreBtn: {
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadMoreText: { fontSize: 12.5, fontWeight: "700", color: COLORS.primary },
});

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
import { ExperienceReviewItem, ShopMenuItem } from "../../types/api.types";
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

// Nhãn tiếng Việt cho các enum SeatingComfort / PowerOutletLevel của backend.
const SEATING_LABEL: Record<string, string> = {
  HIGH_TABLE_WORK: "Bàn cao làm việc",
  ERGONOMIC_SOFA_AND_DESK: "Sofa và bàn làm việc",
  ERGONOMIC_MIXED: "Ghế đa dạng",
  HIGH_TABLE_AND_ATTIC: "Bàn cao, gác xép",
  BALCONY_AND_INDOOR: "Ban công và trong nhà",
  BAR_AND_GARDEN: "Quầy bar, sân vườn",
  BAR_AND_COMPACT: "Quầy bar, chỗ nhỏ",
  COMPACT_COZY: "Nhỏ, ấm cúng",
  LOW_CHILL_CHAIR: "Ghế thấp thư giãn",
};
const OUTLET_LABEL: Record<string, string> = {
  MANY: "nhiều ổ cắm",
  MEDIUM: "ổ cắm vừa đủ",
  FEW: "ít ổ cắm",
  NONE: "không có ổ cắm",
};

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
        {SEATING_LABEL[seatingComfort ?? ""] ?? "Đang cập nhật"}
      </Text>
      {powerOutlets ? (
        <Text style={styles.infoSub}>{OUTLET_LABEL[powerOutlets] ?? ""}</Text>
      ) : null}
    </View>
  </View>
);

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

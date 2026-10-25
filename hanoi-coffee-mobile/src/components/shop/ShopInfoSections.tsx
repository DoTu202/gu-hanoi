import React from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";
import { ExperienceReviewItem, ShopMenuItem } from "../../types/api.types";
import { SectionCard } from "../ui/SectionCard";

/** Các section nhỏ, thuần hiển thị của màn Chi tiết quán. */

export const ShopGallery: React.FC<{ shopId: string; images: string[] }> = ({
  shopId,
  images,
}) => (
  <SectionCard
    title={`HÌNH ẢNH KHÔNG GIAN & ĐỒ UỐNG (${images.length})`}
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
      <Ionicons name="megaphone-outline" size={15} color="#B45309" />
      <Text style={styles.announcementTitle}>THÔNG BÁO ƯU ĐÃI TỪ CHỦ QUÁN</Text>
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
    <TouchableOpacity style={styles.infoBox} onPress={onCopyWifi}>
      <View style={styles.infoLabelRow}>
        <Ionicons name="wifi" size={14} color={COLORS.primary} />
        <Text style={styles.infoLabel}>Pass Wifi (Chạm để chép)</Text>
      </View>
      <View style={styles.infoValueRow}>
        <Text style={styles.infoValue} numberOfLines={1}>
          {wifiPassword || "Free Wifi"}
        </Text>
        <Ionicons name="copy-outline" size={14} color={COLORS.textMuted} />
      </View>
    </TouchableOpacity>

    <View style={styles.infoBox}>
      <View style={styles.infoLabelRow}>
        <MaterialCommunityIcons name="table-chair" size={14} color={COLORS.primary} />
        <Text style={styles.infoLabel}>Chỗ ngồi & Ổ cắm</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={1}>
        {seatingComfort} • {powerOutlets}
      </Text>
    </View>
  </View>
);

export const ShopMenuChips: React.FC<{ items: ShopMenuItem[] }> = ({ items }) => (
  <SectionCard
    title="MÓN KHUYÊN THỬ (SIGNATURE MENU)"
    icon={<MaterialCommunityIcons name="coffee-to-go-outline" size={16} color={COLORS.primary} />}
  >
    <View style={styles.drinkWrap}>
      {items.map((item) => (
        <View key={item.id} style={styles.drinkChip}>
          <Ionicons name="sparkles-outline" size={12} color={COLORS.accent} />
          <Text style={styles.drinkChipText}>
            {item.name} ({Math.round(item.price / 1000)}k)
          </Text>
        </View>
      ))}
    </View>
  </SectionCard>
);

export const ShopReviewList: React.FC<{ reviews: ExperienceReviewItem[] }> = ({ reviews }) => (
  <SectionCard
    title={`ĐÁNH GIÁ THỰC TẾ TỪ CỘNG ĐỒNG (${reviews.length})`}
    icon={<Ionicons name="chatbubbles-outline" size={16} color={COLORS.primary} />}
  >
    {reviews.length > 0 ? (
      reviews.map((rev) => (
        <View key={rev.id} style={styles.reviewItem}>
          <View style={styles.reviewHeaderRow}>
            <Text style={styles.reviewerName}>{rev.user?.fullName || "Coffee Lover"}</Text>
            {rev.isVerifiedVisit ? (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
                <Text style={styles.verifiedBadgeText}>Đã xác thực GPS (&lt;=150m)</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.reviewScores}>
            Đồ uống: {rev.drinkRating} • Phục vụ: {rev.serviceRating} • Không gian:{" "}
            {rev.spaceRating}
          </Text>
          <Text style={styles.reviewContent}>{rev.reviewMarkdown}</Text>
        </View>
      ))
    ) : (
      <Text style={styles.emptyText}>
        Chưa có đánh giá cộng đồng. Hãy là người đầu tiên chấm điểm GPS tại quán!
      </Text>
    )}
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
    backgroundColor: "#FFFBEB",
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    padding: 12,
    borderRadius: 14,
    gap: 4,
  },
  announcementHeaderRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  announcementTitle: { fontSize: 11, fontWeight: "800", color: "#B45309" },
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
  infoLabel: { fontSize: 11, color: COLORS.textMuted },
  infoValueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  infoValue: { flexShrink: 1, fontSize: 13, fontWeight: "800", color: COLORS.textMain },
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
  reviewItem: {
    backgroundColor: COLORS.subtle,
    padding: 12,
    borderRadius: 12,
    gap: 4,
  },
  reviewHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  reviewerName: { flexShrink: 1, fontWeight: "700", fontSize: 12, color: COLORS.textMain },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  verifiedBadgeText: { fontSize: 10, fontWeight: "700", color: COLORS.success },
  reviewScores: { fontSize: 11, fontWeight: "600", color: COLORS.primary },
  reviewContent: { fontSize: 12.5, color: COLORS.textMain, marginTop: 2 },
  emptyText: { color: COLORS.textMuted, fontSize: 12 },
});

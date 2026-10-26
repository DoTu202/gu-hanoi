import React, { ComponentProps, ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";
import { ExperienceReviewItem } from "../../types/api.types";
import { formatShortDate } from "../../utils/formatters";
import { ReviewPhotoStrip } from "./ReviewPhotoPicker";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

export interface ReviewCardProps {
  review: ExperienceReviewItem;
  /** Dòng tiêu đề thay cho tên người viết (vd. tên quán ở màn "Đánh giá của tôi"). */
  title?: string;
  onPressTitle?: () => void;
  /** Hàng nút hành động (Sửa / Xoá / Báo cáo…). */
  actions?: ReactNode;
  /** Nội dung phụ dưới bài (vd. danh sách báo cáo ở màn Admin). */
  footer?: ReactNode;
}

/** Thẻ một bài đánh giá cộng đồng: người viết, huy hiệu GPS, điểm 3 trụ cột, nội dung. */
export const ReviewCard: React.FC<ReviewCardProps> = React.memo(
  ({ review, title, onPressTitle, actions, footer }) => {
    const heading = title ?? review.user?.fullName ?? "Coffee Lover";
    return (
      <View style={styles.card}>
        <View style={styles.headerRow}>
          {onPressTitle ? (
            <TouchableOpacity onPress={onPressTitle} style={styles.titleTouch}>
              <Text style={[styles.title, styles.titleLink]} numberOfLines={1}>
                {heading}
              </Text>
              <Ionicons name="chevron-forward" size={13} color={COLORS.accent} />
            </TouchableOpacity>
          ) : (
            <Text style={styles.title} numberOfLines={1}>
              {heading}
            </Text>
          )}
          {review.isVerifiedVisit ? (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
              <Text style={styles.verifiedText}>Đã ghé quán</Text>
            </View>
          ) : null}
        </View>

        {review.status === "HIDDEN" ? (
          <View style={styles.hiddenBanner}>
            <Ionicons name="eye-off-outline" size={13} color={COLORS.danger} />
            <Text style={styles.hiddenText}>
              Đang bị ẩn do nhiều lượt báo cáo vi phạm
            </Text>
          </View>
        ) : null}

        <Text style={styles.scores}>
          Đồ uống: {review.drinkRating} • Phục vụ: {review.serviceRating} • Không gian:{" "}
          {review.spaceRating}
        </Text>
        <Text style={styles.content}>{review.reviewMarkdown}</Text>
        <ReviewPhotoStrip photos={review.photos} />
        <Text style={styles.meta}>
          {formatShortDate(review.createdAt)}
          {review.updatedAt ? " • đã chỉnh sửa" : ""}
        </Text>

        {review.ownerReply ? (
          <View style={styles.replyBox}>
            <View style={styles.replyHeader}>
              <Ionicons name="storefront-outline" size={12} color={COLORS.primary} />
              <Text style={styles.replyLabel}>Phản hồi từ chủ quán</Text>
              {review.ownerReplyAt ? (
                <Text style={styles.replyDate}>{formatShortDate(review.ownerReplyAt)}</Text>
              ) : null}
            </View>
            <Text style={styles.replyText}>{review.ownerReply}</Text>
          </View>
        ) : null}

        {actions ? <View style={styles.actionsRow}>{actions}</View> : null}
        {footer}
      </View>
    );
  }
);

export interface ReviewActionButtonProps {
  label: string;
  icon: IoniconsName;
  onPress: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}

/** Nút nhỏ dạng chip trong hàng hành động của `ReviewCard`. */
export const ReviewActionButton: React.FC<ReviewActionButtonProps> = ({
  label,
  icon,
  onPress,
  tone = "default",
  disabled = false,
}) => {
  const color = tone === "danger" ? COLORS.danger : COLORS.primary;
  return (
    <TouchableOpacity
      style={[styles.actionBtn, disabled && { opacity: 0.5 }]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={13} color={color} />
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.subtle,
    padding: 12,
    borderRadius: 12,
    gap: 4,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  titleTouch: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 2 },
  title: { flexShrink: 1, fontWeight: "700", fontSize: 12, color: COLORS.textMain },
  titleLink: { color: COLORS.accent },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  verifiedText: { fontSize: 10, fontWeight: "700", color: COLORS.success },
  hiddenBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  hiddenText: { fontSize: 11, fontWeight: "700", color: COLORS.danger },
  scores: { fontSize: 11, fontWeight: "600", color: COLORS.primary },
  content: { fontSize: 12.5, color: COLORS.textMain, marginTop: 2 },
  meta: { fontSize: 10.5, color: COLORS.textMuted },
  replyBox: {
    marginTop: 6,
    backgroundColor: COLORS.card,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  replyHeader: { flexDirection: "row", alignItems: "center", gap: 5 },
  replyLabel: { flex: 1, fontSize: 11, fontWeight: "700", color: COLORS.primary },
  replyDate: { fontSize: 10.5, color: COLORS.textMuted },
  replyText: { fontSize: 12.5, color: COLORS.textMain, lineHeight: 17 },
  actionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  actionText: { fontSize: 11, fontWeight: "700" },
});

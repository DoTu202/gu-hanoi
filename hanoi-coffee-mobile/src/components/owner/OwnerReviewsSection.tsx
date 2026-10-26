import React, { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import { useOwnerReviews } from "../../hooks/useOwnerTools";
import { COLORS } from "../../theme/theme";
import { ExperienceReviewItem } from "../../types/api.types";
import { ReviewActionButton, ReviewCard } from "../reviews/ReviewCard";
import { BottomSheetModal, FormField, PrimaryButton } from "../ui";
import { SectionCard } from "../ui/SectionCard";
import { SegmentedControl, SegmentOption } from "../ui/SegmentedControl";

type Filter = "UNREPLIED" | "ALL";
const REPLY_MAX = 1500;

export interface OwnerReviewsSectionProps {
  shopId: string;
  /** Số bài hiện khi thu gọn; bấm "Xem tất cả" để mở đủ danh sách. Bỏ trống = luôn mở. */
  previewCount?: number;
}

/**
 * Domain Component: Đánh giá của khách về quán, lọc "Chưa phản hồi" / "Tất cả".
 * Chủ quán gửi một phản hồi công khai cho mỗi bài (sửa / xoá được); phản hồi hiện ngay dưới bài.
 */
export const OwnerReviewsSection: React.FC<OwnerReviewsSectionProps> = ({
  shopId,
  previewCount,
}) => {
  const [filter, setFilter] = useState<Filter>("UNREPLIED");
  const [expanded, setExpanded] = useState<boolean>(false);
  const owner = useOwnerReviews(shopId, filter === "UNREPLIED");
  const collapsed = previewCount !== undefined && !expanded;
  const visibleReviews = collapsed ? owner.reviews.slice(0, previewCount) : owner.reviews;
  const canToggle =
    previewCount !== undefined && (owner.reviews.length > previewCount || owner.hasMore || expanded);
  const [replyingTo, setReplyingTo] = useState<ExperienceReviewItem | null>(null);
  const [draft, setDraft] = useState<string>("");

  const filterOptions: SegmentOption<Filter>[] = [
    {
      value: "UNREPLIED",
      label: "Chưa phản hồi",
      icon: "chatbubble-ellipses-outline",
      badgeCount: owner.unrepliedCount,
    },
    { value: "ALL", label: "Tất cả", icon: "list-outline" },
  ];

  const openReply = (review: ExperienceReviewItem) => {
    setDraft(review.ownerReply ?? "");
    setReplyingTo(review);
  };

  const handleSend = async () => {
    if (!replyingTo || !draft.trim()) return;
    try {
      await owner.reply({ reviewId: replyingTo.id, content: draft });
      setReplyingTo(null);
    } catch (error) {
      Alert.alert("Không gửi được phản hồi", getApiErrorMessage(error, "Vui lòng thử lại."));
    }
  };

  const confirmRemove = (review: ExperienceReviewItem) => {
    Alert.alert("Xoá phản hồi?", "Phản hồi sẽ không còn hiện dưới đánh giá này.", [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await owner.removeReply(review.id);
          } catch (error) {
            Alert.alert("Không xoá được", getApiErrorMessage(error, "Vui lòng thử lại."));
          }
        },
      },
    ]);
  };

  return (
    <SectionCard
      title="Đánh giá của khách"
      actionLabel={canToggle ? (expanded ? "Thu gọn" : "Xem tất cả") : undefined}
      onAction={() => setExpanded((v) => !v)}
      icon={<Ionicons name="chatbubbles-outline" size={16} color={COLORS.primary} />}
    >
      <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} />

      {owner.loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 16 }} />
      ) : owner.error ? (
        <Text style={styles.muted}>Không tải được đánh giá. Kéo xuống để thử lại.</Text>
      ) : owner.reviews.length === 0 ? (
        <Text style={styles.muted}>
          {filter === "UNREPLIED"
            ? "Bạn đã phản hồi hết các đánh giá. Tuyệt vời!"
            : "Quán chưa có đánh giá nào từ cộng đồng."}
        </Text>
      ) : (
        visibleReviews.map((review) => (
          <ReviewCard
            key={review.id}
            review={review}
            actions={
              review.ownerReply ? (
                <>
                  <ReviewActionButton
                    label="Sửa phản hồi"
                    icon="create-outline"
                    onPress={() => openReply(review)}
                  />
                  <ReviewActionButton
                    label="Xoá phản hồi"
                    icon="trash-outline"
                    tone="danger"
                    disabled={owner.removingReply}
                    onPress={() => confirmRemove(review)}
                  />
                </>
              ) : (
                <ReviewActionButton
                  label="Phản hồi"
                  icon="return-down-forward-outline"
                  onPress={() => openReply(review)}
                />
              )
            }
          />
        ))
      )}

      {owner.hasMore && !collapsed ? (
        <TouchableOpacity
          style={styles.loadMoreBtn}
          onPress={() => owner.loadMore()}
          disabled={owner.loadingMore}
        >
          {owner.loadingMore ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : (
            <Text style={styles.loadMoreText}>Xem thêm đánh giá</Text>
          )}
        </TouchableOpacity>
      ) : null}

      <BottomSheetModal
        visible={replyingTo !== null}
        kicker="Phản hồi công khai"
        title={replyingTo?.user?.fullName || "Khách hàng"}
        onClose={() => setReplyingTo(null)}
      >
        {replyingTo ? (
          <Text style={styles.quote} numberOfLines={4}>
            “{replyingTo.reviewMarkdown}”
          </Text>
        ) : null}
        <FormField
          label="Phản hồi của quán"
          value={draft}
          onChangeText={setDraft}
          placeholder="Cảm ơn bạn đã ghé quán! ..."
          multiline
          maxLength={REPLY_MAX}
          hint={`${draft.length}/${REPLY_MAX} • Mọi người xem trang quán đều thấy phản hồi này.`}
        />
        <PrimaryButton
          label={replyingTo?.ownerReply ? "Cập nhật phản hồi" : "Gửi phản hồi"}
          icon="paper-plane"
          loading={owner.replying}
          disabled={!draft.trim()}
          onPress={handleSend}
        />
      </BottomSheetModal>
    </SectionCard>
  );
};

const styles = StyleSheet.create({
  muted: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  quote: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    fontStyle: "italic",
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 10,
  },
  loadMoreBtn: {
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadMoreText: { fontSize: 12.5, fontWeight: "700", color: COLORS.primary },
});

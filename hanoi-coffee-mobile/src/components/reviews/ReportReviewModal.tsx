import React, { useEffect, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { ChipOption, ChipSelector } from "../ui/ChipSelector";
import { FormField } from "../ui/FormField";
import { PrimaryButton } from "../ui/PrimaryButton";

type QuickReason = "SPAM" | "OFFENSIVE" | "FAKE" | "WRONG_SHOP";

const QUICK_REASONS: Array<ChipOption<QuickReason> & { text: string }> = [
  { value: "SPAM", label: "Spam / quảng cáo", text: "Nội dung spam hoặc quảng cáo" },
  { value: "OFFENSIVE", label: "Ngôn từ xúc phạm", text: "Ngôn từ xúc phạm, thiếu văn minh" },
  { value: "FAKE", label: "Không có thật", text: "Đánh giá không đúng trải nghiệm thực tế" },
  { value: "WRONG_SHOP", label: "Nhầm quán", text: "Đánh giá cho nhầm quán" },
];

export interface ReportReviewModalProps {
  /** Id bài bị báo cáo; `null` thì đóng modal. */
  reviewId: string | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (reviewId: string, reason: string) => Promise<void>;
}

/** Báo cáo một bài đánh giá vi phạm; đủ 3 báo cáo thì bài tự động bị ẩn. */
export const ReportReviewModal: React.FC<ReportReviewModalProps> = ({
  reviewId,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [quick, setQuick] = useState<QuickReason | null>(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (reviewId) {
      setQuick(null);
      setReason("");
    }
  }, [reviewId]);

  const handleQuick = (value: QuickReason) => {
    setQuick(value);
    setReason(QUICK_REASONS.find((r) => r.value === value)?.text ?? "");
  };

  const handleSubmit = async () => {
    if (!reviewId) return;
    if (!reason.trim()) {
      Alert.alert("Thiếu lý do", "Vui lòng chọn hoặc nhập lý do báo cáo.");
      return;
    }
    try {
      await onSubmit(reviewId, reason.trim());
    } catch {
      // Màn hình cha đã báo lỗi.
    }
  };

  return (
    <BottomSheetModal
      visible={Boolean(reviewId)}
      onClose={onClose}
      kicker="Báo cáo vi phạm"
      kickerColor={COLORS.danger}
      title="Báo cáo đánh giá"
    >
      <Text style={styles.sub}>
        Admin sẽ xem xét báo cáo của bạn. Bài nhận đủ 3 báo cáo sẽ tạm ẩn để kiểm tra.
      </Text>
      <ChipSelector options={QUICK_REASONS} value={quick} onChange={handleQuick} />
      <FormField
        label="Lý do chi tiết"
        multiline
        maxLength={500}
        placeholder="Mô tả ngắn vì sao bài đánh giá này vi phạm..."
        value={reason}
        onChangeText={setReason}
      />
      <PrimaryButton
        label="Gửi báo cáo"
        icon="flag-outline"
        loading={submitting}
        onPress={handleSubmit}
      />
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  sub: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17, marginBottom: 8 },
});

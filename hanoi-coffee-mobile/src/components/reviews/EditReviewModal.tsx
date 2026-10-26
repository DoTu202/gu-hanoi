import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import { ExperienceReviewItem, UpdateReviewPayload } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { FormField } from "../ui/FormField";
import { PrimaryButton } from "../ui/PrimaryButton";
import { ReviewPhotoPicker } from "./ReviewPhotoPicker";

export interface EditReviewModalProps {
  /** Bài đang sửa; `null` thì đóng modal. */
  review: ExperienceReviewItem | null;
  submitting: boolean;
  onClose: () => void;
  /** Reject để giữ nguyên form (màn hình cha đã báo lỗi). */
  onSubmit: (reviewId: string, payload: UpdateReviewPayload) => Promise<void>;
}

const parseRating = (raw: string): number | null => {
  const value = Number(raw.replace(",", "."));
  return Number.isFinite(value) && value >= 1 && value <= 10 ? value : null;
};

/** Sửa điểm và nội dung một bài đánh giá; huy hiệu GPS giữ nguyên như lúc đăng. */
export const EditReviewModal: React.FC<EditReviewModalProps> = ({
  review,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [drink, setDrink] = useState("");
  const [service, setService] = useState("");
  const [space, setSpace] = useState("");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (!review) return;
    setDrink(String(review.drinkRating));
    setService(String(review.serviceRating));
    setSpace(String(review.spaceRating));
    setText(review.reviewMarkdown);
    setPhotos(review.photos ?? []);
  }, [review]);

  const handleSubmit = async () => {
    if (!review) return;
    const drinkRating = parseRating(drink);
    const serviceRating = parseRating(service);
    const spaceRating = parseRating(space);
    if (drinkRating === null || serviceRating === null || spaceRating === null) {
      Alert.alert("Điểm chưa hợp lệ", "Mỗi tiêu chí chấm từ 1 đến 10 điểm.");
      return;
    }
    if (!text.trim()) {
      Alert.alert("Thiếu nội dung", "Nội dung đánh giá không được để trống.");
      return;
    }
    try {
      await onSubmit(review.id, {
        drinkRating,
        serviceRating,
        spaceRating,
        reviewMarkdown: text.trim(),
        photos,
      });
    } catch {
      // Màn hình cha đã báo lỗi; giữ nguyên dữ liệu để sửa tiếp.
    }
  };

  return (
    <BottomSheetModal
      visible={Boolean(review)}
      onClose={onClose}
      kicker="Chỉnh sửa"
      title="Sửa đánh giá của bạn"
    >
      <Text style={styles.sub}>
        Điểm trải nghiệm của quán sẽ được tính lại ngay sau khi bạn lưu.
      </Text>
      <View style={styles.ratingRow}>
        <View style={{ flex: 1 }}>
          <FormField
            label="Đồ uống"
            keyboardType="decimal-pad"
            value={drink}
            onChangeText={setDrink}
            style={styles.scoreInput}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Phục vụ"
            keyboardType="decimal-pad"
            value={service}
            onChangeText={setService}
            style={styles.scoreInput}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Không gian"
            keyboardType="decimal-pad"
            value={space}
            onChangeText={setSpace}
            style={styles.scoreInput}
          />
        </View>
      </View>
      <FormField
        label="Cảm nhận của bạn"
        multiline
        maxLength={5000}
        value={text}
        onChangeText={setText}
      />
      <ReviewPhotoPicker photos={photos} onChange={setPhotos} />
      <PrimaryButton
        label="Lưu thay đổi"
        icon="checkmark-circle-outline"
        loading={submitting}
        onPress={handleSubmit}
      />
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  sub: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  ratingRow: { flexDirection: "row", gap: 8 },
  scoreInput: { textAlign: "center", fontWeight: "700" },
});

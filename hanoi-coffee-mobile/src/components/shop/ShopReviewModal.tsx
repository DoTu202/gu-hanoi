import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { ReviewScores } from "../../hooks/useShopDetail";
import { COLORS } from "../../theme/theme";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { FormField } from "../ui/FormField";
import { PrimaryButton } from "../ui/PrimaryButton";
import { ReviewPhotoPicker } from "../reviews/ReviewPhotoPicker";

export interface ShopReviewModalProps {
  visible: boolean;
  submitting: boolean;
  onClose: () => void;
  /** Resolve khi gửi thành công (nội dung review được xóa); reject để giữ nguyên form. */
  onSubmit: (scores: ReviewScores) => Promise<void>;
}

/** Modal chấm điểm 3 trụ cột + viết cảm nhận; backend xác thực GPS ≤150m. */
export const ShopReviewModal: React.FC<ShopReviewModalProps> = ({
  visible,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [drinkRating, setDrinkRating] = useState<string>("9.5");
  const [serviceRating, setServiceRating] = useState<string>("9.5");
  const [spaceRating, setSpaceRating] = useState<string>("9.0");
  const [reviewText, setReviewText] = useState<string>("");
  const [photos, setPhotos] = useState<string[]>([]);

  const handleSubmit = async () => {
    if (!reviewText.trim()) {
      Alert.alert(
        "Thiếu nội dung",
        "Vui lòng chia sẻ cảm nhận về đồ uống và dịch vụ tại quán."
      );
      return;
    }
    try {
      await onSubmit({ drinkRating, serviceRating, spaceRating, reviewText, photos });
      setReviewText("");
      setPhotos([]);
    } catch {
      // Màn hình cha đã báo lỗi; giữ nguyên nội dung để gửi lại.
    }
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      kicker="Đánh giá quán"
      title="Đánh giá trải nghiệm thực tế"
    >
      <Text style={styles.sub}>
        Nếu bạn đang đứng trong bán kính 150m quanh quán, PostGIS sẽ tự động gắn
        huy hiệu Verified Visit!
      </Text>

      <View style={styles.ratingRow}>
        <View style={{ flex: 1 }}>
          <FormField
            label="Đồ uống (1-10)"
            keyboardType="decimal-pad"
            value={drinkRating}
            onChangeText={setDrinkRating}
            style={styles.scoreInput}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Phục vụ (1-10)"
            keyboardType="decimal-pad"
            value={serviceRating}
            onChangeText={setServiceRating}
            style={styles.scoreInput}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Không gian (1-10)"
            keyboardType="decimal-pad"
            value={spaceRating}
            onChangeText={setSpaceRating}
            style={styles.scoreInput}
          />
        </View>
      </View>

      <FormField
        label="Cảm nhận của bạn"
        multiline
        placeholder="Chia sẻ món bạn đã gọi và cảm nhận về barista/không gian..."
        value={reviewText}
        onChangeText={setReviewText}
      />

      <ReviewPhotoPicker photos={photos} onChange={setPhotos} />

      <PrimaryButton
        label="Gửi đánh giá"
        icon="paper-plane"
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

import React from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { useImageUpload } from "../../hooks/useImageUpload";
import { COLORS } from "../../theme/theme";

export const MAX_REVIEW_PHOTOS = 4;

export interface ReviewPhotoPickerProps {
  photos: string[];
  onChange: (photos: string[]) => void;
}

/** Hàng ảnh đính kèm bài đánh giá: xem trước, xoá từng ảnh, thêm tối đa 4 ảnh. */
export const ReviewPhotoPicker: React.FC<ReviewPhotoPickerProps> = ({ photos, onChange }) => {
  const { pickAndUpload, uploading } = useImageUpload("review-photo", { aspect: [4, 3] });

  const handleAdd = async () => {
    const url = await pickAndUpload();
    if (url) onChange([...photos, url]);
  };

  return (
    <View>
      <Text style={styles.label}>
        Ảnh thực tế ({photos.length}/{MAX_REVIEW_PHOTOS})
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {photos.map((url) => (
          <View key={url} style={styles.thumbWrap}>
            <Image source={{ uri: url }} style={styles.thumb} />
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => onChange(photos.filter((p) => p !== url))}
              accessibilityLabel="Xoá ảnh"
            >
              <Ionicons name="close" size={12} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        ))}
        {photos.length < MAX_REVIEW_PHOTOS ? (
          <TouchableOpacity
            style={[styles.thumb, styles.addBtn]}
            onPress={handleAdd}
            disabled={uploading}
            accessibilityLabel="Thêm ảnh"
          >
            {uploading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <Ionicons name="camera-outline" size={22} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
};

/** Ảnh đính kèm hiển thị trong thẻ đánh giá. */
export const ReviewPhotoStrip: React.FC<{ photos?: string[] }> = ({ photos }) =>
  photos && photos.length > 0 ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {photos.map((url) => (
        <Image key={url} source={{ uri: url }} style={styles.stripImage} />
      ))}
    </ScrollView>
  ) : null;

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  row: { gap: 8 },
  thumbWrap: { position: "relative" },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
  },
  addBtn: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
  },
  removeBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  stripImage: {
    width: 96,
    height: 72,
    borderRadius: 10,
    backgroundColor: COLORS.subtle,
  },
});

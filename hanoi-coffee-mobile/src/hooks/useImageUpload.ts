import { useCallback, useState } from "react";
import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { UploadPurpose, uploadsApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/unwrap";

export interface ImageUploadOptions {
  /** Tỉ lệ khung cắt (Android); iOS luôn cắt vuông khi `allowsEditing`. */
  aspect?: [number, number];
  allowsEditing?: boolean;
}

/**
 * Custom Hook: Chọn 1 ảnh từ thư viện rồi tải lên Cloudinary qua chữ ký của backend.
 * `pickAndUpload` trả về URL ảnh, hoặc `null` nếu người dùng huỷ / tải lỗi (đã báo lỗi bằng Alert).
 */
export function useImageUpload(purpose: UploadPurpose, options: ImageUploadOptions = {}) {
  const [uploading, setUploading] = useState(false);
  const { aspect, allowsEditing = true } = options;

  const pickAndUpload = useCallback(async (): Promise<string | null> => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing,
      aspect,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return null;

    const asset = result.assets[0];
    setUploading(true);
    try {
      return await uploadsApi.uploadImage(
        { uri: asset.uri, mimeType: asset.mimeType, fileName: asset.fileName },
        purpose
      );
    } catch (error) {
      // 503 từ backend khi chưa cấu hình Cloudinary; lỗi Cloudinary là Error thường.
      const fallback = error instanceof Error ? error.message : "Không tải được ảnh lên.";
      Alert.alert("Tải ảnh thất bại", getApiErrorMessage(error, fallback));
      return null;
    } finally {
      setUploading(false);
    }
  }, [purpose, aspect, allowsEditing]);

  return { pickAndUpload, uploading };
}

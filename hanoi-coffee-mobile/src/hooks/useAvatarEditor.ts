import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { getApiErrorMessage } from "../api/unwrap";
import { useAuth } from "../context/AuthContext";
import { ImageSource, useImageUpload } from "./useImageUpload";

/**
 * Đổi / xoá ảnh đại diện ngay lập tức (không qua form): `openMenu` hiện lựa chọn
 * thư viện / chụp ảnh / xoá, rồi lưu thẳng vào hồ sơ.
 */
export function useAvatarEditor() {
  const { user, updateProfile } = useAuth();
  const upload = useImageUpload("avatar", { aspect: [1, 1] });
  const [saving, setSaving] = useState(false);

  const save = useCallback(
    async (avatarUrl: string | null) => {
      setSaving(true);
      try {
        await updateProfile({ avatarUrl });
      } catch (error) {
        Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể cập nhật ảnh đại diện."));
      } finally {
        setSaving(false);
      }
    },
    [updateProfile]
  );

  const pick = useCallback(
    async (source: ImageSource) => {
      const url = await upload.pickAndUpload(source);
      if (url) await save(url);
    },
    [upload, save]
  );

  const openMenu = useCallback(() => {
    Alert.alert("Ảnh đại diện", undefined, [
      { text: "Chọn từ thư viện", onPress: () => void pick("library") },
      { text: "Chụp ảnh mới", onPress: () => void pick("camera") },
      ...(user?.avatarUrl
        ? [{ text: "Xoá ảnh hiện tại", style: "destructive" as const, onPress: () => void save(null) }]
        : []),
      { text: "Huỷ", style: "cancel" as const },
    ]);
  }, [pick, save, user?.avatarUrl]);

  return { openMenu, busy: upload.uploading || saving };
}

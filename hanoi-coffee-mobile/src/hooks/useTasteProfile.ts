import { useCallback, useState } from "react";
import { useAuth } from "../context/AuthContext";

function toggleInList(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/**
 * Custom Hook: Form Hồ sơ Gu thưởng thức (quận, phong cách, tiện ích) của khách hàng.
 * Khởi tạo từ `user.tasteProfile` và lưu qua `updateTasteProfile` của AuthContext.
 */
export function useTasteProfile() {
  const { user, updateTasteProfile } = useAuth();
  const initialTaste = user?.tasteProfile;

  const [districts, setDistricts] = useState<string[]>(
    initialTaste?.preferredDistricts || ["Ba Đình", "Hoàn Kiếm", "Tây Hồ"]
  );
  const [styleCodes, setStyleCodes] = useState<string[]>(
    initialTaste?.preferredStyles || ["SPECIALTY", "WORK_STUDY"]
  );
  const [needsWorkTable, setNeedsWorkTable] = useState<boolean>(
    initialTaste?.needsWorkTable ?? true
  );
  const [needsCarParking, setNeedsCarParking] = useState<boolean>(
    initialTaste?.needsCarParking ?? false
  );
  const [needsPetFriendly, setNeedsPetFriendly] = useState<boolean>(
    initialTaste?.needsPetFriendly ?? false
  );
  const [saving, setSaving] = useState<boolean>(false);

  const toggleDistrict = useCallback(
    (district: string) => setDistricts((prev) => toggleInList(prev, district)),
    []
  );
  const toggleStyle = useCallback(
    (code: string) => setStyleCodes((prev) => toggleInList(prev, code)),
    []
  );

  /** Throw nếu lưu thất bại để màn hình tự hiển thị lỗi. */
  const save = useCallback(async () => {
    setSaving(true);
    try {
      await updateTasteProfile({
        preferredDistricts: districts,
        preferredStyles: styleCodes,
        needsWorkTable,
        needsCarParking,
        needsPetFriendly,
      });
    } finally {
      setSaving(false);
    }
  }, [
    updateTasteProfile,
    districts,
    styleCodes,
    needsWorkTable,
    needsCarParking,
    needsPetFriendly,
  ]);

  return {
    districts,
    toggleDistrict,
    styleCodes,
    toggleStyle,
    needsWorkTable,
    setNeedsWorkTable,
    needsCarParking,
    setNeedsCarParking,
    needsPetFriendly,
    setNeedsPetFriendly,
    saving,
    save,
  };
}

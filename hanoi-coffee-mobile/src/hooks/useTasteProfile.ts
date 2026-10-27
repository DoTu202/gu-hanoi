import { useCallback, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  MAX_FAVORITE_DRINKS,
  MAX_FAVORITE_DRINK_LENGTH,
  MAX_PRICE_PRESETS,
  MaxPricePreset,
} from "../constants/shopPresets";

function toggleInList(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/** Đưa mức giá đã lưu về preset gần nhất không thấp hơn nó (giá trên 70k coi như "Không quan trọng"). */
export function toMaxPricePreset(value: number | undefined): MaxPricePreset {
  const presets = MAX_PRICE_PRESETS.map((p) => p.value);
  if (!value) return "500000";
  return presets.find((p) => Number(p) >= value) ?? "500000";
}

export type AddDrinkResult = "added" | "duplicate" | "empty" | "full";

/**
 * Custom Hook: Form Hồ sơ Gu thưởng thức của khách hàng (quận, phong cách, món yêu thích, mức giá, tiện ích).
 * Khởi tạo từ `user.tasteProfile` và lưu qua `updateTasteProfile` của AuthContext.
 * Chưa có hồ sơ thì form điền sẵn gợi ý, nhưng Trang chủ chỉ cá nhân hoá sau khi người dùng bấm Lưu.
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
  const [favoriteDrinks, setFavoriteDrinks] = useState<string[]>(
    initialTaste?.favoriteDrinks ?? []
  );
  const [maxPrice, setMaxPrice] = useState<MaxPricePreset>(
    toMaxPricePreset(initialTaste?.maxPricePreference)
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
  const toggleDrink = useCallback(
    (drink: string) =>
      setFavoriteDrinks((prev) =>
        prev.includes(drink) || prev.length < MAX_FAVORITE_DRINKS
          ? toggleInList(prev, drink)
          : prev
      ),
    []
  );

  /** Thêm món tự gõ; trùng tên (không phân biệt hoa thường) thì bỏ qua. */
  const addDrink = useCallback(
    (raw: string): AddDrinkResult => {
      const drink = raw.trim().replace(/\s+/g, " ").slice(0, MAX_FAVORITE_DRINK_LENGTH);
      if (!drink) return "empty";
      if (favoriteDrinks.some((d) => d.toLowerCase() === drink.toLowerCase())) return "duplicate";
      if (favoriteDrinks.length >= MAX_FAVORITE_DRINKS) return "full";
      setFavoriteDrinks([...favoriteDrinks, drink]);
      return "added";
    },
    [favoriteDrinks]
  );

  /** Throw nếu lưu thất bại để màn hình tự hiển thị lỗi. */
  const save = useCallback(async () => {
    setSaving(true);
    try {
      await updateTasteProfile({
        preferredDistricts: districts,
        preferredStyles: styleCodes,
        favoriteDrinks,
        maxPricePreference: Number(maxPrice),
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
    favoriteDrinks,
    maxPrice,
    needsWorkTable,
    needsCarParking,
    needsPetFriendly,
  ]);

  return {
    /** Người dùng đã từng lưu Gu (Trang chủ đang được cá nhân hoá). */
    hasSavedProfile: Boolean(initialTaste),
    districts,
    toggleDistrict,
    styleCodes,
    toggleStyle,
    favoriteDrinks,
    toggleDrink,
    addDrink,
    maxPrice,
    setMaxPrice,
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

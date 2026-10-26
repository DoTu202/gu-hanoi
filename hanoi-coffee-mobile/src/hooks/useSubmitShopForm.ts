import { useCallback, useState } from "react";
import { DistrictPreset } from "../constants/shopPresets";
import type { PickedLocation } from "../components/map/LocationPickerModal";
import { SubmitNewShopPayload } from "../types/api.types";
import { buildUniqueShopSlug } from "../utils/formatters";
import { DEFAULT_HANOI_CENTER } from "../utils/location";

const DEFAULT_SUMMARY =
  "Không gian Specialty Coffee & Workdate ngập tràn ánh sáng tự nhiên, ổ cắm tại mọi bàn và hạt rang thủ công.";

/** Lệch ngẫu nhiên ~±200m quanh tâm quận để các quán mới không chồng marker lên nhau. */
function jitter(coord: number): string {
  return (coord + (Math.random() - 0.5) * 0.004).toFixed(5);
}

/**
 * Custom Hook: State form Đề xuất quán mới của Chủ quán (3 bước).
 * `buildPayload()` trả về `null` nếu thiếu trường bắt buộc.
 */
export function useSubmitShopForm() {
  const [name, setName] = useState<string>("");
  const [district, setDistrict] = useState<string>("Ba Đình");
  const [addressLine, setAddressLine] = useState<string>("");
  const [lat, setLat] = useState<string>("21.0341");
  const [lng, setLng] = useState<string>("105.8372");
  const [openTime, setOpenTime] = useState<string>("07:30");
  const [closeTime, setCloseTime] = useState<string>("22:30");
  const [priceMin, setPriceMin] = useState<string>("45000");
  const [priceMax, setPriceMax] = useState<string>("75000");
  const [wifiPassword, setWifiPassword] = useState<string>("hellocoffee");
  const [hasCarParking, setHasCarParking] = useState<boolean>(false);
  const [isPetFriendly, setIsPetFriendly] = useState<boolean>(true);
  const [parkingInfo, setParkingInfo] = useState<string>(
    "Đỗ xe máy miễn phí trước cửa quán"
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "SPECIALTY",
    "WORK_STUDY",
  ]);
  const [drink1Name, setDrink1Name] = useState<string>("Cold Brew Kem Muối");
  const [drink2Name, setDrink2Name] = useState<string>("Matcha Latte Uji");
  const [shortSummary, setShortSummary] = useState<string>(DEFAULT_SUMMARY);
  /** URL ảnh bìa đã tải lên Cloudinary (rỗng nếu chưa chọn). */
  const [coverImageUrl, setCoverImageUrl] = useState<string>("");

  const selectDistrictPreset = useCallback((preset: DistrictPreset) => {
    setDistrict(preset.district);
    setLat(jitter(preset.lat));
    setLng(jitter(preset.lng));
  }, []);

  /** Vị trí chọn trên bản đồ; điền quận/địa chỉ gợi ý nếu geocoder nhận ra (không ghi đè địa chỉ đã nhập). */
  const applyPickedLocation = useCallback((picked: PickedLocation) => {
    setLat(picked.lat.toFixed(6));
    setLng(picked.lng.toFixed(6));
    if (picked.district) setDistrict(picked.district);
    if (picked.addressLine) {
      setAddressLine((current) => (current.trim() ? current : picked.addressLine as string));
    }
  }, []);

  const applyHoursPreset = useCallback((open: string, close: string) => {
    setOpenTime(open);
    setCloseTime(close);
  }, []);

  const applyPricePreset = useCallback((min: string, max: string) => {
    setPriceMin(min);
    setPriceMax(max);
  }, []);

  const toggleTag = useCallback((code: string) => {
    setSelectedTags((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  }, []);

  const buildPayload = (): SubmitNewShopPayload | null => {
    if (!name.trim() || !addressLine.trim()) return null;

    const signatureDrinks = [drink1Name, drink2Name]
      .map((d) => d.trim())
      .filter(Boolean);

    return {
      name: name.trim(),
      slug: buildUniqueShopSlug(name, district),
      district,
      addressLine: addressLine.trim(),
      lat: Number(lat) || DEFAULT_HANOI_CENTER.lat,
      lng: Number(lng) || DEFAULT_HANOI_CENTER.lng,
      openTime: openTime.trim() || "07:30",
      closeTime: closeTime.trim() || "22:30",
      priceMin: Number(priceMin) || 40000,
      priceMax: Number(priceMax) || 75000,
      wifiPassword: wifiPassword.trim() || undefined,
      hasCarParking,
      isPetFriendly,
      parkingInfo: parkingInfo.trim() || undefined,
      tagCodes: selectedTags,
      signatureDrinks,
      coverImageUrl: coverImageUrl || undefined,
      shortSummary:
        shortSummary.trim() ||
        `Không gian cà phê tuyển chọn tại Quận ${district}, Hà Nội.`,
    };
  };

  /** Xóa các trường định danh sau khi gửi thành công (giữ lại preset vận hành để gửi quán tiếp theo nhanh hơn). */
  const resetIdentity = useCallback(() => {
    setName("");
    setAddressLine("");
    setCoverImageUrl("");
  }, []);

  return {
    name, setName,
    district,
    addressLine, setAddressLine,
    lat, setLat,
    lng, setLng,
    openTime, setOpenTime,
    closeTime, setCloseTime,
    priceMin, setPriceMin,
    priceMax, setPriceMax,
    wifiPassword, setWifiPassword,
    hasCarParking, setHasCarParking,
    isPetFriendly, setIsPetFriendly,
    parkingInfo, setParkingInfo,
    selectedTags, toggleTag,
    drink1Name, setDrink1Name,
    drink2Name, setDrink2Name,
    shortSummary, setShortSummary,
    coverImageUrl, setCoverImageUrl,
    selectDistrictPreset,
    applyPickedLocation,
    applyHoursPreset,
    applyPricePreset,
    buildPayload,
    resetIdentity,
  };
}

export type SubmitShopFormState = ReturnType<typeof useSubmitShopForm>;

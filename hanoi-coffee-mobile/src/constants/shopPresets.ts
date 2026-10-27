/** Preset nhập nhanh cho form đề xuất / cập nhật quán. */

export interface DistrictPreset {
  district: string;
  lat: number;
  lng: number;
}

export const HANOI_DISTRICT_PRESETS: DistrictPreset[] = [
  { district: "Hoàn Kiếm", lat: 21.0285, lng: 105.8542 },
  { district: "Ba Đình", lat: 21.0341, lng: 105.8372 },
  { district: "Tây Hồ", lat: 21.0682, lng: 105.8239 },
  { district: "Đống Đa", lat: 21.0146, lng: 105.8295 },
  { district: "Hai Bà Trưng", lat: 21.0122, lng: 105.8478 },
  { district: "Cầu Giấy", lat: 21.0362, lng: 105.7906 },
  { district: "Long Biên", lat: 21.0445, lng: 105.8752 },
  { district: "Hà Đông", lat: 20.9714, lng: 105.7788 },
  { district: "Thanh Xuân", lat: 20.9936, lng: 105.8114 },
  { district: "Hoàng Mai", lat: 20.9745, lng: 105.8636 },
  { district: "Bắc Từ Liêm", lat: 21.0717, lng: 105.7639 },
  { district: "Nam Từ Liêm", lat: 21.0122, lng: 105.7656 },
];

export const PRICE_PRESETS = [
  { label: "35k – 65k", min: "35000", max: "65000" },
  { label: "45k – 75k", min: "45000", max: "75000" },
  { label: "55k – 95k", min: "55000", max: "95000" },
];

export const HOURS_PRESETS = [
  { label: "07:00 – 22:00", open: "07:00", close: "22:00" },
  { label: "07:30 – 22:30", open: "07:30", close: "22:30" },
  { label: "08:00 – 23:00", open: "08:00", close: "23:00" },
];

/** Hồ sơ Gu: món gợi ý (khớp với tên món trong thực đơn quán, không phân biệt hoa thường). */
export const FAVORITE_DRINK_PRESETS = [
  "Cold Brew",
  "Trà",
  "Matcha",
  "Latte",
  "Espresso",
  "Pour Over",
  "Americano",
  "Bạc xỉu",
  "Croissant",
];

/** Backend chỉ nhận tối đa 10 món yêu thích, mỗi món ≤ 50 ký tự. */
export const MAX_FAVORITE_DRINKS = 10;
export const MAX_FAVORITE_DRINK_LENGTH = 50;

/** Hồ sơ Gu: mức giá chấp nhận được, so với giá thấp nhất của quán. */
export const MAX_PRICE_PRESETS = [
  { value: "35000", label: "Dưới 35k" },
  { value: "50000", label: "Dưới 50k" },
  { value: "70000", label: "Dưới 70k" },
  { value: "500000", label: "Không quan trọng" },
] as const;
export type MaxPricePreset = (typeof MAX_PRICE_PRESETS)[number]["value"];

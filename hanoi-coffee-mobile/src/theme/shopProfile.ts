import { ComponentProps } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  NoiseLevel,
  PowerOutletLevel,
  ProfileItem,
  SeatingComfort,
  WifiQualityLevel,
} from "../types/api.types";

/**
 * Nhãn tiếng Việt cho hồ sơ quán. Mã phải khớp backend
 * (`hanoi-coffee-backend/src/modules/shops/shop-profile.ts` và các enum Prisma).
 */

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export interface ProfileOption<T extends string = string> {
  code: T;
  label: string;
  icon: IconName;
}

export const MAX_SHOP_STRENGTHS = 3;
export const MAX_STYLE_TAGS = 3;

export const STRENGTH_META: ProfileOption[] = [
  { code: "SPECIALTY_BEANS", label: "Hạt specialty", icon: "seed-outline" },
  { code: "SIGNATURE_DRINKS", label: "Đồ uống signature", icon: "glass-cocktail" },
  { code: "ROASTS_IN_HOUSE", label: "Tự rang tại quán", icon: "fire" },
  { code: "WORK_FRIENDLY", label: "Hợp làm việc", icon: "laptop" },
  { code: "QUIET_SPACE", label: "Không gian yên tĩnh", icon: "volume-off" },
  { code: "FAST_WIFI", label: "Wi-Fi mạnh", icon: "wifi" },
  { code: "MANY_OUTLETS", label: "Nhiều ổ cắm", icon: "power-plug-outline" },
  { code: "COMFY_SEATING", label: "Chỗ ngồi thoải mái", icon: "sofa-outline" },
  { code: "BEAUTIFUL_SPACE", label: "Không gian đẹp", icon: "camera-outline" },
  { code: "PASTRY_FOOD", label: "Bánh & đồ ăn ngon", icon: "food-croissant" },
  { code: "OPEN_LATE", label: "Mở khuya", icon: "weather-night" },
  { code: "FRIENDLY_SERVICE", label: "Phục vụ thân thiện", icon: "emoticon-happy-outline" },
];

export const BREW_METHOD_META: ProfileOption[] = [
  { code: "ESPRESSO", label: "Espresso", icon: "coffee-maker-outline" },
  { code: "POUR_OVER", label: "Pour over", icon: "water-outline" },
  { code: "COLD_BREW", label: "Cold brew", icon: "snowflake" },
  { code: "PHIN", label: "Phin", icon: "coffee-outline" },
  { code: "AEROPRESS", label: "AeroPress", icon: "cup-outline" },
  { code: "SIPHON", label: "Siphon", icon: "flask-outline" },
  { code: "MOKA_POT", label: "Moka pot", icon: "kettle-outline" },
  { code: "FRENCH_PRESS", label: "French press", icon: "coffee" },
];

export const WIFI_QUALITY_LABEL: Record<WifiQualityLevel, string> = {
  GOOD: "Mạnh",
  MEDIUM: "Ổn định",
  POOR: "Yếu",
  NONE: "Không có Wi-Fi",
};

export const POWER_OUTLET_LABEL: Record<PowerOutletLevel, string> = {
  MANY: "Nhiều ổ cắm",
  MEDIUM: "Ổ cắm vừa đủ",
  FEW: "Ít ổ cắm",
  NONE: "Không có ổ cắm",
};

export const NOISE_LEVEL_LABEL: Record<NoiseLevel, string> = {
  QUIET: "Yên tĩnh",
  MODERATE: "Vừa phải",
  LIVELY: "Sôi động",
};

export const SEATING_LABEL: Record<SeatingComfort, string> = {
  HIGH_TABLE_WORK: "Bàn cao làm việc",
  ERGONOMIC_SOFA_AND_DESK: "Sofa và bàn làm việc",
  ERGONOMIC_MIXED: "Ghế đa dạng",
  HIGH_TABLE_AND_ATTIC: "Bàn cao, gác xép",
  BALCONY_AND_INDOOR: "Ban công và trong nhà",
  BAR_AND_GARDEN: "Quầy bar, sân vườn",
  BAR_AND_COMPACT: "Quầy bar, chỗ nhỏ",
  COMPACT_COZY: "Nhỏ, ấm cúng",
  LOW_CHILL_CHAIR: "Ghế thấp thư giãn",
};

/** Gợi ý trên bảng điều khiển chủ quán cho từng mục hồ sơ còn thiếu. */
export const PROFILE_ITEM_LABEL: Record<ProfileItem, string> = {
  COVER_IMAGE: "Ảnh bìa",
  GALLERY: "Ít nhất 3 ảnh quán",
  STYLE_TAGS: "Phong cách quán",
  STRENGTHS: "Đủ 3 điểm mạnh",
  BREW_METHODS: "Cách pha cà phê",
  BEAN_ORIGIN: "Nguồn hạt",
  MENU: "Ít nhất 3 món trong thực đơn",
};

const byCode = (options: ProfileOption[]) => new Map(options.map((o) => [o.code, o]));
const STRENGTH_BY_CODE = byCode(STRENGTH_META);
const BREW_METHOD_BY_CODE = byCode(BREW_METHOD_META);

/** Bỏ qua mã lạ (vd. app cũ gặp mã mới từ server) thay vì hiện mã thô. */
export const strengthOptions = (codes?: string[] | null): ProfileOption[] =>
  (codes ?? []).flatMap((c) => STRENGTH_BY_CODE.get(c) ?? []);

export const brewMethodOptions = (codes?: string[] | null): ProfileOption[] =>
  (codes ?? []).flatMap((c) => BREW_METHOD_BY_CODE.get(c) ?? []);

import type { ComponentProps } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";

export type MciIconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

/**
 * Bảng màu "Latte" (thoáng, sáng, nhấn nâu cà phê và caramel). Tương phản (WCAG) đã kiểm tra:
 * - `primary` (#2A1E17) với chữ trắng 16:1: nút chính, chip đang chọn.
 * - `accent` (#B4532A) trên `background` 4.7:1, trên trắng 5:1: link, icon và chữ nhấn nhỏ.
 * - `textMuted` trên `background` 4.9:1.
 */
export const COLORS = {
  background: "#FBF8F4",
  card: "#FFFFFF",
  surface: "#FFFFFF",
  subtle: "#F5EEE6",
  textMain: "#2A1E17",
  textMuted: "#7A6A5E",
  textSecondary: "#7A6A5E",
  primary: "#2A1E17",
  primaryDark: "#140E0A",
  onPrimary: "#FFFFFF",
  /** Màu thương hiệu caramel: trang trí (logo, vạch chỉ báo), không dùng cho chữ. */
  brand: "#E8B04B",
  brandSoft: "#FBEFD6",
  /** Tim latte trên nền caramel (icon logo). */
  latte: "#F3E3D0",
  /** Chữ và icon nhấn (link, nhãn nhỏ). */
  accent: "#B4532A",
  border: "#EFE6DC",
  success: "#15803D",
  successSoft: "#DCFCE7",
  warning: "#B45309",
  warningSoft: "#FEF3C7",
  danger: "#BE123C",
  dangerSoft: "#FFE4E6",
  info: "#4338CA",
  infoSoft: "#E0E7FF",
  overlay: "rgba(42, 30, 23, 0.55)",
  /** Sao điểm số trên ảnh / marker. */
  star: "#FBBF24",
  /** Rãnh switch khi tắt, ô trống. */
  track: "#E6DACE",
  white: "#FFFFFF",
};

export const SPACING = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32 } as const;

export const RADIUS = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 } as const;

/** Bóng nhẹ, có `elevation` cho Android. */
export const SHADOW = {
  card: {
    shadowColor: "#2A1E17",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  floating: {
    shadowColor: "#2A1E17",
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;

/** Tên font đã nạp ở `App.tsx` (Be Vietnam Pro); `ui/Text` đổi `fontWeight` sang đúng file font. */
export const FONTS = {
  regular: "BeVietnamPro_400Regular",
  medium: "BeVietnamPro_500Medium",
  semibold: "BeVietnamPro_600SemiBold",
  bold: "BeVietnamPro_700Bold",
  extrabold: "BeVietnamPro_800ExtraBold",
} as const;

/** Thang chữ dùng chung; trải vào style: `{ ...TYPE.title }`. */
export const TYPE = {
  display: { fontSize: 26, lineHeight: 32, fontWeight: "800" },
  title: { fontSize: 20, lineHeight: 26, fontWeight: "700" },
  heading: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 20, fontWeight: "400" },
  label: { fontSize: 13, lineHeight: 18, fontWeight: "600" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: "600" },
} as const;

export interface StyleTagMeta {
  code: string;
  nameVi: string;
  label?: string;
  iconName: MciIconName;
  color: string;
}

// Keep style codes in sync with PostgreSQL and use MaterialCommunityIcons names.
export const STYLE_TAGS_META: StyleTagMeta[] = [
  {
    code: "ALL",
    nameVi: "Tất cả",
    iconName: "star-four-points",
    color: "#B4532A",
  },
  {
    code: "SPECIALTY",
    nameVi: "Specialty & rang xay",
    iconName: "coffee",
    color: "#7C4A2D",
  },
  {
    code: "MATCHA_TEA",
    nameVi: "Matcha & trà",
    iconName: "tea",
    color: "#2E6F40",
  },
  {
    code: "BAKERY_BRUNCH",
    nameVi: "Bánh & brunch",
    iconName: "food-croissant",
    color: "#D97706",
  },
  {
    code: "WORK_STUDY",
    nameVi: "Làm việc & học",
    iconName: "laptop",
    color: "#2563EB",
  },
  {
    code: "VILLA_GARDEN",
    nameVi: "Sân vườn",
    iconName: "tree",
    color: "#059669",
  },
  {
    code: "HIDDEN_ALLEY",
    nameVi: "Quán trong ngõ",
    iconName: "compass-outline",
    color: "#7C3AED",
  },
  {
    code: "CAFE_WINE",
    nameVi: "Cà phê & vang",
    iconName: "glass-wine",
    color: "#9D174D",
  },
];

export const HANOI_DISTRICTS = [
  "Hoàn Kiếm",
  "Ba Đình",
  "Tây Hồ",
  "Đống Đa",
  "Hai Bà Trưng",
  "Long Biên",
  "Cầu Giấy",
  "Hà Đông",
  "Hoàng Mai",
  "Bắc Từ Liêm",
];

export function getStyleMeta(code?: string | null): StyleTagMeta & { label: string } {
  const meta =
    (!code ? STYLE_TAGS_META[1] : STYLE_TAGS_META.find((t) => t.code === code)) ||
    STYLE_TAGS_META[1];
  return { ...meta, label: meta.label || meta.nameVi };
}

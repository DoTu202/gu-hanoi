import type { ComponentProps } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";

export type MciIconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export const COLORS = {
  background: "#FAF6F0",
  card: "#FFFFFF",
  surface: "#FFFFFF",
  subtle: "#F2ECE1",
  textMain: "#231810",
  textMuted: "#6E5D4F",
  textSecondary: "#6E5D4F",
  primary: "#4A2C11",
  primaryDark: "#361D09",
  accent: "#C85A32",
  border: "#E6DEC8",
  success: "#059669",
  warning: "#D97706",
  danger: "#DC2626",
  white: "#FFFFFF",
};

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
    nameVi: "Tất cả (75)",
    iconName: "star-four-points",
    color: "#6F4E37",
  },
  {
    code: "SPECIALTY",
    nameVi: "Specialty & Roastery",
    iconName: "coffee",
    color: "#4A2C11",
  },
  {
    code: "MATCHA_TEA",
    nameVi: "Ceremonial Matcha",
    iconName: "tea",
    color: "#2E6F40",
  },
  {
    code: "BAKERY_BRUNCH",
    nameVi: "Bakery & Brunch",
    iconName: "food-croissant",
    color: "#D97706",
  },
  {
    code: "WORK_STUDY",
    nameVi: "Workdate & Deadline",
    iconName: "laptop",
    color: "#2563EB",
  },
  {
    code: "VILLA_GARDEN",
    nameVi: "Biệt Thự & Sân Vườn",
    iconName: "tree",
    color: "#059669",
  },
  {
    code: "HIDDEN_ALLEY",
    nameVi: "Hidden Ngõ Nhỏ",
    iconName: "compass-outline",
    color: "#7C3AED",
  },
  {
    code: "CAFE_WINE",
    nameVi: "Cafe & Wine Bar",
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

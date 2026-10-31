import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Ellipse, G, Path, Rect } from "react-native-svg";
import { COLORS } from "../../theme/theme";

// Phễu pour over: nước rót xuống phễu, phễu ngồi trên cốc, các phần nối liền nhau.
// Toạ độ trong khung 1024; bộ icon trong `assets/` xuất từ cùng hình (`assets/logo.svg`).
const GLYPH_VIEWBOX = "250 130 580 830";
const GLYPH_RATIO = 580 / 830;

interface GlyphColors {
  dripper: string;
  ridge: string;
  cup: string;
  coffee: string;
  accent: string;
  rim: string;
}

const GLYPH_ON_LIGHT: GlyphColors = {
  dripper: COLORS.primary,
  ridge: COLORS.latte,
  cup: COLORS.brand,
  coffee: COLORS.primaryDark,
  accent: COLORS.brand,
  rim: COLORS.brand,
};

/** Trên nền đồng (icon app): phễu kem, cốc espresso. */
const GLYPH_ON_BRAND: GlyphColors = {
  dripper: COLORS.latte,
  ridge: COLORS.brand,
  cup: COLORS.primary,
  coffee: COLORS.primaryDark,
  accent: COLORS.latte,
  rim: COLORS.primary,
};

const PourOverGlyph: React.FC<{ c: GlyphColors }> = ({ c }) => (
  <G>
    <Path d="M512 160 V366" stroke={c.accent} strokeWidth={32} strokeLinecap="round" />
    <Path d="M690 786 H728 A60 60 0 0 1 728 906 H640" fill="none" stroke={c.cup} strokeWidth={38} strokeLinecap="round" />
    <Ellipse cx={512} cy={748} rx={190} ry={34} fill={c.cup} />
    <Ellipse cx={512} cy={750} rx={166} ry={25} fill={c.coffee} />
    <Path d="M290 388 H734 L568 712 Q556 744 512 744 Q468 744 456 712 Z" fill={c.dripper} />
    <Path d="M404 404 L476 676 M512 404 V690 M620 404 L548 676" stroke={c.ridge} strokeWidth={12} strokeLinecap="round" opacity={0.5} />
    <Path d="M322 748 A190 34 0 0 0 702 748 V820 A120 120 0 0 1 582 940 H442 A120 120 0 0 1 322 820 Z" fill={c.cup} />
    <Rect x={262} y={362} width={500} height={46} rx={23} fill={c.rim} />
  </G>
);

interface GuMarkProps {
  /** Chiều rộng ký hiệu (px). */
  width: number;
  /** `onBrand` khi đặt trên nền đồng. */
  tone?: "light" | "onBrand";
}

/** Ký hiệu phễu pour over. */
export const GuMark: React.FC<GuMarkProps> = ({ width, tone = "light" }) => (
  <Svg width={width} height={width / GLYPH_RATIO} viewBox={GLYPH_VIEWBOX}>
    <PourOverGlyph c={tone === "onBrand" ? GLYPH_ON_BRAND : GLYPH_ON_LIGHT} />
  </Svg>
);

export interface GuLogoProps {
  /**
   * `icon`: ô vuông bo góc nền đồng giống icon app.
   * `mark`: chỉ ký hiệu phễu pour over trên nền sáng.
   */
  variant?: "icon" | "mark";
  /** Chiều cao tổng thể (px). */
  size?: number;
}

/** Logo Gu Hà Nội dùng trong app (header, màn chào, đăng nhập). */
export const GuLogo: React.FC<GuLogoProps> = ({ variant = "mark", size = 40 }) => {
  const isIcon = variant === "icon";
  return (
    <View
      style={
        isIcon
          ? [styles.icon, { width: size, height: size, borderRadius: size * 0.26 }]
          : undefined
      }
      accessibilityRole="image"
      accessibilityLabel="Gu Hà Nội"
    >
      {isIcon ? (
        <GuMark width={size * 0.64 * GLYPH_RATIO} tone="onBrand" />
      ) : (
        <GuMark width={size * GLYPH_RATIO} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  icon: {
    backgroundColor: COLORS.brand,
    alignItems: "center",
    justifyContent: "center",
  },
});

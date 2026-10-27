import React, { ComponentProps } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  icon?: IoniconsName;
  activeIcon?: IoniconsName;
}

export interface ChipSelectorProps<T extends string> {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (next: T) => void;
  /** `primary`: chip đặc màu nâu khi chọn (quận); `accent`: viền cam (preset giá/giờ/điểm). */
  tone?: "primary" | "accent";
  /** `scroll`: một hàng cuộn ngang; `wrap`: xuống dòng. */
  layout?: "scroll" | "wrap";
}

/**
 * Controlled chip selector cho các danh sách preset (quận, khoảng giá, giờ mở cửa, điểm…).
 */
export function ChipSelector<T extends string>({
  options,
  value,
  onChange,
  tone = "accent",
  layout = "wrap",
}: ChipSelectorProps<T>) {
  const isPrimary = tone === "primary";

  const chips = options.map((opt) => {
    const active = opt.value === value;
    const icon = active ? opt.activeIcon || opt.icon : opt.icon;
    const iconColor = active
      ? isPrimary
        ? COLORS.white
        : COLORS.primaryDark
      : isPrimary
        ? COLORS.primary
        : COLORS.textMuted;

    return (
      <TouchableOpacity
        key={opt.value}
        style={[
          styles.chip,
          active && (isPrimary ? styles.chipActivePrimary : styles.chipActiveAccent),
        ]}
        onPress={() => onChange(opt.value)}
      >
        {icon ? <Ionicons name={icon} size={13} color={iconColor} /> : null}
        <Text
          style={[
            styles.chipText,
            isPrimary && styles.chipTextPrimary,
            active &&
              (isPrimary ? styles.chipTextActivePrimary : styles.chipTextActiveAccent),
          ]}
        >
          {opt.label}
        </Text>
      </TouchableOpacity>
    );
  });

  if (layout === "scroll") {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {chips}
      </ScrollView>
    );
  }
  return <View style={[styles.row, styles.rowWrap]}>{chips}</View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
  },
  rowWrap: {
    flexWrap: "wrap",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActivePrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipActiveAccent: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.textMain,
  },
  chipTextPrimary: {
    color: COLORS.primary,
  },
  chipTextActivePrimary: {
    color: COLORS.white,
  },
  chipTextActiveAccent: {
    color: COLORS.primaryDark,
    fontWeight: "700",
  },
});

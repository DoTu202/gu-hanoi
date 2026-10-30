import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { COLORS } from "../../theme/theme";

export interface MultiChipOption<T extends string> {
  value: T;
  label: string;
}

export interface MultiChipSelectorProps<T extends string> {
  options: MultiChipOption<T>[];
  /** Thứ tự chọn được giữ nguyên (vd. phong cách đầu tiên là phong cách chính). */
  values: T[];
  onChange: (next: T[]) => void;
  /** Chặn chọn thêm khi đã đủ; `onLimit` báo cho người dùng. */
  max?: number;
  onLimit?: () => void;
  /** Hiện số thứ tự 1, 2, 3 trên chip đã chọn. */
  ordered?: boolean;
}

/** Chọn nhiều chip, có giới hạn số lượng và giữ thứ tự chọn. */
export function MultiChipSelector<T extends string>({
  options,
  values,
  onChange,
  max,
  onLimit,
  ordered = false,
}: MultiChipSelectorProps<T>) {
  const toggle = (value: T) => {
    if (values.includes(value)) {
      onChange(values.filter((v) => v !== value));
    } else if (max !== undefined && values.length >= max) {
      onLimit?.();
    } else {
      onChange([...values, value]);
    }
  };

  return (
    <View style={styles.row}>
      {options.map((opt) => {
        const index = values.indexOf(opt.value);
        const active = index !== -1;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => toggle(opt.value)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: active }}
            accessibilityLabel={opt.label}
          >
            {ordered && active ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{index + 1}</Text>
              </View>
            ) : null}
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.brandSoft, borderColor: COLORS.brand },
  chipText: { fontSize: 12.5, fontWeight: "600", color: COLORS.textMain },
  chipTextActive: { color: COLORS.primaryDark, fontWeight: "700" },
  badge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 11, fontWeight: "800", color: COLORS.white },
});

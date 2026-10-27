import React, { ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";

export interface MultiChoiceOption {
  value: string;
  label: string;
  renderIcon?: (selected: boolean) => ReactNode;
}

export interface MultiChoiceChipsProps {
  options: MultiChoiceOption[];
  selectedValues: string[];
  onToggle: (value: string) => void;
}

/** Nhóm chip chọn nhiều (Hồ sơ Gu: quận, phong cách). */
export const MultiChoiceChips: React.FC<MultiChoiceChipsProps> = ({
  options,
  selectedValues,
  onToggle,
}) => (
  <View style={styles.wrap}>
    {options.map((opt) => {
      const selected = selectedValues.includes(opt.value);
      return (
        <TouchableOpacity
          key={opt.value}
          style={[styles.chip, selected && styles.chipActive]}
          onPress={() => onToggle(opt.value)}
        >
          {opt.renderIcon?.(selected)}
          <Text style={[styles.text, selected && styles.textActive]}>
            {opt.label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  chipActive: { backgroundColor: COLORS.primary },
  text: { fontSize: 12, fontWeight: "600", color: COLORS.textMain },
  textActive: { color: COLORS.white, fontWeight: "700" },
});

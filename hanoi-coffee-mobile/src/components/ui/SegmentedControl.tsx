import React, { ComponentProps } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: IoniconsName;
  activeIcon?: IoniconsName;
  badgeCount?: number;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  variant?: "light" | "dark";
}

/**
 * Generic controlled SegmentedControl component.
 * Demonstrates React controlled component best practices (`value` + `onChange`).
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = "light",
}: SegmentedControlProps<T>) {
  const isDark = variant === "dark";

  return (
    <View
      style={[
        styles.container,
        isDark ? styles.containerDark : styles.containerLight,
      ]}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const iconToRender = active
          ? opt.activeIcon || opt.icon
          : opt.icon;

        return (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.segmentBtn,
              active &&
                (isDark ? styles.segmentBtnActiveDark : styles.segmentBtnActiveLight),
            ]}
            onPress={() => onChange(opt.value)}
            activeOpacity={0.85}
          >
            {iconToRender ? (
              <Ionicons
                name={iconToRender}
                size={15}
                color={
                  active
                    ? COLORS.white
                    : isDark
                    ? "#D6C7B8"
                    : COLORS.primary
                }
              />
            ) : null}
            <Text
              style={[
                styles.segmentText,
                {
                  color: active
                    ? COLORS.white
                    : isDark
                    ? "#D6C7B8"
                    : COLORS.primary,
                },
                active && styles.segmentTextActive,
              ]}
            >
              {opt.label}
              {opt.badgeCount !== undefined ? ` (${opt.badgeCount})` : ""}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
  },
  containerLight: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  containerDark: {
    backgroundColor: "rgba(255,255,255,0.09)",
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  segmentBtnActiveLight: {
    backgroundColor: COLORS.primary,
  },
  segmentBtnActiveDark: {
    backgroundColor: COLORS.accent,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  segmentTextActive: {
    fontWeight: "800",
  },
});

import React, { ComponentProps } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";
import { useResponsive } from "../../hooks/useResponsive";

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
  const { rf } = useResponsive();

  return (
    <View
      style={[
        styles.container,
        isDark ? styles.containerDark : styles.containerLight,
      ]}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const iconToRender = active ? opt.activeIcon || opt.icon : opt.icon;
        const contentColor = active
          ? COLORS.white
          : isDark
            ? "#D6C7B8"
            : COLORS.primary;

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
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            {iconToRender ? (
              <Ionicons name={iconToRender} size={rf(15)} color={contentColor} />
            ) : null}
            <Text
              style={[
                styles.segmentText,
                { color: contentColor, fontSize: rf(12.5) },
                active && styles.segmentTextActive,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {opt.label}
            </Text>
            {opt.badgeCount !== undefined ? (
              <View
                style={[
                  styles.badge,
                  active
                    ? styles.badgeActive
                    : isDark
                      ? styles.badgeDark
                      : styles.badgeLight,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: active ? COLORS.white : contentColor },
                  ]}
                >
                  {opt.badgeCount}
                </Text>
              </View>
            ) : null}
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
    minWidth: 0,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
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
    flexShrink: 1,
    fontWeight: "700",
  },
  segmentTextActive: {
    fontWeight: "800",
  },
  badge: {
    minWidth: 20,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeActive: {
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  badgeDark: {
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  badgeLight: {
    backgroundColor: COLORS.subtle,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: "800",
  },
});

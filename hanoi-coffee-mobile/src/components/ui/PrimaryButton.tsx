import React, { ComponentProps } from "react";
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADIUS, SPACING } from "../../theme/theme";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IoniconsName;
  /** `primary`: nâu espresso; `secondary`: be nhạt; `ghost`: viền; `danger`: đỏ. */
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
}

const VARIANT_STYLE: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: COLORS.primary, fg: COLORS.onPrimary },
  secondary: { bg: COLORS.primarySoft, fg: COLORS.primaryDark },
  ghost: { bg: COLORS.card, fg: COLORS.textMain, border: COLORS.border },
  danger: { bg: COLORS.danger, fg: COLORS.white },
};

/**
 * Nút hành động (submit form/modal). Hiện spinner và tự khóa khi `loading`.
 */
export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  label,
  onPress,
  loading = false,
  disabled = false,
  icon,
  variant = "primary",
  style,
}) => {
  const isDisabled = disabled || loading;
  const tone = VARIANT_STYLE[variant];

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: tone.bg },
        tone.border ? { borderWidth: 1, borderColor: tone.border } : null,
        isDisabled && styles.buttonDisabled,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={tone.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={tone.fg} /> : null}
          <Text style={[styles.label, { color: tone.fg }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    marginTop: SPACING.md,
    minHeight: 48,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  label: {
    fontWeight: "700",
    fontSize: 15,
  },
});

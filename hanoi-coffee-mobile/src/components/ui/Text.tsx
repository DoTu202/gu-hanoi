import React, { ComponentRef, forwardRef } from "react";
import {
  StyleProp,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from "react-native";
import { FONTS } from "../../theme/theme";

const FAMILY_BY_WEIGHT: Record<string, string> = {
  "100": FONTS.regular,
  "200": FONTS.regular,
  "300": FONTS.regular,
  "400": FONTS.regular,
  normal: FONTS.regular,
  "500": FONTS.medium,
  "600": FONTS.semibold,
  "700": FONTS.bold,
  bold: FONTS.bold,
  "800": FONTS.extrabold,
  "900": FONTS.extrabold,
};

/**
 * Mỗi độ đậm của Be Vietnam Pro là một file font riêng, và Android không tự làm đậm font
 * tuỳ chỉnh. Nên `fontWeight` được đổi thành `fontFamily` tương ứng; style nào đã tự đặt
 * `fontFamily` thì giữ nguyên.
 */
function withBrandFont(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily) return style;
  const family = FAMILY_BY_WEIGHT[String(flat.fontWeight ?? "400")] ?? FONTS.regular;
  // iOS sẽ bỏ font tuỳ chỉnh nếu vẫn kèm fontWeight đậm, nên đặt lại về "normal".
  return [style, { fontFamily: family, fontWeight: "normal" }];
}

type TextRef = ComponentRef<typeof RNText>;
type TextInputRef = ComponentRef<typeof RNTextInput>;

/** `Text` của app: như `Text` của React Native nhưng dùng font Be Vietnam Pro. */
export const Text = forwardRef<TextRef, TextProps>(({ style, ...props }, ref) => (
  <RNText ref={ref} {...props} style={withBrandFont(style)} />
));
Text.displayName = "Text";
export type Text = TextRef;

/** `TextInput` của app, cùng font với `Text`. */
export const TextInput = forwardRef<TextInputRef, TextInputProps>(({ style, ...props }, ref) => (
  <RNTextInput ref={ref} {...props} style={withBrandFont(style)} />
));
TextInput.displayName = "TextInput";
export type TextInput = TextInputRef;

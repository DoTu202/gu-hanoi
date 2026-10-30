import React, { ComponentProps, useState } from "react";
import { StyleSheet, TextInputProps, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text, TextInput } from "../ui/Text";
import { COLORS, RADIUS } from "../../theme/theme";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

export interface AuthInputFieldProps
  extends Pick<TextInputProps, "value" | "onChangeText" | "placeholder" | "keyboardType" | "autoCapitalize" | "autoComplete" | "textContentType" | "maxLength"> {
  label: string;
  icon: IoniconsName;
  /** Ô mật khẩu: ẩn ký tự, có nút hiện/ẩn. */
  secure?: boolean;
  /** Hiện nút xoá nhanh khi đã có nội dung. */
  clearable?: boolean;
  hint?: string;
}

/** Ô nhập của màn đăng nhập / đăng ký: icon bên trái, viền cam khi đang nhập. */
export const AuthInputField: React.FC<AuthInputFieldProps> = ({
  label,
  icon,
  secure = false,
  clearable = false,
  hint,
  value,
  onChangeText,
  ...inputProps
}) => {
  const [focused, setFocused] = useState<boolean>(false);
  const [revealed, setRevealed] = useState<boolean>(false);

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.wrapper, focused && styles.wrapperFocused]}>
        <Ionicons name={icon} size={18} color={focused ? COLORS.accent : COLORS.textMuted} />
        <TextInput
          style={styles.input}
          placeholderTextColor={COLORS.textMuted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secure && !revealed}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
        {secure ? (
          <TouchableOpacity
            onPress={() => setRevealed((v) => !v)}
            hitSlop={8}
            accessibilityLabel={revealed ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          >
            <Ionicons
              name={revealed ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>
        ) : clearable && value ? (
          <TouchableOpacity onPress={() => onChangeText?.("")} hitSlop={8} accessibilityLabel="Xoá">
            <Ionicons name="close-circle" size={17} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  block: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.textMain },
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
  },
  wrapperFocused: { borderColor: COLORS.brand },
  input: { flex: 1, fontSize: 15, color: COLORS.textMain, paddingVertical: 13 },
  hint: { fontSize: 12, color: COLORS.textMuted },
});

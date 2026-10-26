import React, { useState } from "react";
import { StyleSheet, TextInputProps, View } from "react-native";
import { Text, TextInput } from "./Text";
import { COLORS, RADIUS } from "../../theme/theme";

export interface FormFieldProps extends TextInputProps {
  label: string;
  hint?: string;
}

/**
 * Label + TextInput + hint theo style form chung của app; viền cam khi đang nhập.
 * Nhận mọi prop của `TextInput` (value, onChangeText, multiline, keyboardType…).
 */
export const FormField: React.FC<FormFieldProps> = ({
  label,
  hint,
  style,
  multiline,
  onFocus,
  onBlur,
  ...inputProps
}) => {
  const [focused, setFocused] = useState<boolean>(false);
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={COLORS.textMuted}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : undefined}
        {...inputProps}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          focused && styles.inputFocused,
          style,
        ]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMain,
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textMain,
  },
  inputFocused: {
    borderColor: COLORS.brand,
  },
  inputMultiline: {
    minHeight: 84,
  },
  hint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
});

import React from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { COLORS } from "../../theme/theme";

export interface FormFieldProps extends TextInputProps {
  label: string;
  hint?: string;
}

/**
 * Label + TextInput + hint theo style form chung của app.
 * Nhận mọi prop của `TextInput` (value, onChangeText, multiline, keyboardType…).
 */
export const FormField: React.FC<FormFieldProps> = ({
  label,
  hint,
  style,
  multiline,
  ...inputProps
}) => {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={COLORS.textMuted}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : undefined}
        {...inputProps}
        style={[styles.input, multiline && styles.inputMultiline, style]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.textMain,
  },
  inputMultiline: {
    minHeight: 84,
  },
  hint: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
  },
});

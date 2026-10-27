import React, { ComponentProps } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";

export interface QuickPromptChipsProps {
  prompts: string[];
  onPick: (prompt: string) => void;
  icon?: ComponentProps<typeof Ionicons>["name"];
}

/** Dải chip câu gợi ý cuộn ngang, chạm để gửi ngay. */
export const QuickPromptChips: React.FC<QuickPromptChipsProps> = ({
  prompts,
  onPick,
  icon = "sparkles-outline",
}) => (
  <View style={styles.container}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
    >
      {prompts.map((prompt) => (
        <TouchableOpacity key={prompt} style={styles.chip} onPress={() => onPick(prompt)}>
          <Ionicons name={icon} size={12} color={COLORS.primary} />
          <Text style={styles.chipText}>{prompt}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  container: { height: 38, marginVertical: 4 },
  row: { gap: 6, alignItems: "center" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipText: { fontSize: 11, fontWeight: "700", color: COLORS.textMain },
});

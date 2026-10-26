import React, { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";

export interface ChatBubbleProps {
  /** Tin của chính người dùng: căn phải, nền nâu đậm. */
  isMine: boolean;
  text: string;
  header?: ReactNode;
  children?: ReactNode;
}

/** Bong bóng tin nhắn dùng chung cho chat AI và chat với chủ quán. */
export const ChatBubble: React.FC<ChatBubbleProps> = ({ isMine, text, header, children }) => {
  const { rf } = useResponsive();

  return (
    <View style={[styles.row, isMine ? styles.rowRight : styles.rowLeft]}>
      <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}>
        {header}
        <Text style={[styles.text, isMine && { color: COLORS.white }, { fontSize: rf(13) }]}>
          {text.replace(/\*\*/g, "")}
        </Text>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { width: "100%", flexDirection: "row" },
  rowRight: { justifyContent: "flex-end" },
  rowLeft: { justifyContent: "flex-start" },
  bubble: { maxWidth: "90%", padding: 12, borderRadius: 18, gap: 8 },
  bubbleMine: { backgroundColor: COLORS.primary },
  bubbleOther: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  text: { color: COLORS.textMain, lineHeight: 19 },
});

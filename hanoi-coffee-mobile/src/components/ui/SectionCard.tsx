import React, { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../theme/theme";

export interface SectionCardProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}

/** Thẻ trắng có tiêu đề section viết hoa (kèm icon tùy chọn). */
export const SectionCard: React.FC<SectionCardProps> = ({ title, icon, children }) => (
  <View style={styles.card}>
    <View style={styles.titleRow}>
      {icon}
      <Text style={styles.title}>{title}</Text>
    </View>
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { flex: 1, fontSize: 11, fontWeight: "800", color: COLORS.textMuted },
});

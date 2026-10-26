import React, { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";

export interface FormStepCardProps {
  step: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Thẻ một bước trong form nhiều bước (badge số bước + tiêu đề + nội dung). */
export const FormStepCard: React.FC<FormStepCardProps> = ({
  step,
  title,
  subtitle,
  children,
}) => (
  <View style={styles.card}>
    <View style={styles.header}>
      <View style={styles.stepBadge}>
        <Text style={styles.stepBadgeText}>{step}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  stepBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.white,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
});

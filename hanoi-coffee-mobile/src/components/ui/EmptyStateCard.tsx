import React, { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

export interface EmptyStateCardProps {
  iconName?: IoniconsName;
  materialIconName?: string;
  iconColor?: string;
  iconBgColor?: string;
  title: string;
  description: string;
  steps?: string[];
  actionLabel?: string;
  actionIcon?: IoniconsName;
  onActionPress?: () => void;
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = React.memo(
  ({
    iconName = "sparkles-outline",
    materialIconName,
    iconColor = COLORS.accent,
    iconBgColor = COLORS.brandSoft,
    title,
    description,
    steps,
    actionLabel,
    actionIcon = "shield-checkmark-outline",
    onActionPress,
  }) => {
    return (
      <View style={styles.card}>
        <View style={[styles.iconCircle, { backgroundColor: iconBgColor }]}>
          {materialIconName ? (
            <MaterialCommunityIcons
              name={materialIconName as any}
              size={34}
              color={iconColor}
            />
          ) : (
            <Ionicons name={iconName} size={34} color={iconColor} />
          )}
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.desc}>{description}</Text>

        {steps && steps.length > 0 ? (
          <View style={styles.stepsBox}>
            {steps.map((stepText, idx) => (
              <View key={idx} style={styles.stepItem}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{idx + 1}</Text>
                </View>
                <Text style={styles.stepText}>{stepText}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {actionLabel && onActionPress ? (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onActionPress}
            activeOpacity={0.88}
          >
            <Ionicons name={actionIcon} size={18} color={COLORS.white} />
            <Text style={styles.actionBtnText}>{actionLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textMain,
    textAlign: "center",
    marginBottom: 6,
  },
  desc: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  stepsBox: {
    width: "100%",
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    marginTop: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.white,
  },
  stepText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMain,
  },
  actionBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 18,
  },
  actionBtnText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 14,
  },
});

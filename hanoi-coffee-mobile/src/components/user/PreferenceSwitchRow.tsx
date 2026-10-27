import React, { ReactNode } from "react";
import { StyleSheet, Switch, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";

export interface PreferenceSwitchRowProps {
  icon: ReactNode;
  label: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}

/** Hàng bật/tắt một tiện ích ưu tiên (bàn làm việc, chỗ đỗ ô tô…). */
export const PreferenceSwitchRow: React.FC<PreferenceSwitchRowProps> = ({
  icon,
  label,
  value,
  onValueChange,
}) => (
  <View style={styles.row}>
    <View style={styles.iconLabel}>
      {icon}
      <Text style={styles.label}>{label}</Text>
    </View>
    <Switch value={value} onValueChange={onValueChange} />
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  iconLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMain,
    flex: 1,
  },
});

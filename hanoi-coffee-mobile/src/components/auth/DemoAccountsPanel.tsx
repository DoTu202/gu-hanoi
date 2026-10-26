import React, { ComponentProps, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { COLORS, RADIUS } from "../../theme/theme";

const DEMO_ACCOUNTS: Array<{
  email: string;
  label: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  color: string;
}> = [
  { email: "user@hanoicoffee.vn", label: "Khách hàng", icon: "person", color: COLORS.accent },
  { email: "owner@hanoicoffee.vn", label: "Chủ quán", icon: "storefront", color: COLORS.warning },
  { email: "admin@hanoicoffee.vn", label: "Quản trị", icon: "shield-checkmark", color: COLORS.success },
];

export interface DemoAccountsPanelProps {
  disabled: boolean;
  onPick: (email: string) => void;
}

/** Khối thu gọn "Dùng thử bằng tài khoản demo": một chạm đăng nhập theo vai trò. */
export const DemoAccountsPanel: React.FC<DemoAccountsPanelProps> = ({ disabled, onPick }) => {
  const [open, setOpen] = useState<boolean>(false);

  return (
    <View style={styles.block}>
      <TouchableOpacity
        style={styles.toggle}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Ionicons name="flash-outline" size={15} color={COLORS.accent} />
        <Text style={styles.toggleText}>Dùng thử bằng tài khoản demo</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={15} color={COLORS.textMuted} />
      </TouchableOpacity>

      {open ? (
        <View style={styles.grid}>
          {DEMO_ACCOUNTS.map((account) => (
            <TouchableOpacity
              key={account.email}
              style={[styles.option, disabled && { opacity: 0.5 }]}
              onPress={() => onPick(account.email)}
              disabled={disabled}
            >
              <Ionicons name={account.icon} size={19} color={account.color} />
              <Text style={styles.optionText}>{account.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  block: { gap: 10 },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 6,
  },
  toggleText: { fontSize: 13, fontWeight: "600", color: COLORS.textMain },
  grid: { flexDirection: "row", gap: 8 },
  option: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionText: { fontSize: 12.5, fontWeight: "600", color: COLORS.textMain },
});

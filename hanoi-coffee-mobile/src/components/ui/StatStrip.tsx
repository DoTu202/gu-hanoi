import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { COLORS } from "../../theme/theme";

export interface StatStripItem {
  value: string | number;
  label: string;
  color?: string;
}

export interface StatStripProps {
  items: StatStripItem[];
}

/** Dải chỉ số ngang (giá trị + nhãn) ngăn cách bằng vạch dọc, đặt trong thẻ trắng. */
export const StatStrip: React.FC<StatStripProps> = ({ items }) => (
  <View style={styles.bar}>
    {items.map((item, idx) => (
      <React.Fragment key={item.label}>
        {idx > 0 ? <View style={styles.divider} /> : null}
        <View style={styles.item}>
          <Text style={[styles.value, item.color ? { color: item.color } : null]}>
            {item.value}
          </Text>
          <Text style={styles.label}>{item.label}</Text>
        </View>
      </React.Fragment>
    ))}
  </View>
);

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 18,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  item: {
    flex: 1,
    alignItems: "center",
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  value: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  label: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
    fontWeight: "600",
  },
});

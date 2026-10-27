import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getStyleMeta } from "../../theme/theme";

export interface StyleTagChipProps {
  styleCode?: string | null;
  size?: number;
}

/** Chip phong cách quán (icon + tên tiếng Việt), màu lấy từ `STYLE_TAGS_META`. */
export const StyleTagChip: React.FC<StyleTagChipProps> = React.memo(
  ({ styleCode, size = 12 }) => {
    const meta = getStyleMeta(styleCode);
    return (
      <View style={[styles.chip, { backgroundColor: `${meta.color}14` }]}>
        <MaterialCommunityIcons name={meta.iconName} size={size} color={meta.color} />
        <Text style={[styles.text, { color: meta.color, fontSize: size - 1 }]}>
          {meta.nameVi}
        </Text>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  text: {
    fontWeight: "700",
  },
});

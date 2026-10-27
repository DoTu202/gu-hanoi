import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";

export interface MapFabColumnProps {
  bottomOffset: number;
  /** Hiện nút mở lại card quán khi người dùng đã đóng card. */
  onReopenCard?: () => void;
  onResetOverview: () => void;
  onCenterMyLocation: () => void;
}

/** Cột nút nổi bên phải bản đồ: mở lại card quán, toàn cảnh Hà Nội, vị trí của tôi. */
export const MapFabColumn: React.FC<MapFabColumnProps> = ({
  bottomOffset,
  onReopenCard,
  onResetOverview,
  onCenterMyLocation,
}) => (
  <View style={[styles.column, { bottom: bottomOffset }]}>
    {onReopenCard ? (
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: COLORS.primary }]}
        onPress={onReopenCard}
        accessibilityLabel="Mở lại thẻ quán"
      >
        <MaterialCommunityIcons name="storefront-outline" size={20} color={COLORS.white} />
      </TouchableOpacity>
    ) : null}
    <TouchableOpacity
      style={styles.fab}
      onPress={onResetOverview}
      accessibilityLabel="Xem toàn cảnh Hà Nội"
    >
      <Ionicons name="scan-outline" size={19} color={COLORS.primary} />
    </TouchableOpacity>
    <TouchableOpacity
      style={styles.fab}
      onPress={onCenterMyLocation}
      accessibilityLabel="Vị trí của tôi"
    >
      <Ionicons name="locate" size={20} color={COLORS.accent} />
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  column: {
    position: "absolute",
    right: 14,
    gap: 10,
    alignItems: "center",
  },
  fab: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.textMain,
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
});

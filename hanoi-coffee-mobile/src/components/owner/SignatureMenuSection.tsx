import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import { MenuCategory, OwnedShopItem } from "../../types/api.types";
import { formatCurrencyVnd } from "../../utils/formatters";
import { MENU_CATEGORY_LABEL } from "./MenuManagerModal";

interface SignatureMenuSectionProps {
  shop: OwnedShopItem;
  rf: (size: number) => number;
  onEditMenu: (shop: OwnedShopItem) => void;
}

const PREVIEW_COUNT = 4;

/**
 * Domain Component (Memoized): Xem nhanh thực đơn của quán trong Merchant Studio
 * (món Must-try trước); "Quản lý thực đơn" mở `MenuManagerModal`.
 */
export const SignatureMenuSection: React.FC<SignatureMenuSectionProps> =
  React.memo(({ shop, rf, onEditMenu }) => {
    const allItems = shop.menuItems ?? [];
    const items = [...allItems]
      .sort((a, b) => Number(b.isMustTry) - Number(a.isMustTry))
      .slice(0, PREVIEW_COUNT);

    return (
      <>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { fontSize: rf(15) }]}>
            Thực Đơn ({allItems.length} món)
          </Text>
          <TouchableOpacity onPress={() => onEditMenu(shop)}>
            <Text style={styles.sectionActionText}>Quản lý thực đơn</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.menuCard}>
          {items.length === 0 ? (
            <TouchableOpacity style={styles.emptyRow} onPress={() => onEditMenu(shop)}>
              <Ionicons name="add-circle-outline" size={18} color={COLORS.accent} />
              <Text style={styles.emptyText}>
                Chưa có món nào. Thêm món chủ lực để khách biết nên gọi gì.
              </Text>
            </TouchableOpacity>
          ) : null}
          {items.map((drink, idx) => (
            <View
              key={drink.id}
              style={[
                styles.menuItemRow,
                idx > 0 && styles.menuItemRowBorder,
              ]}
            >
              <View style={styles.menuDrinkLeft}>
                <View style={styles.menuIconCircle}>
                  <Ionicons name="cafe" size={15} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.menuDrinkName}>{drink.name}</Text>
                  <Text style={styles.menuDrinkSub}>
                    {MENU_CATEGORY_LABEL[drink.category as MenuCategory] ?? "Khác"}
                    {drink.isMustTry ? " • Must-try" : ""}
                  </Text>
                </View>
              </View>
              <Text style={styles.menuDrinkPrice}>
                {drink.price ? formatCurrencyVnd(drink.price) : "—"}
              </Text>
            </View>
          ))}
        </View>
      </>
    );
  });

SignatureMenuSection.displayName = "SignatureMenuSection";

const styles = StyleSheet.create({
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  sectionActionText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  menuCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
  },
  emptyText: { flex: 1, fontSize: 12.5, color: COLORS.textMuted },
  menuItemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  menuItemRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  menuDrinkLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  menuIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  menuDrinkName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  menuDrinkSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  menuDrinkPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
});

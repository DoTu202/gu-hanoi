import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { COLORS } from "../../theme/theme";
import { OwnedShopItem, ShopMenuItem } from "../../types/api.types";
import { formatCurrencyVnd } from "../../utils/formatters";

interface SignatureMenuSectionProps {
  shop: OwnedShopItem;
  rf: (size: number) => number;
  onEditMenu: (shop: OwnedShopItem) => void;
}

const FALLBACK_MENU_ITEMS: Array<Pick<ShopMenuItem, "name" | "price" | "isMustTry">> = [
  {
    name: "Cold Brew Kem Muối Biển",
    price: 58000,
    isMustTry: true,
  },
  {
    name: "Matcha Latte Uji Ceremonial",
    price: 65000,
    isMustTry: true,
  },
];

/**
 * Domain Component (Memoized): Danh sách Đồ uống Signature (Best-seller) của Quán trong Merchant Studio.
 */
export const SignatureMenuSection: React.FC<SignatureMenuSectionProps> =
  React.memo(({ shop, rf, onEditMenu }) => {
    const items =
      shop.menuItems && shop.menuItems.length > 0
        ? shop.menuItems.slice(0, 4)
        : FALLBACK_MENU_ITEMS;

    return (
      <>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { fontSize: rf(15) }]}>
            Thực Đơn Signature Nổi Bật
          </Text>
          <TouchableOpacity onPress={() => onEditMenu(shop)}>
            <Text style={styles.sectionActionText}>Cập nhật món</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.menuCard}>
          {items.map((drink, idx) => (
            <View
              key={`${drink.name}-${idx}`}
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
                    Must-Try • Gợi ý hàng đầu cho khách ghé quán
                  </Text>
                </View>
              </View>
              <Text style={styles.menuDrinkPrice}>
                {formatCurrencyVnd(drink.price || 55000)}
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
    fontWeight: "800",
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
    backgroundColor: "#FAF6F0",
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
    fontWeight: "800",
    color: COLORS.primary,
  },
});

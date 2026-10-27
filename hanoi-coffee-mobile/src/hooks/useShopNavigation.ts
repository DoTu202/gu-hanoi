import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { RootStackNavigation } from "../navigation/types";

/**
 * Custom Hook: Mở màn Chi tiết quán (`ShopDetail`), màn này có trong stack của cả 3 role.
 * Bỏ qua khi thiếu slug (vd. phiếu kiểm duyệt chưa gắn quán).
 */
export function useShopNavigation() {
  const navigation = useNavigation<RootStackNavigation>();

  const openShop = useCallback(
    (slug: string | null | undefined, shopId?: string) => {
      if (!slug) return;
      navigation.navigate("ShopDetail", { slug, shopId });
    },
    [navigation]
  );

  return { openShop };
}

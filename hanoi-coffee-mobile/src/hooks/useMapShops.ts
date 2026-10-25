import { useCallback, useEffect, useMemo, useState } from "react";
import { NearbyShopsParams, shopsApi } from "../api/endpoints";
import { NearbyShopItem } from "../types/api.types";
import { DEFAULT_HANOI_CENTER, LatLng } from "../utils/location";
import { useDebounce } from "./useDebounce";

export interface MapAmenityFilters {
  openNow: boolean;
  needsWorkTable: boolean;
  hasCarParking: boolean;
  isPetFriendly: boolean;
}

const NO_AMENITY_FILTERS: MapAmenityFilters = {
  openNow: false,
  needsWorkTable: false,
  hasCarParking: false,
  isPetFriendly: false,
};

/**
 * Custom Hook: Danh sách quán trên Bản đồ quanh `searchCenter`, kèm bộ lọc và quán đang chọn.
 * - Gọi lại `/shops/nearby` (debounce 200ms) khi tâm tìm kiếm hoặc bộ lọc đổi.
 * - Giữ quán đang chọn nếu nó còn trong kết quả mới; ưu tiên `focusShopId` (mở từ Trang chủ).
 */
export function useMapShops(focusShopId?: string) {
  const [shops, setShops] = useState<NearbyShopItem[]>([]);
  const [selectedShop, setSelectedShop] = useState<NearbyShopItem | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchCenter, setSearchCenter] = useState<LatLng>(DEFAULT_HANOI_CENTER);
  const [keyword, setKeyword] = useState<string>("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [amenities, setAmenities] = useState<MapAmenityFilters>(NO_AMENITY_FILTERS);

  const debouncedKeyword = useDebounce(keyword, 200);

  const fetchShops = useCallback(async () => {
    setLoading(true);
    try {
      const params: NearbyShopsParams = {
        lat: searchCenter.lat,
        lng: searchCenter.lng,
        radiusMeters: 15000,
      };
      if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();
      if (activeStyle !== "ALL") params.styleCode = activeStyle;
      if (amenities.openNow) params.openNow = true;
      if (amenities.needsWorkTable) params.needsWorkTable = true;
      if (amenities.hasCarParking) params.hasCarParking = true;
      if (amenities.isPetFriendly) params.isPetFriendly = true;

      const data = await shopsApi.getNearby(params);
      const list = data.items || [];
      setShops(list);

      if (list.length > 0) {
        const focused = focusShopId ? list.find((s) => s.id === focusShopId) : undefined;
        setSelectedShop(
          (prev) => focused || (prev && list.find((s) => s.id === prev.id)) || list[0]
        );
      } else {
        setSelectedShop(null);
      }
    } catch {
      // Giữ kết quả hiện tại nếu request lỗi.
    } finally {
      setLoading(false);
    }
  }, [searchCenter, debouncedKeyword, activeStyle, amenities, focusShopId]);

  useEffect(() => {
    fetchShops();
  }, [fetchShops]);

  const toggleAmenity = useCallback((key: keyof MapAmenityFilters) => {
    setAmenities((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const clearFilters = useCallback(() => {
    setAmenities(NO_AMENITY_FILTERS);
    setActiveStyle("ALL");
    setKeyword("");
  }, []);

  const activeAmenityCount = useMemo(
    () => Object.values(amenities).filter(Boolean).length,
    [amenities]
  );

  const selectedIndex = useMemo(
    () => (selectedShop ? shops.findIndex((s) => s.id === selectedShop.id) : -1),
    [shops, selectedShop]
  );

  /** Quán kế tiếp/trước đó (vòng tròn) so với quán đang chọn. */
  const getSteppedShop = useCallback(
    (direction: -1 | 1): NearbyShopItem | undefined => {
      if (shops.length === 0) return undefined;
      const currentIndex = selectedIndex >= 0 ? selectedIndex : 0;
      return shops[(currentIndex + direction + shops.length) % shops.length];
    },
    [shops, selectedIndex]
  );

  return {
    shops,
    loading,
    selectedShop,
    setSelectedShop,
    selectedIndex,
    getSteppedShop,
    searchCenter,
    setSearchCenter,
    keyword,
    setKeyword,
    activeStyle,
    setActiveStyle,
    amenities,
    toggleAmenity,
    activeAmenityCount,
    clearFilters,
  };
}

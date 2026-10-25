import { useCallback, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { NearbyShopsParams, shopsApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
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
 *
 * Quán đang chọn được suy ra từ `selectedId`:
 * - `undefined`: chưa chọn gì → mặc định quán đầu danh sách.
 * - `null`: người dùng đã đóng card → giữ đóng kể cả khi đổi bộ lọc.
 * - id không còn trong kết quả mới → quay về quán đầu danh sách.
 * `focusShopId` (mở từ Trang chủ) chỉ được áp dụng khi giá trị đó đổi, nên không ghi đè
 * lựa chọn sau đó của người dùng.
 */
export function useMapShops(focusShopId?: string) {
  const [searchCenter, setSearchCenter] = useState<LatLng>(DEFAULT_HANOI_CENTER);
  const [keyword, setKeyword] = useState<string>("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [amenities, setAmenities] = useState<MapAmenityFilters>(NO_AMENITY_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null | undefined>(focusShopId);
  const debouncedKeyword = useDebounce(keyword, 200);

  useEffect(() => {
    if (focusShopId) setSelectedId(focusShopId);
  }, [focusShopId]);

  const params = useMemo<NearbyShopsParams>(() => {
    const next: NearbyShopsParams = {
      lat: searchCenter.lat,
      lng: searchCenter.lng,
      radiusMeters: 15000,
    };
    if (debouncedKeyword.trim()) next.keyword = debouncedKeyword.trim();
    if (activeStyle !== "ALL") next.styleCode = activeStyle;
    if (amenities.openNow) next.openNow = true;
    if (amenities.needsWorkTable) next.needsWorkTable = true;
    if (amenities.hasCarParking) next.hasCarParking = true;
    if (amenities.isPetFriendly) next.isPetFriendly = true;
    return next;
  }, [searchCenter, debouncedKeyword, activeStyle, amenities]);

  const query = useQuery({
    queryKey: queryKeys.shops.nearby(params),
    queryFn: ({ signal }) => shopsApi.getNearby(params, signal),
    placeholderData: keepPreviousData,
  });
  const shops = useMemo(() => query.data?.items ?? [], [query.data]);

  const selectedShop = useMemo<NearbyShopItem | null>(() => {
    if (selectedId === null) return null;
    return shops.find((s) => s.id === selectedId) ?? shops[0] ?? null;
  }, [shops, selectedId]);

  const selectedIndex = useMemo(
    () => (selectedShop ? shops.findIndex((s) => s.id === selectedShop.id) : -1),
    [shops, selectedShop]
  );

  const setSelectedShop = useCallback((shop: NearbyShopItem | null) => {
    setSelectedId(shop ? shop.id : null);
  }, []);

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
    loading: query.isFetching,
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

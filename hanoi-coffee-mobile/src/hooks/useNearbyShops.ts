import { useCallback, useEffect, useState } from "react";
import { apiClient } from "../api/client";
import { NearbyShopItem, NearbyShopsResponse } from "../types/api.types";
import { useDebounce } from "./useDebounce";

const DEFAULT_HANOI_CENTER = { lat: 21.0285, lng: 105.8542 };

/**
 * Custom Hook: Quản lý danh sách quán cà phê gợi ý tại Trang Chủ (HomeScreen).
 * Sử dụng `useDebounce` cho từ khóa tìm kiếm và tách biệt logic gọi API `/shops/nearby`.
 */
export function useNearbyShops() {
  const [shops, setShops] = useState<NearbyShopItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [keyword, setKeyword] = useState<string>("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [onlyWorkTable, setOnlyWorkTable] = useState<boolean>(false);

  const debouncedKeyword = useDebounce(keyword, 220);

  const fetchRecommendations = useCallback(async () => {
    try {
      const params: Record<string, any> = {
        lat: DEFAULT_HANOI_CENTER.lat,
        lng: DEFAULT_HANOI_CENTER.lng,
        radiusMeters: 12000,
      };
      if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();
      if (activeStyle !== "ALL") params.styleCode = activeStyle;
      if (onlyWorkTable) params.needsWorkTable = true;

      const res = await apiClient.get<NearbyShopsResponse>("/shops/nearby", {
        params,
      });
      setShops(res.data.items || []);
    } catch {
      // Giữ nguyên danh sách hiện tại nếu mất kết nối tạm thời
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedKeyword, activeStyle, onlyWorkTable]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const refreshRecommendations = useCallback(() => {
    setRefreshing(true);
    fetchRecommendations();
  }, [fetchRecommendations]);

  const applyCollectionPreset = useCallback(
    (styleCode: string, workTableFlag: boolean) => {
      setActiveStyle(styleCode);
      setOnlyWorkTable(workTableFlag);
    },
    []
  );

  const resetFilters = useCallback(() => {
    setKeyword("");
    setActiveStyle("ALL");
    setOnlyWorkTable(false);
  }, []);

  return {
    shops,
    loading,
    refreshing,
    refreshRecommendations,
    keyword,
    setKeyword,
    activeStyle,
    setActiveStyle,
    onlyWorkTable,
    setOnlyWorkTable,
    applyCollectionPreset,
    resetFilters,
  };
}

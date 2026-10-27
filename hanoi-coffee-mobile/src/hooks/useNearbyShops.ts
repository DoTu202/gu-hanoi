import { useCallback, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { NearbyShopsParams, shopsApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { useAuth } from "../context/AuthContext";
import { resolveSearchCenter } from "../utils/location";
import { useCurrentLocation } from "./useCurrentLocation";
import { useDebounce } from "./useDebounce";
import { usePullToRefresh } from "./usePullToRefresh";

/**
 * Custom Hook: Danh sách quán gợi ý ở Trang chủ (`/shops/nearby` quanh vị trí người dùng, bán kính 12 km).
 * Mỗi bộ lọc là một query key riêng: TanStack Query tự huỷ request cũ và chỉ hiển thị
 * kết quả của bộ lọc hiện tại; giữ danh sách cũ trong lúc tải bộ lọc mới.
 */
export function useNearbyShops() {
  const { user } = useAuth();
  // Khách hàng đã đăng nhập được xếp hạng theo Hồ sơ Gu (backend cộng điểm quán hợp gu).
  const personalize = user?.role === "USER";
  const [keyword, setKeyword] = useState<string>("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [onlyWorkTable, setOnlyWorkTable] = useState<boolean>(false);
  const debouncedKeyword = useDebounce(keyword, 220);
  // Có GPS (trong Hà Nội) thì tìm quanh người dùng; chưa có thì quanh Hồ Hoàn Kiếm, rồi tải lại khi có vị trí.
  const { coords, hasDeviceLocation } = useCurrentLocation();
  const center = resolveSearchCenter(hasDeviceLocation ? coords : null);

  const params = useMemo<NearbyShopsParams>(() => {
    const next: NearbyShopsParams = {
      lat: center.lat,
      lng: center.lng,
      radiusMeters: 12000,
    };
    if (debouncedKeyword.trim()) next.keyword = debouncedKeyword.trim();
    if (activeStyle !== "ALL") next.styleCode = activeStyle;
    if (onlyWorkTable) next.needsWorkTable = true;
    if (personalize) next.personalized = true;
    return next;
  }, [center.lat, center.lng, debouncedKeyword, activeStyle, onlyWorkTable, personalize]);

  const query = useQuery({
    queryKey: queryKeys.shops.nearby(params),
    queryFn: ({ signal }) => shopsApi.getNearby(params, signal),
    placeholderData: keepPreviousData,
  });
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const applyCollectionPreset = useCallback((styleCode: string, workTableFlag: boolean) => {
    setActiveStyle(styleCode);
    setOnlyWorkTable(workTableFlag);
  }, []);

  const resetFilters = useCallback(() => {
    setKeyword("");
    setActiveStyle("ALL");
    setOnlyWorkTable(false);
  }, []);

  return {
    shops: query.data?.items ?? [],
    /** `true` khi backend đã xếp hạng theo Hồ sơ Gu của người dùng. */
    personalized: Boolean(query.data?.personalized),
    /** `true` khi khoảng cách tính từ vị trí thật; `false` khi tính từ Hồ Hoàn Kiếm. */
    nearDevice: center.isDeviceLocation,
    loading: query.isPending,
    refreshing,
    refreshRecommendations: onRefresh,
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

import { useCallback, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { getApiMessage } from "../api/unwrap";
import {
  AdminCatalogShopItem,
  AdminDirectCreateShopPayload,
  ShopStatus,
} from "../types/api.types";
import { useDebounce } from "./useDebounce";
import { usePullToRefresh } from "./usePullToRefresh";

export type CatalogStatusFilter = "ALL" | "PUBLISHED" | "TEMPORARILY_CLOSED";

/**
 * Custom Hook: Danh mục quán dành cho Admin.
 * Tìm kiếm phía server (debounce, cache theo từ khoá); lọc Quận + Trạng thái và KPI tính ở client.
 */
export function useAdminCatalog() {
  const client = useQueryClient();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<CatalogStatusFilter>("ALL");
  const debouncedSearchQuery = useDebounce(searchQuery, 280);

  const query = useQuery({
    queryKey: queryKeys.admin.catalogSearch(debouncedSearchQuery),
    queryFn: ({ signal }) => adminApi.searchShops(debouncedSearchQuery, signal),
    placeholderData: keepPreviousData,
  });
  const shops = useMemo(() => query.data ?? [], [query.data]);
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const statusMutation = useMutation({
    mutationFn: async (shop: AdminCatalogShopItem) => {
      const nextStatus: ShopStatus =
        (shop.status || "PUBLISHED") === "PUBLISHED" ? "TEMPORARILY_CLOSED" : "PUBLISHED";
      const body = await adminApi.updateShopStatus(shop.id, nextStatus);
      return {
        nextStatus,
        message: getApiMessage(body, `Quán "${shop.name}" đã chuyển sang trạng thái ${nextStatus}.`),
      };
    },
    onSuccess: ({ nextStatus }, shop) => {
      // Cập nhật mọi kết quả tìm kiếm đang cache, không cần gọi lại API.
      client.setQueriesData<AdminCatalogShopItem[]>({ queryKey: queryKeys.admin.catalog }, (prev) =>
        prev?.map((item) => (item.id === shop.id ? { ...item, status: nextStatus } : item))
      );
      client.invalidateQueries({ queryKey: queryKeys.shops.all });
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: AdminDirectCreateShopPayload) => adminApi.createShop(payload),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.admin.catalog }),
        client.invalidateQueries({ queryKey: queryKeys.shops.all }),
      ]),
  });

  const { mutateAsync: toggleShopStatus } = statusMutation;
  const { mutateAsync: createShop } = createMutation;
  const directCreateShop = useCallback(
    async (payload: AdminDirectCreateShopPayload): Promise<string> => {
      const body = await createShop(payload);
      return getApiMessage(body, `Quán "${payload.name}" đã được ghim trực tiếp lên bản đồ PostGIS.`);
    },
    [createShop]
  );

  const { publishedCount, closedCount, verifiedOwnersCount, filteredShops } = useMemo(() => {
    const statusOf = (s: AdminCatalogShopItem) => s.status || "PUBLISHED";
    return {
      publishedCount: shops.filter((s) => statusOf(s) === "PUBLISHED").length,
      closedCount: shops.filter((s) => s.status === "TEMPORARILY_CLOSED").length,
      verifiedOwnersCount: shops.filter((s) => Boolean(s.ownerId)).length,
      filteredShops: shops.filter(
        (s) =>
          (selectedDistrict === "ALL" || s.district === selectedDistrict) &&
          (statusFilter === "ALL" || statusOf(s) === statusFilter)
      ),
    };
  }, [shops, selectedDistrict, statusFilter]);

  return {
    shops,
    filteredShops,
    publishedCount,
    closedCount,
    verifiedOwnersCount,
    searchQuery,
    setSearchQuery,
    selectedDistrict,
    setSelectedDistrict,
    statusFilter,
    setStatusFilter,
    loading: query.isPending,
    refreshing,
    refreshCatalog: onRefresh,
    togglingId: statusMutation.isPending ? statusMutation.variables.id : null,
    toggleShopStatus,
    creating: createMutation.isPending,
    directCreateShop,
  };
}

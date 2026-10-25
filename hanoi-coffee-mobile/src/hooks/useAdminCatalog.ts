import { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi } from "../api/endpoints";
import { getApiMessage } from "../api/unwrap";
import {
  AdminCatalogShopItem,
  AdminDirectCreateShopPayload,
  ShopStatus,
} from "../types/api.types";
import { useDebounce } from "./useDebounce";

export type CatalogStatusFilter = "ALL" | "PUBLISHED" | "TEMPORARILY_CLOSED";

/**
 * Custom Hook: Quản lý toàn bộ Danh mục 95+ quán PostGIS dành cho Admin.
 * Kết hợp `useDebounce` cho ô tìm kiếm và `useMemo` cho bộ lọc Quận + Trạng thái + KPI.
 */
export function useAdminCatalog() {
  const [shops, setShops] = useState<AdminCatalogShopItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearchQuery = useDebounce(searchQuery, 280);

  const [selectedDistrict, setSelectedDistrict] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] =
    useState<CatalogStatusFilter>("ALL");
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [creating, setCreating] = useState<boolean>(false);

  const fetchCatalog = useCallback(async (keyword: string = "") => {
    try {
      setShops(await adminApi.searchShops(keyword));
    } catch (error) {
      console.warn("Lỗi tải danh mục quán cho Admin:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog(debouncedSearchQuery);
  }, [debouncedSearchQuery, fetchCatalog]);

  const refreshCatalog = useCallback(() => {
    setRefreshing(true);
    fetchCatalog(searchQuery);
  }, [fetchCatalog, searchQuery]);

  const toggleShopStatus = useCallback(
    async (
      shop: AdminCatalogShopItem
    ): Promise<{ nextStatus: ShopStatus; message: string }> => {
      const currentStatus = shop.status || "PUBLISHED";
      const nextStatus: ShopStatus =
        currentStatus === "PUBLISHED" ? "TEMPORARILY_CLOSED" : "PUBLISHED";

      setTogglingId(shop.id);
      try {
        const body = await adminApi.updateShopStatus(shop.id, nextStatus);
        setShops((prev) =>
          prev.map((item) =>
            item.id === shop.id ? { ...item, status: nextStatus } : item
          )
        );
        return {
          nextStatus,
          message: getApiMessage(
            body,
            `Quán "${shop.name}" đã chuyển sang trạng thái ${nextStatus}.`
          ),
        };
      } finally {
        setTogglingId(null);
      }
    },
    []
  );

  const directCreateShop = useCallback(
    async (payload: AdminDirectCreateShopPayload): Promise<string> => {
      setCreating(true);
      try {
        const body = await adminApi.createShop(payload);
        await fetchCatalog(searchQuery);
        return getApiMessage(
          body,
          `Quán "${payload.name}" đã được ghim trực tiếp lên bản đồ PostGIS.`
        );
      } finally {
        setCreating(false);
      }
    },
    [fetchCatalog, searchQuery]
  );

  // Derived KPI counts & filtered list via useMemo
  const {
    publishedCount,
    closedCount,
    verifiedOwnersCount,
    filteredShops,
  } = useMemo(() => {
    const published = shops.filter(
      (s) => (s.status || "PUBLISHED") === "PUBLISHED"
    ).length;
    const closed = shops.filter(
      (s) => s.status === "TEMPORARILY_CLOSED"
    ).length;
    const verifiedOwners = shops.filter((s) => Boolean(s.ownerId)).length;

    const filtered = shops.filter((s) => {
      if (selectedDistrict !== "ALL" && s.district !== selectedDistrict) {
        return false;
      }
      const st = s.status || "PUBLISHED";
      if (statusFilter !== "ALL" && st !== statusFilter) {
        return false;
      }
      return true;
    });

    return {
      publishedCount: published,
      closedCount: closed,
      verifiedOwnersCount: verifiedOwners,
      filteredShops: filtered,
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
    loading,
    refreshing,
    refreshCatalog,
    togglingId,
    toggleShopStatus,
    creating,
    directCreateShop,
    fetchCatalog,
  };
}

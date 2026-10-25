import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "../api/client";
import {
  AdminCatalogShopItem,
  OwnedShopItem,
  UpdateShopInfoPayload,
} from "../types/api.types";

/**
 * Custom Hook: Quản lý toàn bộ dữ liệu và nghiệp vụ của Chủ Quán (Merchant Studio).
 * - Tách biệt hoàn toàn Data Fetching & Mutation khỏi lớp giao diện (Presentation).
 * - Sử dụng Derived State (`activeShop`) thông qua `useMemo` thay vì lưu state dư thừa.
 */
export function useMerchantShops() {
  const [ownedShops, setOwnedShops] = useState<OwnedShopItem[]>([]);
  const [selectedShopIndex, setSelectedShopIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [submittingUpdate, setSubmittingUpdate] = useState<boolean>(false);

  // State phục vụ luồng Tìm kiếm & Claim quán có sẵn trong hệ thống 95 quán
  const [catalogShops, setCatalogShops] = useState<AdminCatalogShopItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(false);
  const [submittingClaim, setSubmittingClaim] = useState<boolean>(false);

  const fetchMyOwnedShops = useCallback(async () => {
    try {
      const response = await apiClient.get("/merchant/my-shops");
      const list: OwnedShopItem[] = response.data?.data || response.data || [];
      const normalized = Array.isArray(list) ? list : [];
      setOwnedShops(normalized);
      setSelectedShopIndex((prev) =>
        prev >= normalized.length ? 0 : prev
      );
    } catch (error) {
      console.warn("Không thể tải danh sách quán sở hữu:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMyOwnedShops();
  }, [fetchMyOwnedShops]);

  const refreshOwnedShops = useCallback(() => {
    setRefreshing(true);
    fetchMyOwnedShops();
  }, [fetchMyOwnedShops]);

  // Derived state: tính toán quán đang chọn từ danh sách & index
  const activeShop = useMemo<OwnedShopItem | undefined>(
    () => ownedShops[selectedShopIndex],
    [ownedShops, selectedShopIndex]
  );

  const submitShopOperationsUpdate = useCallback(
    async (shopId: string, payload: UpdateShopInfoPayload): Promise<string> => {
      setSubmittingUpdate(true);
      try {
        const res = await apiClient.patch(
          `/merchant/shops/${shopId}/update-request`,
          payload
        );
        await fetchMyOwnedShops();
        return (
          res.data?.message ||
          "Thông tin vận hành mới (Wi-Fi, Giờ mở cửa, Menu, Thông báo) đã được chuyển vào hàng đợi Kiểm duyệt của Admin."
        );
      } finally {
        setSubmittingUpdate(false);
      }
    },
    [fetchMyOwnedShops]
  );

  const searchCatalogForClaim = useCallback(async (keyword: string) => {
    setLoadingCatalog(true);
    try {
      const res = await apiClient.get("/admin/shops", {
        params: {
          q: keyword.trim() || undefined,
        },
      });
      const items: AdminCatalogShopItem[] = res.data?.data || res.data || [];
      setCatalogShops(Array.isArray(items) ? items : []);
    } catch (error) {
      console.warn("Lỗi tìm quán để claim:", error);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const submitClaimExistingShop = useCallback(
    async (shopId: string, shopName: string, proofNote: string): Promise<string> => {
      setSubmittingClaim(true);
      try {
        const res = await apiClient.post(`/merchant/shops/${shopId}/claim`, {
          proofNote: proofNote.trim(),
        });
        return (
          res.data?.message ||
          `Yêu cầu nhận quyền quản trị quán "${shopName}" đã được gửi tới Admin. Bạn có thể theo dõi tiến độ tại tab "Đề Xuất Quán".`
        );
      } finally {
        setSubmittingClaim(false);
      }
    },
    []
  );

  return {
    ownedShops,
    activeShop,
    selectedShopIndex,
    setSelectedShopIndex,
    loading,
    refreshing,
    refreshOwnedShops,
    submittingUpdate,
    submitShopOperationsUpdate,
    catalogShops,
    loadingCatalog,
    searchCatalogForClaim,
    submittingClaim,
    submitClaimExistingShop,
  };
}

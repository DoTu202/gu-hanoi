import { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi, merchantApi } from "../api/endpoints";
import { getApiMessage } from "../api/unwrap";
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
      const normalized = await merchantApi.getMyShops();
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
        const body = await merchantApi.requestShopUpdate(shopId, payload);
        await fetchMyOwnedShops();
        return getApiMessage(
          body,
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
      setCatalogShops(await adminApi.searchShops(keyword));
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
        const body = await merchantApi.claimShop(shopId, proofNote.trim());
        return getApiMessage(
          body,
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

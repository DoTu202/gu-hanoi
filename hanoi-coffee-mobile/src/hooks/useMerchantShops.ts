import { useCallback, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminApi, merchantApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { getApiMessage } from "../api/unwrap";
import { OwnedShopItem, UpdateShopInfoPayload } from "../types/api.types";
import { useDebounce } from "./useDebounce";
import { usePullToRefresh } from "./usePullToRefresh";

/**
 * Custom Hook: Dữ liệu và nghiệp vụ của Chủ quán (Merchant Studio).
 * - Danh sách quán sở hữu + quán đang chọn (suy ra từ index, tự về 0 nếu vượt danh sách).
 * - Gửi phiếu đổi tên / địa chỉ / vị trí và Claim quán có sẵn (đều vào hàng đợi kiểm duyệt).
 *   Sửa vận hành, menu, tạm nghỉ áp dụng ngay qua `useOwnerShopTools`.
 * - Tìm quán để Claim: chỉ gọi API sau lần tìm đầu tiên (khi mở modal), có debounce.
 */
export function useMerchantShops() {
  const client = useQueryClient();
  const [selectedShopIndex, setSelectedShopIndex] = useState<number>(0);
  const [claimKeyword, setClaimKeyword] = useState<string | null>(null);
  const debouncedClaimKeyword = useDebounce(claimKeyword ?? "", 280);

  const shopsQuery = useQuery({
    queryKey: queryKeys.merchant.shops,
    queryFn: ({ signal }) => merchantApi.getMyShops(signal),
  });
  const ownedShops = useMemo(() => shopsQuery.data ?? [], [shopsQuery.data]);
  // Kéo để tải lại làm mới cả quán, đánh giá chờ phản hồi và thống kê trên dashboard.
  const refreshAll = useCallback(
    () => client.invalidateQueries({ queryKey: queryKeys.merchant.all }),
    [client]
  );
  const { refreshing, onRefresh } = usePullToRefresh(refreshAll);

  const safeIndex = selectedShopIndex < ownedShops.length ? selectedShopIndex : 0;
  const activeShop: OwnedShopItem | undefined = ownedShops[safeIndex];

  const catalogQuery = useQuery({
    queryKey: queryKeys.admin.catalogSearch(debouncedClaimKeyword),
    queryFn: ({ signal }) => adminApi.searchShops(debouncedClaimKeyword, signal),
    enabled: claimKeyword !== null,
    placeholderData: keepPreviousData,
  });

  const updateMutation = useMutation({
    mutationFn: ({ shopId, payload }: { shopId: string; payload: UpdateShopInfoPayload }) =>
      merchantApi.requestShopUpdate(shopId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.merchant.all }),
  });

  const claimMutation = useMutation({
    mutationFn: ({ shopId, proofNote }: { shopId: string; proofNote: string }) =>
      merchantApi.claimShop(shopId, proofNote.trim()),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.merchant.requests }),
  });

  const { mutateAsync: requestUpdate } = updateMutation;
  const { mutateAsync: claimShop } = claimMutation;

  const submitShopOperationsUpdate = useCallback(
    async (shopId: string, payload: UpdateShopInfoPayload): Promise<string> => {
      const body = await requestUpdate({ shopId, payload });
      return getApiMessage(
        body,
        "Phiếu đổi tên / địa chỉ / vị trí đã được chuyển vào hàng đợi Kiểm duyệt của Admin. Bạn sẽ nhận thông báo khi có kết quả."
      );
    },
    [requestUpdate]
  );

  const submitClaimExistingShop = useCallback(
    async (shopId: string, shopName: string, proofNote: string): Promise<string> => {
      const body = await claimShop({ shopId, proofNote });
      return getApiMessage(
        body,
        `Yêu cầu nhận quyền quản trị quán "${shopName}" đã được gửi tới Admin. Bạn có thể theo dõi tiến độ tại tab "Đề Xuất Quán".`
      );
    },
    [claimShop]
  );

  const searchCatalogForClaim = useCallback((keyword: string) => {
    setClaimKeyword(keyword);
  }, []);

  return {
    ownedShops,
    activeShop,
    selectedShopIndex: safeIndex,
    setSelectedShopIndex,
    loading: shopsQuery.isPending,
    refreshing,
    refreshOwnedShops: onRefresh,
    submittingUpdate: updateMutation.isPending,
    submitShopOperationsUpdate,
    catalogShops: catalogQuery.data ?? [],
    loadingCatalog: catalogQuery.isFetching,
    searchCatalogForClaim,
    submittingClaim: claimMutation.isPending,
    submitClaimExistingShop,
  };
}

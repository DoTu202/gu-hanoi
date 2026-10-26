import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { merchantApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { getApiMessage } from "../api/unwrap";
import { SubmitNewShopPayload } from "../types/api.types";
import { usePullToRefresh } from "./usePullToRefresh";

/**
 * Custom Hook: Gửi hồ sơ đề xuất quán mới & theo dõi lịch sử phiếu kiểm duyệt của Chủ quán.
 * Dùng chung cache `merchant.requests` với luồng Claim, nên phiếu Claim mới cũng hiện ở đây.
 */
export function useMerchantSubmissions() {
  const client = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.merchant.requests,
    queryFn: ({ signal }) => merchantApi.getMyRequests(signal),
  });
  const myRequests = useMemo(() => query.data ?? [], [query.data]);
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const submitMutation = useMutation({
    mutationFn: (payload: SubmitNewShopPayload) => merchantApi.submitNewShop(payload),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.merchant.requests }),
  });

  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => merchantApi.cancelRequest(requestId),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.merchant.requests }),
  });
  const resubmitMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      merchantApi.resubmitRequest(id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.merchant.requests }),
  });
  const { mutateAsync: cancelRequest } = cancelMutation;
  const { mutateAsync: resubmit } = resubmitMutation;
  const resubmitRequest = useCallback(
    (id: string, payload: Record<string, unknown>) => resubmit({ id, payload }),
    [resubmit]
  );

  const { mutateAsync } = submitMutation;
  const submitNewShop = useCallback(
    async (payload: SubmitNewShopPayload): Promise<string> => {
      const body = await mutateAsync(payload);
      return getApiMessage(
        body,
        `Hồ sơ quán "${payload.name}" đã được đưa vào hàng đợi kiểm duyệt của Admin @bemycoffee.hn.`
      );
    },
    [mutateAsync]
  );

  const stats = useMemo(
    () => ({
      totalCount: myRequests.length,
      pendingCount: myRequests.filter((r) => r.status === "PENDING").length,
      approvedCount: myRequests.filter((r) => r.status === "APPROVED").length,
      rejectedCount: myRequests.filter((r) => r.status === "REJECTED").length,
      needsRevisionCount: myRequests.filter((r) => r.status === "NEEDS_REVISION").length,
    }),
    [myRequests]
  );

  return {
    myRequests,
    stats,
    loadingHistory: query.isPending,
    refreshing,
    refreshRequests: onRefresh,
    submitting: submitMutation.isPending,
    submitNewShop,
    cancelRequest,
    cancelling: cancelMutation.isPending,
    resubmitRequest,
    resubmitting: resubmitMutation.isPending,
  };
}

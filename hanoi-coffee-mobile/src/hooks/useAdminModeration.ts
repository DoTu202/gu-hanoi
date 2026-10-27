import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { getApiMessage } from "../api/unwrap";
import {
  ApproveModerationPayload,
  ModerationStatus,
} from "../types/api.types";
import { usePullToRefresh } from "./usePullToRefresh";

/**
 * Custom Hook: Hàng đợi kiểm duyệt & chấm điểm 3 trụ cột của Admin (@bemycoffee.hn).
 * Mỗi trạng thái (Chờ / Đã duyệt / Từ chối) là một query riêng nên chuyển tab không bị lẫn dữ liệu.
 * Duyệt/từ chối làm mới mọi tab kiểm duyệt cùng danh mục quán và danh sách quán phía người dùng.
 */
export function useAdminModeration() {
  const client = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<ModerationStatus>("PENDING");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  const query = useQuery({
    queryKey: queryKeys.admin.moderationQueue(statusFilter),
    queryFn: ({ signal }) => adminApi.getModerationRequests(statusFilter, signal),
  });
  const requests = useMemo(() => query.data ?? [], [query.data]);
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const invalidateAfterDecision = useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.admin.all }),
        client.invalidateQueries({ queryKey: queryKeys.shops.all }),
      ]),
    [client]
  );

  const approveMutation = useMutation({
    mutationFn: ({ requestId, payload }: { requestId: string; payload: ApproveModerationPayload }) =>
      adminApi.approveRequest(requestId, payload),
    onSuccess: invalidateAfterDecision,
  });

  // Từ chối hẳn (đơn kết thúc), khác với yêu cầu bổ sung bên dưới.
  const rejectMutation = useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason: string }) =>
      adminApi.rejectRequest(requestId, reason.trim()),
    onSuccess: invalidateAfterDecision,
  });

  const revisionMutation = useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason: string }) =>
      adminApi.requestRevision(requestId, reason.trim()),
    onSuccess: invalidateAfterDecision,
  });

  const { mutateAsync: approve } = approveMutation;
  const { mutateAsync: askRevision } = revisionMutation;
  const { mutateAsync: reject } = rejectMutation;

  const approveRequest = useCallback(
    async (requestId: string, payload: ApproveModerationPayload): Promise<string> => {
      const body = await approve({ requestId, payload });
      return getApiMessage(body, "Hồ sơ đã được duyệt và cập nhật trực tiếp lên cơ sở dữ liệu PostGIS.");
    },
    [approve]
  );

  const rejectRequest = useCallback(
    async (requestId: string, rejectionReason: string): Promise<string> => {
      const body = await reject({ requestId, reason: rejectionReason });
      return getApiMessage(body, "Đã gửi phản hồi yêu cầu chỉnh sửa cho Chủ quán.");
    },
    [reject]
  );

  const requestRevision = useCallback(
    async (requestId: string, revisionReason: string): Promise<string> => {
      const body = await askRevision({ requestId, reason: revisionReason });
      return getApiMessage(
        body,
        "Đã gửi yêu cầu bổ sung. Chủ quán sẽ sửa và gửi lại phiếu này."
      );
    },
    [askRevision]
  );

  const visibleRequests = useMemo(
    () => requests.filter((r) => typeFilter === "ALL" || r.requestType === typeFilter),
    [requests, typeFilter]
  );

  return {
    requests,
    visibleRequests,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    loading: query.isPending,
    refreshing,
    refreshQueue: onRefresh,
    submittingApprove: approveMutation.isPending,
    approveRequest,
    submittingReject: rejectMutation.isPending,
    rejectRequest,
    submittingRevision: revisionMutation.isPending,
    requestRevision,
  };
}

/** Số đơn đang chờ duyệt, cho badge trên tab Kiểm duyệt (dùng chung cache với hàng đợi PENDING). */
export function usePendingModerationCount(): number {
  const query = useQuery({
    queryKey: queryKeys.admin.moderationQueue("PENDING"),
    queryFn: ({ signal }) => adminApi.getModerationRequests("PENDING", signal),
  });
  return query.data?.length ?? 0;
}

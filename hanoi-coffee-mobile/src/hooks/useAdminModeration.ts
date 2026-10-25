import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "../api/client";
import {
  ApproveModerationPayload,
  ModerationRequestItem,
  ModerationStatus,
} from "../types/api.types";

/**
 * Custom Hook: Quản lý hàng đợi kiểm duyệt & chấm điểm 3 trụ cột của Admin (@bemycoffee.hn).
 * Tách biệt gọi API, lọc dữ liệu (`useMemo`) và hành động Phê duyệt / Từ chối khỏi UI.
 */
export function useAdminModeration() {
  const [statusFilter, setStatusFilter] =
    useState<ModerationStatus>("PENDING");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [requests, setRequests] = useState<ModerationRequestItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [submittingApprove, setSubmittingApprove] = useState<boolean>(false);
  const [submittingReject, setSubmittingReject] = useState<boolean>(false);

  const fetchQueue = useCallback(
    async (filter: ModerationStatus = statusFilter) => {
      setLoading(true);
      try {
        const res = await apiClient.get("/admin/moderation-requests", {
          params: { status: filter },
        });
        const list: ModerationRequestItem[] =
          res.data?.data || res.data || [];
        setRequests(Array.isArray(list) ? list : []);
      } catch (error) {
        console.warn("Lỗi tải hàng đợi kiểm duyệt Admin:", error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    fetchQueue(statusFilter);
  }, [statusFilter, fetchQueue]);

  const refreshQueue = useCallback(() => {
    setRefreshing(true);
    fetchQueue(statusFilter);
  }, [fetchQueue, statusFilter]);

  const approveRequest = useCallback(
    async (
      requestId: string,
      payload: ApproveModerationPayload
    ): Promise<string> => {
      setSubmittingApprove(true);
      try {
        const res = await apiClient.post(
          `/admin/moderation-requests/${requestId}/approve`,
          payload
        );
        await fetchQueue(statusFilter);
        return (
          res.data?.message ||
          "Hồ sơ đã được duyệt và cập nhật trực tiếp lên cơ sở dữ liệu PostGIS."
        );
      } finally {
        setSubmittingApprove(false);
      }
    },
    [fetchQueue, statusFilter]
  );

  const rejectRequest = useCallback(
    async (requestId: string, rejectionReason: string): Promise<string> => {
      setSubmittingReject(true);
      try {
        const res = await apiClient.post(
          `/admin/moderation-requests/${requestId}/reject`,
          {
            rejectionReason: rejectionReason.trim(),
          }
        );
        await fetchQueue(statusFilter);
        return (
          res.data?.message ||
          "Đã gửi phản hồi yêu cầu chỉnh sửa cho Chủ quán."
        );
      } finally {
        setSubmittingReject(false);
      }
    },
    [fetchQueue, statusFilter]
  );

  // Derived filtered list
  const visibleRequests = useMemo(() => {
    return requests.filter((r) =>
      typeFilter === "ALL" ? true : r.requestType === typeFilter
    );
  }, [requests, typeFilter]);

  return {
    requests,
    visibleRequests,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    loading,
    refreshing,
    refreshQueue,
    submittingApprove,
    approveRequest,
    submittingReject,
    rejectRequest,
  };
}

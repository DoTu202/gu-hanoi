import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "../api/client";
import {
  ModerationRequestItem,
  SubmitNewShopPayload,
} from "../types/api.types";

/**
 * Custom Hook: Quản lý việc gửi hồ sơ đề xuất quán mới & theo dõi lịch sử kiểm duyệt của Chủ Quán.
 * Tính toán các chỉ số thống kê (`pendingCount`, `approvedCount`, `rejectedCount`) bằng `useMemo`.
 */
export function useMerchantSubmissions() {
  const [myRequests, setMyRequests] = useState<ModerationRequestItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchMyRequests = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await apiClient.get("/merchant/my-requests");
      const list: ModerationRequestItem[] = res.data?.data || res.data || [];
      setMyRequests(Array.isArray(list) ? list : []);
    } catch (error) {
      console.warn("Lỗi tải lịch sử phiếu đề xuất:", error);
    } finally {
      setLoadingHistory(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMyRequests();
  }, [fetchMyRequests]);

  const refreshRequests = useCallback(() => {
    setRefreshing(true);
    fetchMyRequests();
  }, [fetchMyRequests]);

  const submitNewShop = useCallback(
    async (payload: SubmitNewShopPayload): Promise<string> => {
      setSubmitting(true);
      try {
        const res = await apiClient.post("/merchant/submissions", payload);
        await fetchMyRequests();
        return (
          res.data?.message ||
          `Hồ sơ quán "${payload.name}" đã được đưa vào hàng đợi kiểm duyệt của Admin @bemycoffee.hn.`
        );
      } finally {
        setSubmitting(false);
      }
    },
    [fetchMyRequests]
  );

  // Derived KPI counts (Không dùng state thừa theo chuẩn React Docs)
  const stats = useMemo(() => {
    const pendingCount = myRequests.filter((r) => r.status === "PENDING").length;
    const approvedCount = myRequests.filter(
      (r) => r.status === "APPROVED"
    ).length;
    const rejectedCount = myRequests.filter(
      (r) => r.status === "REJECTED"
    ).length;
    return {
      totalCount: myRequests.length,
      pendingCount,
      approvedCount,
      rejectedCount,
    };
  }, [myRequests]);

  return {
    myRequests,
    stats,
    loadingHistory,
    refreshing,
    refreshRequests,
    submitting,
    submitNewShop,
  };
}

import { useCallback, useMemo } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { merchantApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import {
  MenuItemPayload,
  OwnedShopItem,
  OwnerQuickUpdatePayload,
} from "../types/api.types";

/**
 * Custom Hook: Công cụ áp dụng ngay của Chủ quán (không qua hàng đợi duyệt):
 * sửa nhanh vận hành, tạm nghỉ / mở lại, quản lý thực đơn.
 * Các hàm throw khi lỗi để màn hình hiện thông báo.
 */
export function useOwnerShopTools(shopId: string | undefined) {
  const client = useQueryClient();

  // Thay quán vừa sửa trong danh sách "quán của tôi" ngay, rồi làm mới dữ liệu
  // phía khách (bản đồ, chi tiết) vì backend đã xoá cache.
  const applyShop = useCallback(
    (shop: OwnedShopItem) => {
      client.setQueryData<OwnedShopItem[]>(queryKeys.merchant.shops, (prev) =>
        prev?.map((item) => (item.id === shop.id ? shop : item))
      );
      return client.invalidateQueries({ queryKey: queryKeys.shops.all });
    },
    [client]
  );
  const refreshShops = useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.merchant.shops }),
        client.invalidateQueries({ queryKey: queryKeys.shops.all }),
      ]),
    [client]
  );

  const quickUpdate = useMutation({
    mutationFn: (payload: OwnerQuickUpdatePayload) =>
      merchantApi.quickUpdateShop(shopId as string, payload),
    onSuccess: applyShop,
  });
  const setClosure = useMutation({
    mutationFn: ({ until, note }: { until: string; note?: string }) =>
      merchantApi.setTemporaryClosure(shopId as string, until, note),
    onSuccess: applyShop,
  });
  const clearClosure = useMutation({
    mutationFn: () => merchantApi.clearTemporaryClosure(shopId as string),
    onSuccess: applyShop,
  });
  const saveMenuItem = useMutation({
    mutationFn: ({ itemId, payload }: { itemId?: string; payload: MenuItemPayload }) =>
      itemId
        ? merchantApi.updateMenuItem(shopId as string, itemId, payload)
        : merchantApi.createMenuItem(shopId as string, payload),
    onSuccess: refreshShops,
  });
  const deleteMenuItem = useMutation({
    mutationFn: (itemId: string) => merchantApi.deleteMenuItem(shopId as string, itemId),
    onSuccess: refreshShops,
  });

  return {
    quickUpdate: quickUpdate.mutateAsync,
    savingQuickUpdate: quickUpdate.isPending,
    setClosure: setClosure.mutateAsync,
    clearClosure: clearClosure.mutateAsync,
    savingClosure: setClosure.isPending || clearClosure.isPending,
    saveMenuItem: saveMenuItem.mutateAsync,
    savingMenuItem: saveMenuItem.isPending,
    deleteMenuItem: deleteMenuItem.mutateAsync,
    deletingMenuItem: deleteMenuItem.isPending,
  };
}

/** Đánh giá về quán của Chủ quán (lọc "chưa phản hồi"), kèm gửi / sửa / xoá phản hồi. */
export function useOwnerReviews(shopId: string | undefined, unrepliedOnly: boolean) {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: queryKeys.merchant.reviews(shopId ?? "", unrepliedOnly),
    queryFn: ({ pageParam, signal }) =>
      merchantApi.getShopReviews(
        shopId as string,
        { unreplied: unrepliedOnly || undefined, cursor: pageParam, limit: 10 },
        signal
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: Boolean(shopId),
  });
  const reviews = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );
  const unrepliedCount = query.data?.pages[0]?.unrepliedCount ?? 0;

  // Phản hồi hiện ở trang quán và ảnh hưởng số "chưa phản hồi" trên thống kê.
  const invalidate = useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.merchant.reviewsAll }),
        client.invalidateQueries({ queryKey: ["merchant", "insights"] }),
        client.invalidateQueries({ queryKey: queryKeys.reviews.all }),
        client.invalidateQueries({ queryKey: queryKeys.shops.all }),
      ]),
    [client]
  );

  const reply = useMutation({
    mutationFn: ({ reviewId, content }: { reviewId: string; content: string }) =>
      merchantApi.replyToReview(reviewId, content.trim()),
    onSuccess: invalidate,
  });
  const removeReply = useMutation({
    mutationFn: (reviewId: string) => merchantApi.deleteReviewReply(reviewId),
    onSuccess: invalidate,
  });

  return {
    reviews,
    unrepliedCount,
    loading: Boolean(shopId) && query.isPending,
    error: query.isError,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
    reply: reply.mutateAsync,
    replying: reply.isPending,
    removeReply: removeReply.mutateAsync,
    removingReply: removeReply.isPending,
  };
}

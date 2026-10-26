import { useCallback, useMemo } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { reviewsApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { CursorPage, UpdateReviewPayload } from "../types/api.types";
import { usePullToRefresh } from "./usePullToRefresh";

/** Gộp các trang `CursorPage` của useInfiniteQuery thành một mảng. */
function flattenPages<T>(pages?: CursorPage<T>[]): T[] {
  return pages?.flatMap((page) => page.items) ?? [];
}

const nextCursorOf = <T,>(page: CursorPage<T>) => page.nextCursor ?? undefined;

/** Đánh giá công khai của một quán, tải thêm theo trang. */
export function useShopReviews(shopId: string | undefined) {
  const query = useInfiniteQuery({
    queryKey: queryKeys.reviews.shop(shopId ?? ""),
    queryFn: ({ pageParam, signal }) =>
      reviewsApi.getShopReviews(shopId as string, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursorOf,
    enabled: Boolean(shopId),
  });
  const reviews = useMemo(() => flattenPages(query.data?.pages), [query.data]);

  return {
    reviews,
    loading: Boolean(shopId) && query.isPending,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
  };
}

/** Đánh giá của chính người dùng (kể cả bài đang bị ẩn). */
export function useMyReviews() {
  const query = useInfiniteQuery({
    queryKey: queryKeys.reviews.mine,
    queryFn: ({ pageParam, signal }) => reviewsApi.getMyReviews(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursorOf,
  });
  const reviews = useMemo(() => flattenPages(query.data?.pages), [query.data]);
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  return {
    reviews,
    loading: query.isPending,
    refreshing,
    refresh: onRefresh,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
  };
}

/**
 * Sửa / xoá / báo cáo đánh giá. Điểm quán đổi theo nên làm mới cả danh sách review
 * lẫn dữ liệu quán (chi tiết, danh sách gần đây). Các hàm throw khi lỗi để màn hình báo lỗi.
 */
export function useReviewMutations() {
  const client = useQueryClient();
  const invalidate = useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.reviews.all }),
        client.invalidateQueries({ queryKey: queryKeys.shops.all }),
      ]),
    [client]
  );

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateReviewPayload }) =>
      reviewsApi.updateReview(id, payload),
    onSuccess: invalidate,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => reviewsApi.deleteReview(id),
    onSuccess: invalidate,
  });
  const reportMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      reviewsApi.reportReview(id, reason),
    onSuccess: invalidate,
  });

  const { mutateAsync: update } = updateMutation;
  const { mutateAsync: remove } = deleteMutation;
  const { mutateAsync: report } = reportMutation;

  return {
    updateReview: useCallback(
      (id: string, payload: UpdateReviewPayload) => update({ id, payload }),
      [update]
    ),
    deleteReview: remove,
    /** Trả về `true` nếu bài bị ẩn ngay vì đủ số báo cáo. */
    reportReview: useCallback(
      async (id: string, reason: string) => (await report({ id, reason })).autoHidden,
      [report]
    ),
    updating: updateMutation.isPending,
    deleting: deleteMutation.isPending,
    reporting: reportMutation.isPending,
  };
}

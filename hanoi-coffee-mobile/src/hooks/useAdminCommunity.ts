import { useCallback, useMemo, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminApi, AdminUserFilters, reviewsApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import {
  AccountStatusFilter,
  CursorPage,
  ReviewStatus,
  UserRole,
} from "../types/api.types";
import { useDebounce } from "./useDebounce";
import { usePullToRefresh } from "./usePullToRefresh";

const nextCursorOf = <T,>(page: CursorPage<T>) => page.nextCursor ?? undefined;

/**
 * Custom Hook: Quản lý người dùng của Admin (tìm, lọc vai trò/trạng thái, khoá, đổi vai trò).
 * Ô tìm kiếm được debounce để không gọi API mỗi lần gõ phím.
 */
export function useAdminUsers() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | "ALL">("ALL");
  const [status, setStatus] = useState<AccountStatusFilter | "ALL">("ALL");
  const debouncedSearch = useDebounce(search);

  const filters = useMemo<AdminUserFilters>(
    () => ({
      q: debouncedSearch.trim() || undefined,
      role: role === "ALL" ? undefined : role,
      status: status === "ALL" ? undefined : status,
    }),
    [debouncedSearch, role, status]
  );

  const query = useInfiniteQuery({
    queryKey: queryKeys.admin.users(filters),
    queryFn: ({ pageParam, signal }) => adminApi.listUsers(filters, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursorOf,
  });
  const users = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const invalidate = useCallback(
    () => client.invalidateQueries({ queryKey: queryKeys.admin.usersAll }),
    [client]
  );
  const activeMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.setUserActive(id, isActive),
    onSuccess: invalidate,
  });
  const roleMutation = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: UserRole }) =>
      adminApi.setUserRole(id, nextRole),
    onSuccess: invalidate,
  });
  const { mutateAsync: setActive } = activeMutation;
  const { mutateAsync: setUserRole } = roleMutation;

  return {
    users,
    search,
    setSearch,
    role,
    setRole,
    status,
    setStatus,
    loading: query.isPending,
    refreshing,
    refresh: onRefresh,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
    setUserActive: useCallback(
      (id: string, isActive: boolean) => setActive({ id, isActive }),
      [setActive]
    ),
    changeUserRole: useCallback(
      (id: string, nextRole: UserRole) => setUserRole({ id, nextRole }),
      [setUserRole]
    ),
    updating: activeMutation.isPending || roleMutation.isPending,
  };
}

/** Custom Hook: Đánh giá bị người dùng báo cáo, để Admin ẩn / khôi phục. */
export function useReportedReviews() {
  const client = useQueryClient();
  const [status, setStatus] = useState<ReviewStatus | "ALL">("ALL");
  const statusParam = status === "ALL" ? undefined : status;

  const query = useInfiniteQuery({
    queryKey: queryKeys.admin.reportedReviews(statusParam),
    queryFn: ({ pageParam, signal }) =>
      reviewsApi.getReportedReviews(statusParam, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursorOf,
  });
  const reviews = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  // Ẩn/khôi phục làm điểm quán thay đổi.
  const statusMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: ReviewStatus }) =>
      reviewsApi.setReviewStatus(id, next),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.admin.reportedReviewsAll }),
        client.invalidateQueries({ queryKey: queryKeys.reviews.all }),
        client.invalidateQueries({ queryKey: queryKeys.shops.all }),
      ]),
  });
  const { mutateAsync } = statusMutation;

  return {
    reviews,
    status,
    setStatus,
    loading: query.isPending,
    refreshing,
    refresh: onRefresh,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
    setReviewStatus: useCallback(
      (id: string, next: ReviewStatus) => mutateAsync({ id, next }),
      [mutateAsync]
    ),
    updating: statusMutation.isPending,
  };
}

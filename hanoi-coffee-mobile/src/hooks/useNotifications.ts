import { useMemo } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { notificationsApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { useAuth } from "../context/AuthContext";
import { usePullToRefresh } from "./usePullToRefresh";

/** Số thông báo chưa đọc (badge của chuông); tự làm mới mỗi phút khi đã đăng nhập. */
export function useUnreadNotificationCount() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: queryKeys.notifications.unread,
    queryFn: ({ signal }) => notificationsApi.unreadCount(signal),
    enabled: Boolean(user),
    refetchInterval: 60_000,
  });
  return query.data ?? 0;
}

/** Hộp thư thông báo, mới nhất trước, tải thêm theo trang. */
export function useNotificationInbox() {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: queryKeys.notifications.list,
    queryFn: ({ pageParam, signal }) => notificationsApi.list(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const notifications = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const readMutation = useMutation({
    mutationFn: (ids?: string[]) => notificationsApi.markRead(ids),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.notifications.all }),
  });

  return {
    notifications,
    loading: query.isPending,
    refreshing,
    refresh: onRefresh,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
    markRead: readMutation.mutate,
    markingAll: readMutation.isPending && readMutation.variables === undefined,
  };
}

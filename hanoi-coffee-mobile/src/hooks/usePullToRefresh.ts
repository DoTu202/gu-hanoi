import { useCallback, useState } from "react";

/**
 * Custom Hook: Trạng thái cho `RefreshControl`.
 * Chỉ hiện spinner khi người dùng chủ động kéo để tải lại, không hiện khi TanStack Query refetch ngầm.
 */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  return { refreshing, onRefresh };
}

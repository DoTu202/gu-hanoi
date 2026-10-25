import { useCallback, useEffect, useState } from "react";

/**
 * Custom Hook: Chuẩn hóa cặp trạng thái `loading` (lần tải đầu) / `refreshing` (pull-to-refresh).
 * Tự gọi `fetchFn` khi mount và mỗi khi `fetchFn` đổi identity (tức deps của useCallback đổi).
 * `fetchFn` tự xử lý lỗi; hook chỉ đảm bảo tắt cờ loading trong mọi trường hợp.
 */
export function useRefreshable(fetchFn: () => Promise<void>) {
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const reload = useCallback(async () => {
    try {
      await fetchFn();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchFn]);

  useEffect(() => {
    reload();
  }, [reload]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    reload();
  }, [reload]);

  return { loading, refreshing, refresh, reload };
}

import { QueryClient } from "@tanstack/react-query";

/**
 * QueryClient dùng chung cho toàn app (cache dữ liệu server).
 * - `staleTime` 30s: chuyển tab qua lại không gọi lại API ngay.
 * - Retry 1 lần cho query; mutation không retry để tránh gửi trùng (duyệt phiếu, gửi review…).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
    mutations: {
      retry: 0,
    },
  },
});

/** Query key theo domain, để invalidate có chủ đích. */
export const queryKeys = {
  bookmarks: ["bookmarks", "me"] as const,
};

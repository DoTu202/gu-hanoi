import { QueryClient } from "@tanstack/react-query";
import type { AdminUserFilters, NearbyShopsParams } from "./endpoints";
import type { ModerationStatus, ReviewStatus } from "../types/api.types";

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

/**
 * Query key theo domain. Phần tử đầu là domain để invalidate cả nhóm,
 * vd. `invalidateQueries({ queryKey: queryKeys.admin.all })`.
 */
export const queryKeys = {
  bookmarks: ["bookmarks", "me"] as const,
  shops: {
    all: ["shops"] as const,
    nearby: (params: NearbyShopsParams) => ["shops", "nearby", params] as const,
    detail: (slug: string) => ["shops", "detail", slug] as const,
  },
  merchant: {
    all: ["merchant"] as const,
    shops: ["merchant", "shops"] as const,
    requests: ["merchant", "requests"] as const,
    insights: (shopId: string, range: string) =>
      ["merchant", "insights", shopId, range] as const,
    reviewsAll: ["merchant", "reviews"] as const,
    reviews: (shopId: string, unreplied: boolean) =>
      ["merchant", "reviews", shopId, unreplied] as const,
  },
  admin: {
    all: ["admin"] as const,
    catalog: ["admin", "catalog"] as const,
    catalogSearch: (keyword: string) => ["admin", "catalog", keyword.trim()] as const,
    moderation: ["admin", "moderation"] as const,
    moderationQueue: (status: ModerationStatus) => ["admin", "moderation", status] as const,
    auditLogs: (requestId: string) => ["admin", "moderation", "audit", requestId] as const,
    users: (filters: AdminUserFilters) => ["admin", "users", filters] as const,
    usersAll: ["admin", "users"] as const,
    reportedReviewsAll: ["admin", "reported-reviews"] as const,
    reportedReviews: (status: ReviewStatus | undefined) =>
      ["admin", "reported-reviews", status ?? "ALL"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: ["notifications", "list"] as const,
    unread: ["notifications", "unread"] as const,
  },
  reviews: {
    all: ["reviews"] as const,
    shop: (shopId: string) => ["reviews", "shop", shopId] as const,
    mine: ["reviews", "me"] as const,
  },
  chat: {
    conversations: ["chat", "conversations"] as const,
    conversation: (shopKey: string) => ["chat", "conversation", shopKey] as const,
    ownerInbox: ["chat", "owner-inbox"] as const,
  },
};

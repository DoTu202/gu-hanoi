import { apiClient } from "../client";
import { CursorPage, NotificationItem } from "../../types/api.types";

export const notificationsApi = {
  async list(cursor?: string, signal?: AbortSignal): Promise<CursorPage<NotificationItem>> {
    const res = await apiClient.get<CursorPage<NotificationItem>>("/notifications", {
      params: { limit: 20, cursor },
      signal,
    });
    return res.data;
  },

  async unreadCount(signal?: AbortSignal): Promise<number> {
    const res = await apiClient.get<{ count: number }>("/notifications/unread-count", {
      signal,
    });
    return res.data.count;
  },

  /** Không truyền `ids` thì đánh dấu đã đọc toàn bộ. */
  async markRead(ids?: string[]): Promise<number> {
    const res = await apiClient.post<{ updated: number }>("/notifications/read", { ids });
    return res.data.updated;
  },
};

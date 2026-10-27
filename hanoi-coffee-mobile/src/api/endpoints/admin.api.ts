import { apiClient } from "../client";
import { ApiMessageBody, unwrapList } from "../unwrap";
import {
  AccountStatusFilter,
  AdminUserItem,
  CursorPage,
  ModerationAuditLogItem,
  UserRole,
  AdminCatalogShopItem,
  AdminDirectCreateShopPayload,
  ApproveModerationPayload,
  ModerationRequestItem,
  ModerationStatus,
  ShopStatus,
} from "../../types/api.types";

export interface AdminUserFilters {
  q?: string;
  role?: UserRole;
  status?: AccountStatusFilter;
}

export const adminApi = {
  /** Tìm trong danh mục quán; Chủ quán cũng dùng endpoint này để tìm quán cần claim. */
  async searchShops(
    keyword: string = "",
    signal?: AbortSignal
  ): Promise<AdminCatalogShopItem[]> {
    const res = await apiClient.get("/admin/shops", {
      params: { q: keyword.trim() || undefined },
      signal,
    });
    return unwrapList<AdminCatalogShopItem>(res.data);
  },

  async updateShopStatus(
    shopId: string,
    status: ShopStatus
  ): Promise<ApiMessageBody> {
    const res = await apiClient.patch(`/admin/shops/${shopId}/status`, {
      status,
    });
    return res.data;
  },

  async createShop(
    payload: AdminDirectCreateShopPayload
  ): Promise<ApiMessageBody> {
    const res = await apiClient.post("/admin/shops", payload);
    return res.data;
  },

  async getModerationRequests(
    status: ModerationStatus,
    signal?: AbortSignal
  ): Promise<ModerationRequestItem[]> {
    const res = await apiClient.get("/admin/moderation-requests", {
      params: { status },
      signal,
    });
    return unwrapList<ModerationRequestItem>(res.data);
  },

  async approveRequest(
    requestId: string,
    payload: ApproveModerationPayload
  ): Promise<ApiMessageBody> {
    const res = await apiClient.post(
      `/admin/moderation-requests/${requestId}/approve`,
      payload
    );
    return res.data;
  },

  async requestRevision(
    requestId: string,
    revisionReason: string
  ): Promise<ApiMessageBody> {
    const res = await apiClient.post(
      `/admin/moderation-requests/${requestId}/request-revision`,
      { revisionReason }
    );
    return res.data;
  },

  async getAuditLogs(
    requestId: string,
    signal?: AbortSignal
  ): Promise<ModerationAuditLogItem[]> {
    const res = await apiClient.get<ModerationAuditLogItem[]>(
      `/admin/moderation-requests/${requestId}/audit-logs`,
      { signal }
    );
    return res.data;
  },

  async listUsers(
    filters: AdminUserFilters,
    cursor?: string,
    signal?: AbortSignal
  ): Promise<CursorPage<AdminUserItem>> {
    const res = await apiClient.get<CursorPage<AdminUserItem>>("/admin/users", {
      params: {
        q: filters.q?.trim() || undefined,
        role: filters.role,
        status: filters.status,
        limit: 20,
        cursor,
      },
      signal,
    });
    return res.data;
  },

  async setUserActive(userId: string, isActive: boolean): Promise<AdminUserItem> {
    const res = await apiClient.patch<AdminUserItem>(`/admin/users/${userId}/status`, {
      isActive,
    });
    return res.data;
  },

  async setUserRole(userId: string, role: UserRole): Promise<AdminUserItem> {
    const res = await apiClient.patch<AdminUserItem>(`/admin/users/${userId}/role`, {
      role,
    });
    return res.data;
  },

  async rejectRequest(
    requestId: string,
    rejectionReason: string
  ): Promise<ApiMessageBody> {
    const res = await apiClient.post(
      `/admin/moderation-requests/${requestId}/reject`,
      { rejectionReason }
    );
    return res.data;
  },
};

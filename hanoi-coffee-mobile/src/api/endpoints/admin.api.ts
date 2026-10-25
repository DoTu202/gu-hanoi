import { apiClient } from "../client";
import { ApiMessageBody, unwrapList } from "../unwrap";
import {
  AdminCatalogShopItem,
  AdminDirectCreateShopPayload,
  ApproveModerationPayload,
  ModerationRequestItem,
  ModerationStatus,
  ShopStatus,
} from "../../types/api.types";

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

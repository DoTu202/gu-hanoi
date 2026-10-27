import { apiClient } from "../client";
import { ApiMessageBody, unwrapList } from "../unwrap";
import {
  ExperienceReviewItem,
  InsightsRange,
  MenuItemPayload,
  ShopInsights,
  ModerationRequestItem,
  OwnedShopItem,
  OwnerQuickUpdatePayload,
  OwnerReviewsPage,
  ShopMenuItem,
  SubmitNewShopPayload,
  UpdateShopInfoPayload,
} from "../../types/api.types";

export const merchantApi = {
  async getMyShops(signal?: AbortSignal): Promise<OwnedShopItem[]> {
    const res = await apiClient.get("/merchant/my-shops", { signal });
    return unwrapList<OwnedShopItem>(res.data);
  },

  async getMyRequests(signal?: AbortSignal): Promise<ModerationRequestItem[]> {
    const res = await apiClient.get("/merchant/my-requests", { signal });
    return unwrapList<ModerationRequestItem>(res.data);
  },

  async submitNewShop(payload: SubmitNewShopPayload): Promise<ApiMessageBody> {
    const res = await apiClient.post("/merchant/submissions", payload);
    return res.data;
  },

  async requestShopUpdate(
    shopId: string,
    payload: UpdateShopInfoPayload
  ): Promise<ApiMessageBody> {
    const res = await apiClient.patch(
      `/merchant/shops/${shopId}/update-request`,
      payload
    );
    return res.data;
  },

  /**
   * Sửa và gửi lại một đơn Admin yêu cầu bổ sung (NEEDS_REVISION). Payload có dạng
   * tuỳ loại đơn (đăng quán mới / claim / cập nhật) và được backend kiểm tra theo loại.
   */
  async resubmitRequest(
    requestId: string,
    payload: Record<string, unknown>
  ): Promise<ModerationRequestItem> {
    const res = await apiClient.patch<ModerationRequestItem>(
      `/merchant/requests/${requestId}`,
      payload
    );
    return res.data;
  },

  /** Rút đơn đang chờ duyệt hoặc đang cần bổ sung. */
  async cancelRequest(requestId: string): Promise<ModerationRequestItem> {
    const res = await apiClient.post<ModerationRequestItem>(
      `/merchant/requests/${requestId}/cancel`
    );
    return res.data;
  },

  async getInsights(
    shopId: string,
    range: InsightsRange,
    signal?: AbortSignal
  ): Promise<ShopInsights> {
    const res = await apiClient.get<ShopInsights>(`/merchant/shops/${shopId}/insights`, {
      params: { range },
      signal,
    });
    return res.data;
  },

  async claimShop(shopId: string, proofNote: string): Promise<ApiMessageBody> {
    const res = await apiClient.post(`/merchant/shops/${shopId}/claim`, {
      proofNote,
    });
    return res.data;
  },

  /** Sửa trực tiếp giờ, giá, Wi-Fi, gửi xe, thông báo, ảnh: áp dụng ngay, không cần duyệt. */
  async quickUpdateShop(shopId: string, payload: OwnerQuickUpdatePayload): Promise<OwnedShopItem> {
    const res = await apiClient.patch<OwnedShopItem>(`/merchant/shops/${shopId}`, payload);
    return res.data;
  },

  async createMenuItem(shopId: string, payload: MenuItemPayload): Promise<ShopMenuItem> {
    const res = await apiClient.post<ShopMenuItem>(`/merchant/shops/${shopId}/menu-items`, payload);
    return res.data;
  },

  async updateMenuItem(
    shopId: string,
    itemId: string,
    payload: Partial<MenuItemPayload>
  ): Promise<ShopMenuItem> {
    const res = await apiClient.patch<ShopMenuItem>(
      `/merchant/shops/${shopId}/menu-items/${itemId}`,
      payload
    );
    return res.data;
  },

  async deleteMenuItem(shopId: string, itemId: string): Promise<void> {
    await apiClient.delete(`/merchant/shops/${shopId}/menu-items/${itemId}`);
  },

  /** Tạm nghỉ đến `until` (ISO). Quán vẫn hiện trên bản đồ nhưng luôn tính là đang đóng. */
  async setTemporaryClosure(
    shopId: string,
    until: string,
    note?: string
  ): Promise<OwnedShopItem> {
    const res = await apiClient.put<OwnedShopItem>(`/merchant/shops/${shopId}/temporary-closure`, {
      until,
      ...(note ? { note } : {}),
    });
    return res.data;
  },

  async clearTemporaryClosure(shopId: string): Promise<OwnedShopItem> {
    const res = await apiClient.delete<OwnedShopItem>(`/merchant/shops/${shopId}/temporary-closure`);
    return res.data;
  },

  async getShopReviews(
    shopId: string,
    params: { unreplied?: boolean; cursor?: string; limit?: number },
    signal?: AbortSignal
  ): Promise<OwnerReviewsPage> {
    const res = await apiClient.get<OwnerReviewsPage>(`/merchant/shops/${shopId}/reviews`, {
      params,
      signal,
    });
    return res.data;
  },

  /** Gửi hoặc sửa phản hồi công khai cho một đánh giá. */
  async replyToReview(reviewId: string, content: string): Promise<ExperienceReviewItem> {
    const res = await apiClient.put<ExperienceReviewItem>(`/merchant/reviews/${reviewId}/reply`, {
      content,
    });
    return res.data;
  },

  async deleteReviewReply(reviewId: string): Promise<ExperienceReviewItem> {
    const res = await apiClient.delete<ExperienceReviewItem>(`/merchant/reviews/${reviewId}/reply`);
    return res.data;
  },
};

import { apiClient } from "../client";
import { ApiMessageBody, unwrapList } from "../unwrap";
import {
  InsightsRange,
  ShopInsights,
  ModerationRequestItem,
  OwnedShopItem,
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
};

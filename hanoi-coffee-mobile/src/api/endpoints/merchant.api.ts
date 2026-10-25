import { apiClient } from "../client";
import { ApiMessageBody, unwrapList } from "../unwrap";
import {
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

  async claimShop(shopId: string, proofNote: string): Promise<ApiMessageBody> {
    const res = await apiClient.post(`/merchant/shops/${shopId}/claim`, {
      proofNote,
    });
    return res.data;
  },
};

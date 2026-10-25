import { apiClient } from "../client";
import { ApiMessageBody } from "../unwrap";
import { NearbyShopsResponse, ShopDetailData } from "../../types/api.types";

export interface NearbyShopsParams {
  lat: number;
  lng: number;
  radiusMeters?: number;
  keyword?: string;
  styleCode?: string;
  needsWorkTable?: boolean;
  openNow?: boolean;
  hasCarParking?: boolean;
  isPetFriendly?: boolean;
}

export interface CreateReviewPayload {
  drinkRating: number;
  serviceRating: number;
  spaceRating: number;
  reviewMarkdown: string;
  visitPurpose: string;
  userLat?: number;
  userLng?: number;
}

export interface CreateReviewResponse extends ApiMessageBody {
  updatedShopMetrics?: { isVerifiedVisit?: boolean };
}

export type ShopInteractionType = "READ_MARKDOWN" | "GET_DIRECTIONS" | "VIEW_MARKER";

export interface ShopInteractionExtra {
  dwellTimeSec?: number;
  userLat?: number;
  userLng?: number;
}

export const shopsApi = {
  async getNearby(params: NearbyShopsParams): Promise<NearbyShopsResponse> {
    const res = await apiClient.get<NearbyShopsResponse>("/shops/nearby", {
      params,
    });
    return res.data;
  },

  async getDetail(slug: string): Promise<ShopDetailData> {
    const res = await apiClient.get<ShopDetailData>(`/shops/${slug}`);
    return res.data;
  },

  async createReview(
    shopId: string,
    payload: CreateReviewPayload
  ): Promise<CreateReviewResponse> {
    const res = await apiClient.post(`/shops/${shopId}/reviews`, payload);
    return res.data;
  },

  /** Ghi nhận tương tác cho hệ thống xếp hạng; lỗi được bỏ qua (fire-and-forget). */
  trackInteraction(
    shopId: string,
    interactionType: ShopInteractionType,
    extra: ShopInteractionExtra = {}
  ): void {
    apiClient
      .post(`/shops/${shopId}/interactions`, { interactionType, ...extra })
      .catch(() => {});
  },
};

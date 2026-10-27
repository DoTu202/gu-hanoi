import { apiClient } from "../client";
import { ApiMessageBody } from "../unwrap";
import {
  BookmarkedShopEntry,
  NearbyShopsResponse,
  ShopDetailData,
} from "../../types/api.types";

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
  /** Xếp hạng theo Hồ sơ Gu; cần đăng nhập, khách vãng lai nhận kết quả thường. */
  personalized?: boolean;
}

export interface CreateReviewPayload {
  drinkRating: number;
  serviceRating: number;
  spaceRating: number;
  reviewMarkdown: string;
  visitPurpose: string;
  photos?: string[];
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
  async getNearby(
    params: NearbyShopsParams,
    signal?: AbortSignal
  ): Promise<NearbyShopsResponse> {
    const res = await apiClient.get<NearbyShopsResponse>("/shops/nearby", {
      params,
      signal,
    });
    return res.data;
  },

  async getDetail(slug: string, signal?: AbortSignal): Promise<ShopDetailData> {
    const res = await apiClient.get<ShopDetailData>(`/shops/${slug}`, { signal });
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

  async getMyBookmarks(signal?: AbortSignal): Promise<BookmarkedShopEntry[]> {
    const res = await apiClient.get<{ count: number; items: BookmarkedShopEntry[] }>(
      "/shops/bookmarks/me",
      { signal }
    );
    return res.data.items || [];
  },

  /** Bật/tắt lưu quán; trả về trạng thái mới (`true` = đã lưu). */
  async toggleBookmark(shopId: string): Promise<boolean> {
    const res = await apiClient.post<{ bookmarked: boolean; message: string }>(
      `/shops/${shopId}/bookmark`
    );
    return res.data.bookmarked;
  },
};

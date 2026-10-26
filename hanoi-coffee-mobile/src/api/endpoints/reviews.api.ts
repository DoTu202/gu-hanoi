import { apiClient } from "../client";
import {
  CursorPage,
  ExperienceReviewItem,
  MyReviewItem,
  ReportedReviewItem,
  ReviewMutationResponse,
  ReviewStatus,
  UpdateReviewPayload,
} from "../../types/api.types";

export const REVIEWS_PAGE_SIZE = 10;

export interface ReportReviewResponse {
  reported: boolean;
  reviewId: string;
  autoHidden: boolean;
}

export const reviewsApi = {
  /** Đánh giá công khai của một quán, mới nhất trước. */
  async getShopReviews(
    shopId: string,
    cursor?: string,
    signal?: AbortSignal
  ): Promise<CursorPage<ExperienceReviewItem>> {
    const res = await apiClient.get<CursorPage<ExperienceReviewItem>>(
      `/shops/${shopId}/reviews`,
      { params: { limit: REVIEWS_PAGE_SIZE, cursor }, signal }
    );
    return res.data;
  },

  /** Đánh giá của chính mình, gồm cả bài đang bị ẩn (kèm `status`). */
  async getMyReviews(
    cursor?: string,
    signal?: AbortSignal
  ): Promise<CursorPage<MyReviewItem>> {
    const res = await apiClient.get<CursorPage<MyReviewItem>>("/reviews/me", {
      params: { limit: REVIEWS_PAGE_SIZE, cursor },
      signal,
    });
    return res.data;
  },

  async updateReview(
    reviewId: string,
    payload: UpdateReviewPayload
  ): Promise<ReviewMutationResponse> {
    const res = await apiClient.patch<ReviewMutationResponse>(
      `/reviews/${reviewId}`,
      payload
    );
    return res.data;
  },

  async deleteReview(reviewId: string): Promise<void> {
    await apiClient.delete(`/reviews/${reviewId}`);
  },

  async reportReview(reviewId: string, reason: string): Promise<ReportReviewResponse> {
    const res = await apiClient.post<ReportReviewResponse>(
      `/reviews/${reviewId}/report`,
      { reason }
    );
    return res.data;
  },

  // ---- Admin ----

  async getReportedReviews(
    status: ReviewStatus | undefined,
    cursor?: string,
    signal?: AbortSignal
  ): Promise<CursorPage<ReportedReviewItem>> {
    const res = await apiClient.get<CursorPage<ReportedReviewItem>>(
      "/admin/reviews/reported",
      { params: { status, limit: REVIEWS_PAGE_SIZE, cursor }, signal }
    );
    return res.data;
  },

  async setReviewStatus(reviewId: string, status: ReviewStatus): Promise<void> {
    await apiClient.patch(`/admin/reviews/${reviewId}/status`, { status });
  },
};

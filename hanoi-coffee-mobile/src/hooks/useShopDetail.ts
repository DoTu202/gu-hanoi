import { useCallback, useEffect, useState } from "react";
import { shopsApi } from "../api/endpoints";
import { ShopDetailData } from "../types/api.types";
import { getCurrentCoords } from "../utils/location";

export interface ReviewScores {
  drinkRating: string;
  serviceRating: string;
  spaceRating: string;
  reviewText: string;
}

/**
 * Custom Hook: Dữ liệu màn Chi tiết quán (dùng chung cho cả 3 role).
 * - Tải chi tiết theo `slug` và ghi nhận lượt đọc bài review.
 * - `submitReview` kèm GPS (nếu được cấp quyền) để backend xác thực lượt ghé (≤150m).
 */
export function useShopDetail(slug: string | undefined) {
  const [shop, setShop] = useState<ShopDetailData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  const fetchDetail = useCallback(async () => {
    if (!slug) {
      setError(true);
      setLoading(false);
      return;
    }
    try {
      const data = await shopsApi.getDetail(slug);
      setShop(data);
      setError(false);
      if (data?.id) shopsApi.trackInteraction(data.id, "READ_MARKDOWN", { dwellTimeSec: 30 });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const trackDirections = useCallback(() => {
    if (shop) shopsApi.trackInteraction(shop.id, "GET_DIRECTIONS");
  }, [shop]);

  /** Gửi đánh giá; trả về `true` nếu được gắn huy hiệu xác thực GPS. Throw khi lỗi. */
  const submitReview = useCallback(
    async (scores: ReviewScores): Promise<boolean> => {
      if (!shop) return false;
      setSubmittingReview(true);
      try {
        const coords = await getCurrentCoords();
        const body = await shopsApi.createReview(shop.id, {
          drinkRating: Number(scores.drinkRating) || 9.0,
          serviceRating: Number(scores.serviceRating) || 9.0,
          spaceRating: Number(scores.spaceRating) || 9.0,
          reviewMarkdown: scores.reviewText.trim(),
          visitPurpose: "WORK_STUDY",
          userLat: coords?.lat,
          userLng: coords?.lng,
        });
        await fetchDetail();
        return Boolean(body?.updatedShopMetrics?.isVerifiedVisit);
      } finally {
        setSubmittingReview(false);
      }
    },
    [shop, fetchDetail]
  );

  return { shop, loading, error, submittingReview, submitReview, trackDirections };
}

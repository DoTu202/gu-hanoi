import { useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { shopsApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { getCurrentCoords } from "../utils/location";

export interface ReviewScores {
  drinkRating: string;
  serviceRating: string;
  spaceRating: string;
  reviewText: string;
  photos: string[];
}

/**
 * Custom Hook: Dữ liệu màn Chi tiết quán (dùng chung cho cả 3 role).
 * - Tải chi tiết theo `slug` (cache theo slug) và ghi nhận một lượt đọc bài review mỗi lần mở quán.
 * - `submitReview` kèm GPS (nếu được cấp quyền) để backend xác thực lượt ghé (≤150m).
 */
export function useShopDetail(slug: string | undefined) {
  const client = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.shops.detail(slug ?? ""),
    queryFn: ({ signal }) => shopsApi.getDetail(slug as string, signal),
    enabled: Boolean(slug),
  });
  const shop = query.data ?? null;
  const shopId = shop?.id;

  // Ghi nhận lượt đọc một lần cho mỗi quán được mở (không lặp lại khi refetch nền).
  useEffect(() => {
    if (shopId) shopsApi.trackInteraction(shopId, "READ_MARKDOWN", { dwellTimeSec: 30 });
  }, [shopId]);

  const reviewMutation = useMutation({
    mutationFn: async ({ shopId: id, scores }: { shopId: string; scores: ReviewScores }) => {
      const coords = await getCurrentCoords();
      return shopsApi.createReview(id, {
        drinkRating: Number(scores.drinkRating) || 9.0,
        serviceRating: Number(scores.serviceRating) || 9.0,
        spaceRating: Number(scores.spaceRating) || 9.0,
        reviewMarkdown: scores.reviewText.trim(),
        photos: scores.photos,
        visitPurpose: "WORK_STUDY",
        userLat: coords?.lat,
        userLng: coords?.lng,
      });
    },
    onSuccess: () =>
      // Điểm trải nghiệm thay đổi: làm mới chi tiết quán, danh sách quán và danh sách review.
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.shops.all }),
        client.invalidateQueries({ queryKey: queryKeys.reviews.all }),
      ]),
  });

  const trackDirections = useCallback(() => {
    if (shopId) shopsApi.trackInteraction(shopId, "GET_DIRECTIONS");
  }, [shopId]);

  /** Gửi đánh giá; trả về `true` nếu được gắn huy hiệu xác thực GPS. Throw khi lỗi. */
  const { mutateAsync } = reviewMutation;
  const submitReview = useCallback(
    async (scores: ReviewScores): Promise<boolean> => {
      if (!shopId) return false;
      const body = await mutateAsync({ shopId, scores });
      return Boolean(body?.updatedShopMetrics?.isVerifiedVisit);
    },
    [shopId, mutateAsync]
  );

  return {
    shop,
    loading: Boolean(slug) && query.isPending,
    error: query.isError,
    submittingReview: reviewMutation.isPending,
    submitReview,
    trackDirections,
  };
}

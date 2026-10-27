import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { merchantApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { InsightsRange } from "../types/api.types";

/** Custom Hook: Thống kê 7/30 ngày của quán đang chọn trên dashboard Chủ quán. */
export function useShopInsights(shopId: string | undefined) {
  const [range, setRange] = useState<InsightsRange>("7d");
  const query = useQuery({
    queryKey: queryKeys.merchant.insights(shopId ?? "", range),
    queryFn: ({ signal }) => merchantApi.getInsights(shopId as string, range, signal),
    enabled: Boolean(shopId),
    placeholderData: keepPreviousData,
  });

  return {
    insights: query.data ?? null,
    range,
    setRange,
    loading: query.isPending && Boolean(shopId),
    error: query.isError,
  };
}

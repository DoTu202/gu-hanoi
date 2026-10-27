import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { shopsApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { useAuth } from "../context/AuthContext";
import { BookmarkedShopEntry } from "../types/api.types";

/** Danh sách quán đã lưu của người dùng hiện tại (chỉ tải khi đã đăng nhập). */
export function useBookmarks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.bookmarks,
    queryFn: ({ signal }) => shopsApi.getMyBookmarks(signal),
    enabled: Boolean(user),
  });
}

/**
 * Quán `shopId` có đang được lưu không. Dùng `select` để component chỉ render lại
 * khi đúng giá trị boolean này đổi, không phải mỗi khi danh sách bookmark đổi.
 */
export function useIsBookmarked(shopId: string): boolean {
  const { user } = useAuth();
  const select = useCallback(
    (entries: BookmarkedShopEntry[]) => entries.some((e) => e.shop.id === shopId),
    [shopId]
  );
  const { data } = useQuery({
    queryKey: queryKeys.bookmarks,
    queryFn: ({ signal }) => shopsApi.getMyBookmarks(signal),
    enabled: Boolean(user),
    select,
  });
  return data ?? false;
}

export interface ToggleBookmarkVariables {
  shopId: string;
  /** Trạng thái trước khi bấm, để UI hiển thị lạc quan trạng thái ngược lại. */
  currentlySaved: boolean;
}

/**
 * Mutation lưu/bỏ lưu quán.
 * - Bỏ lưu: xoá lạc quan khỏi cache ngay (danh sách Đã lưu cập nhật tức thì), hoàn tác nếu lỗi.
 * - Lưu mới: chưa có đủ dữ liệu quán để chèn vào cache, nên UI dùng `variables` để hiển thị
 *   lạc quan; mutation giữ trạng thái pending cho tới khi refetch xong để không bị nháy.
 */
export function useToggleBookmark() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({ shopId }: ToggleBookmarkVariables) => shopsApi.toggleBookmark(shopId),
    onMutate: async ({ shopId, currentlySaved }) => {
      await client.cancelQueries({ queryKey: queryKeys.bookmarks });
      const previous = client.getQueryData<BookmarkedShopEntry[]>(queryKeys.bookmarks);
      if (currentlySaved && previous) {
        client.setQueryData<BookmarkedShopEntry[]>(
          queryKeys.bookmarks,
          previous.filter((e) => e.shop.id !== shopId)
        );
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) {
        client.setQueryData(queryKeys.bookmarks, context.previous);
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.bookmarks }),
  });
}

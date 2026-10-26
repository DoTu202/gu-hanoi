import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chatApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { OwnerInboxConversationItem } from "../types/api.types";
import { usePullToRefresh } from "./usePullToRefresh";

export interface CustomerInquiryThread {
  id: string;
  isRealBackendThread?: boolean;
  customerName: string;
  shopName?: string;
  timeAgo: string;
  topicTag: string;
  customerMessage: string;
  ownerReply: string | null;
}

export type InboxFilterMode = "ALL" | "UNREPLIED" | "REPLIED";

export const OWNER_QUICK_REPLIES: Array<{
  shortLabel: string;
  fullText: string;
}> = [
  {
    shortLabel: "Còn bàn & ổ cắm tầng 2",
    fullText:
      "Dạ hiện tại tầng 2 của quán vẫn còn bàn trống yên tĩnh có ổ cắm điện bạn nhé!",
  },
  {
    shortLabel: "Chỉ dẫn đỗ Ô tô & Xe máy",
    fullText:
      "Dạ quán có chỗ đỗ xe máy miễn phí ngay mặt tiền và bãi gửi ô tô cách 40m ạ.",
  },
  {
    shortLabel: "Mở cửa tới 22:30 hôm nay",
    fullText:
      "Dạ hôm nay quán mở cửa xuyên suốt tới 22:30, mời bạn ghé thưởng thức mẻ Cold Brew mới nhé!",
  },
  {
    shortLabel: "Chào đón thú cưng (Pet)",
    fullText:
      "Dạ khu vực sân vườn thoáng mát của quán rất chào đón các bé thú cưng (Pet-Friendly) bạn nhé!",
  },
];

/** Chuyển một hội thoại từ backend thành thread hiển thị trong Hộp thư (hàm thuần, dễ test). */
export function mapConversationToThread(
  conv: OwnerInboxConversationItem
): CustomerInquiryThread {
  const messages = conv.messages || [];
  const lastUserMsg = [...messages].reverse().find((m) => m.senderRole === "USER");
  const lastOwnerMsg = [...messages].reverse().find((m) => m.senderRole === "SHOP_OWNER");
  const ownerRepliedLast =
    lastOwnerMsg &&
    (!lastUserMsg || new Date(lastOwnerMsg.createdAt) >= new Date(lastUserMsg.createdAt));

  return {
    id: conv.conversationId,
    isRealBackendThread: true,
    customerName: conv.customerName,
    shopName: conv.shopName,
    timeAgo: new Date(conv.lastMessageAt).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    topicTag: `Cơ sở: ${conv.shopName}`,
    customerMessage:
      lastUserMsg?.content ||
      conv.lastMessageText ||
      "Khách hàng vừa mở hội thoại trực tiếp với quán.",
    ownerReply: ownerRepliedLast ? lastOwnerMsg.content : null,
  };
}

/**
 * Custom Hook: Hộp thư Khách hàng (chat 2 chiều) của Chủ quán.
 * - Danh sách hội thoại lấy từ `/chat/owner-inbox` qua TanStack Query.
 * - Phản hồi hiển thị lạc quan (`localReplies`) ngay khi gửi, rồi đồng bộ lại với server.
 * - Nháp phản hồi giữ theo từng thread để không mất khi đổi bộ lọc.
 */
export function useOwnerInbox() {
  const client = useQueryClient();
  const [filterMode, setFilterMode] = useState<InboxFilterMode>("ALL");
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [localReplies, setLocalReplies] = useState<Record<string, string>>({});

  const query = useQuery({
    queryKey: queryKeys.chat.ownerInbox,
    queryFn: ({ signal }) => chatApi.getOwnerInbox(signal),
  });
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  const threads = useMemo<CustomerInquiryThread[]>(() => {
    return (query.data ?? []).map(mapConversationToThread).map((t) =>
      localReplies[t.id] !== undefined ? { ...t, ownerReply: localReplies[t.id] } : t
    );
  }, [query.data, localReplies]);

  const replyMutation = useMutation({
    mutationFn: ({ threadId, content }: { threadId: string; content: string }) =>
      chatApi.replyOwnerInbox(threadId, content),
    onError: (err) => console.warn("Không thể lưu tin nhắn phản hồi lên server:", err),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.chat.ownerInbox }),
  });
  const { mutate: postReply } = replyMutation;

  const readMutation = useMutation({
    mutationFn: (threadId: string) => chatApi.markOwnerInboxRead(threadId),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.chat.ownerInbox }),
  });
  const { mutate: markRead } = readMutation;

  const setDraft = useCallback((threadId: string, text: string) => {
    setDraftReplies((prev) => ({ ...prev, [threadId]: text }));
  }, []);

  const toggleThread = useCallback(
    (threadId: string) => {
      setActiveThreadId((prev) => (prev === threadId ? null : threadId));
      // Mở một hội thoại còn tin chưa đọc thì báo server đặt lại bộ đếm.
      const hasUnread = query.data?.some(
        (conv) => conv.conversationId === threadId && conv.unreadByShop > 0
      );
      if (hasUnread) markRead(threadId);
    },
    [query.data, markRead]
  );

  const sendReply = useCallback(
    (threadId: string, text: string) => {
      const content = text.trim();
      if (!content) return;
      setLocalReplies((prev) => ({ ...prev, [threadId]: content }));
      setDraftReplies((prev) => ({ ...prev, [threadId]: "" }));
      postReply({ threadId, content });
    },
    [postReply]
  );

  const { unrepliedCount, repliedCount, filteredThreads } = useMemo(
    () => ({
      unrepliedCount: threads.filter((t) => !t.ownerReply).length,
      repliedCount: threads.filter((t) => Boolean(t.ownerReply)).length,
      filteredThreads: threads.filter((t) => {
        if (filterMode === "UNREPLIED") return !t.ownerReply;
        if (filterMode === "REPLIED") return Boolean(t.ownerReply);
        return true;
      }),
    }),
    [threads, filterMode]
  );

  return {
    threads,
    filteredThreads,
    unrepliedCount,
    repliedCount,
    filterMode,
    setFilterMode,
    activeThreadId,
    setActiveThreadId,
    toggleThread,
    draftReplies,
    setDraft,
    refreshing,
    refreshInbox: onRefresh,
    sendReply,
  };
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { chatApi } from "../api/endpoints";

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

const INITIAL_DEMO_THREADS: CustomerInquiryThread[] = [
  {
    id: "inq-1",
    customerName: "Minh Anh (Freelancer)",
    shopName: "Quán của tôi",
    timeAgo: "4 phút trước",
    topicTag: "Bàn làm việc & Ổ cắm",
    customerMessage:
      "Chào quán ạ, tầm 2h chiều nay mình qua ngồi làm việc khoảng 3 tiếng thì tầng 2 còn bàn gần ổ cắm không ạ?",
    ownerReply: null,
  },
  {
    id: "inq-2",
    customerName: "Hoàng Nam (Specialty Lover)",
    shopName: "Quán của tôi",
    timeAgo: "28 phút trước",
    topicTag: "Chỗ đỗ xe Ô tô",
    customerMessage:
      "Quán ơi mình đi ô tô 4 chỗ qua phố bên mình thì gửi xe ở bãi nào gần nhất nhỉ?",
    ownerReply: null,
  },
  {
    id: "inq-3",
    customerName: "Thu Hà (Ba Đình)",
    shopName: "Quán của tôi",
    timeAgo: "2 giờ trước",
    topicTag: "Mang thú cưng (Pet-Friendly)",
    customerMessage:
      "Chiều nay mình dắt bé Corgi nhỏ qua ngồi khu sân vườn ngoài trời được không quán?",
    ownerReply:
      "Dạ hoàn toàn được bạn nhé! Khu sân vườn thoáng mát của quán rất chào đón các bé thú cưng ạ.",
  },
];

/**
 * Custom Hook: Quản lý Hộp thư Khách hàng (2-Way Chat) của Chủ Quán.
 * Tách logic đồng bộ API `/chat/owner-inbox`, bộ lọc `useMemo` và gửi phản hồi.
 */
export function useOwnerInbox() {
  const [threads, setThreads] =
    useState<CustomerInquiryThread[]>(INITIAL_DEMO_THREADS);
  const [filterMode, setFilterMode] = useState<InboxFilterMode>("ALL");
  const [activeThreadId, setActiveThreadId] = useState<string | null>("inq-1");
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchOwnerInbox = useCallback(async () => {
    try {
      const items = await chatApi.getOwnerInbox();
      if (items.length > 0) {
        const mappedRealThreads: CustomerInquiryThread[] = items.map((conv) => {
          const messages = conv.messages || [];
          const lastUserMsg = [...messages]
            .reverse()
            .find((m) => m.senderRole === "USER");
          const lastOwnerMsg = [...messages]
            .reverse()
            .find((m) => m.senderRole === "SHOP_OWNER");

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
            ownerReply:
              lastOwnerMsg &&
              (!lastUserMsg ||
                new Date(lastOwnerMsg.createdAt) >=
                  new Date(lastUserMsg.createdAt))
                ? lastOwnerMsg.content
                : null,
          };
        });

        setThreads([...mappedRealThreads, ...INITIAL_DEMO_THREADS]);
      }
    } catch {
      // Giữ nguyên danh sách hội thoại mẫu nếu chưa có kết nối
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOwnerInbox();
  }, [fetchOwnerInbox]);

  const refreshInbox = useCallback(() => {
    setRefreshing(true);
    fetchOwnerInbox();
  }, [fetchOwnerInbox]);

  const setDraft = useCallback((threadId: string, text: string) => {
    setDraftReplies((prev) => ({ ...prev, [threadId]: text }));
  }, []);

  const toggleThread = useCallback((threadId: string) => {
    setActiveThreadId((prev) => (prev === threadId ? null : threadId));
  }, []);

  const sendReply = useCallback(
    async (threadId: string, text: string) => {
      if (!text.trim()) return;
      const replyContent = text.trim();

      const targetThread = threads.find((t) => t.id === threadId);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? { ...t, ownerReply: replyContent } : t
        )
      );
      setDraftReplies((prev) => ({ ...prev, [threadId]: "" }));

      if (targetThread?.isRealBackendThread) {
        try {
          await chatApi.replyOwnerInbox(threadId, replyContent);
        } catch (err) {
          console.warn("Không thể lưu tin nhắn phản hồi lên server:", err);
        }
      }
    },
    [threads]
  );

  // Derived counts & filtered list via useMemo
  const { unrepliedCount, repliedCount, filteredThreads } = useMemo(() => {
    const unreplied = threads.filter((t) => !t.ownerReply).length;
    const replied = threads.filter((t) => Boolean(t.ownerReply)).length;
    const filtered = threads.filter((t) => {
      if (filterMode === "UNREPLIED") return !t.ownerReply;
      if (filterMode === "REPLIED") return Boolean(t.ownerReply);
      return true;
    });

    return {
      unrepliedCount: unreplied,
      repliedCount: replied,
      filteredThreads: filtered,
    };
  }, [threads, filterMode]);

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
    refreshInbox,
    sendReply,
  };
}

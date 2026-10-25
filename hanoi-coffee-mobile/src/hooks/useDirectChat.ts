import { useCallback, useState } from "react";
import { chatApi } from "../api/endpoints";
import {
  ChatConversationItem,
  ChatMessageItem,
  ChatShopSummary,
} from "../types/api.types";

/** Quán demo dùng khi người dùng gửi tin mà chưa chọn hội thoại nào. */
const DEMO_FALLBACK_SHOP_SLUG = "nomi-coffee-bar-vu-duc-than";

/**
 * Custom Hook: Chat trực tiếp giữa Khách hàng và Chủ quán.
 * - `loadInitial(preferredKey?)`: tải danh sách hội thoại rồi mở quán ưu tiên (hoặc hội thoại đầu tiên).
 * - `send(text)`: hiển thị tin nhắn lạc quan, thay bằng tin thật + phản hồi khi server trả về.
 */
export function useDirectChat() {
  const [conversations, setConversations] = useState<ChatConversationItem[]>([]);
  const [activeShop, setActiveShop] = useState<ChatShopSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);

  const refreshConversations = useCallback(async () => {
    setConversations(await chatApi.listConversations());
  }, []);

  const loadConversation = useCallback(
    async (shopIdOrSlug: string) => {
      setLoading(true);
      try {
        const detail = await chatApi.getConversation(shopIdOrSlug);
        setActiveShop(detail.shop);
        setMessages(detail.messages || []);
        await refreshConversations();
      } catch {
        // Giữ nguyên hội thoại hiện tại nếu server không phản hồi.
      } finally {
        setLoading(false);
      }
    },
    [refreshConversations]
  );

  const loadInitial = useCallback(
    async (preferredShopKey?: string) => {
      setLoading(true);
      try {
        const items = await chatApi.listConversations();
        setConversations(items);
        const targetKey = preferredShopKey || items[0]?.shop?.slug;
        if (targetKey) await loadConversation(targetKey);
      } catch {
        // Bỏ qua khi chưa đăng nhập hoặc offline.
      } finally {
        setLoading(false);
      }
    },
    [loadConversation]
  );

  /** Gửi tin nhắn; trả về `false` nếu bị bỏ qua (rỗng hoặc đang gửi). */
  const send = useCallback(
    async (rawText: string): Promise<boolean> => {
      const content = rawText.trim();
      if (!content || sending) return false;

      const targetKey = activeShop?.slug || activeShop?.id || DEMO_FALLBACK_SHOP_SLUG;
      const tempId = `temp-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: tempId,
          conversationId: "temp",
          senderRole: "USER",
          authorLabel: "Bạn",
          content,
          isRead: true,
          createdAt: new Date().toISOString(),
        },
      ]);
      setSending(true);

      try {
        const res = await chatApi.sendDirectMessage(targetKey, content);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          res.userMessage,
          res.ownerReply,
        ]);
        await refreshConversations();
      } catch {
        // Giữ tin nhắn lạc quan nếu gửi lỗi.
      } finally {
        setSending(false);
      }
      return true;
    },
    [activeShop, sending, refreshConversations]
  );

  return {
    conversations,
    activeShop,
    messages,
    loading,
    sending,
    loadConversation,
    loadInitial,
    send,
  };
}

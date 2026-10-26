import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chatApi } from "../api/endpoints";
import { queryKeys } from "../api/queryClient";
import { ChatConversationDetailResponse, ChatMessageItem } from "../types/api.types";

/** Quán demo dùng khi người dùng gửi tin mà chưa chọn hội thoại nào. */
const DEMO_FALLBACK_SHOP_SLUG = "nomi-coffee-bar-vu-duc-than";

/**
 * Custom Hook: Chat trực tiếp giữa Khách hàng và Chủ quán.
 * - Hội thoại đang mở: quán người dùng chọn → quán ưu tiên (từ màn Chi tiết) → hội thoại gần nhất.
 * - `send(text)`: chèn tin lạc quan vào cache hội thoại, thay bằng tin thật + phản hồi khi server trả về.
 */
export function useDirectChat() {
  const client = useQueryClient();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: queryKeys.chat.conversations,
    queryFn: ({ signal }) => chatApi.listConversations(signal),
  });
  const conversations = listQuery.data ?? [];
  const activeKey = selectedKey ?? conversations[0]?.shop?.slug ?? null;

  const detailQuery = useQuery({
    queryKey: queryKeys.chat.conversation(activeKey ?? ""),
    queryFn: ({ signal }) => chatApi.getConversation(activeKey as string, signal),
    enabled: Boolean(activeKey),
  });

  const sendMutation = useMutation({
    mutationFn: ({ shopKey, content }: { shopKey: string; content: string }) =>
      chatApi.sendDirectMessage(shopKey, content),
    onMutate: async ({ shopKey, content }) => {
      const key = queryKeys.chat.conversation(shopKey);
      await client.cancelQueries({ queryKey: key });
      const tempId = `temp-${Date.now()}`;
      const optimistic: ChatMessageItem = {
        id: tempId,
        conversationId: "temp",
        senderRole: "USER",
        authorLabel: "Bạn",
        content,
        isRead: true,
        createdAt: new Date().toISOString(),
      };
      client.setQueryData<ChatConversationDetailResponse>(key, (prev) =>
        prev ? { ...prev, messages: [...(prev.messages || []), optimistic] } : prev
      );
      return { tempId };
    },
    onSuccess: (res, { shopKey }, context) => {
      client.setQueryData<ChatConversationDetailResponse>(
        queryKeys.chat.conversation(shopKey),
        (prev) =>
          prev
            ? {
                ...prev,
                messages: [
                  ...(prev.messages || []).filter((m) => m.id !== context?.tempId),
                  res.userMessage,
                  ...(res.ownerReply ? [res.ownerReply] : []),
                ],
              }
            : prev
      );
      client.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
    // Lỗi: giữ tin nhắn lạc quan để người dùng thấy nội dung đã gõ.
  });

  const loadConversation = useCallback((shopIdOrSlug: string) => {
    setSelectedKey(shopIdOrSlug);
  }, []);

  /** Mở hội thoại ưu tiên (vd. vào từ nút "Nhắn quán"); không truyền thì mở hội thoại gần nhất. */
  const loadInitial = useCallback((preferredShopKey?: string) => {
    if (preferredShopKey) setSelectedKey(preferredShopKey);
  }, []);

  const { mutateAsync, isPending: sending } = sendMutation;

  /** Gửi tin nhắn; trả về `false` nếu bị bỏ qua (rỗng hoặc đang gửi). */
  const send = useCallback(
    async (rawText: string): Promise<boolean> => {
      const content = rawText.trim();
      if (!content || sending) return false;
      try {
        await mutateAsync({ shopKey: activeKey || DEMO_FALLBACK_SHOP_SLUG, content });
      } catch {
        // Đã giữ tin nhắn lạc quan; không chặn luồng gõ tiếp.
      }
      return true;
    },
    [activeKey, sending, mutateAsync]
  );

  return {
    conversations,
    activeShop: detailQuery.data?.shop ?? null,
    messages: detailQuery.data?.messages ?? [],
    loading: listQuery.isPending || (Boolean(activeKey) && detailQuery.isPending),
    sending,
    loadConversation,
    loadInitial,
    send,
  };
}

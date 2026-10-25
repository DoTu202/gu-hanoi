import { useCallback, useState } from "react";
import { chatApi } from "../api/endpoints";
import { NearbyShopItem } from "../types/api.types";
import { LatLng } from "../utils/location";

export interface AiChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  detectedCriteria?: string[];
  shops?: NearbyShopItem[];
}

const WELCOME_MESSAGE: AiChatMessage = {
  id: "welcome-ai",
  sender: "ai",
  text: "Chào bạn! Mình là Trợ lý AI Gu Hà Nội. Hãy mô tả quận, gu đồ uống hoặc tiện ích bạn cần (đỗ ô tô, bàn làm việc, sân vườn, pet-friendly...), mình sẽ lọc và gợi ý quán chuẩn nhất cho bạn!",
};

/**
 * Custom Hook: Hội thoại với Trợ lý AI gợi ý quán (`/chat/ai-assistant`).
 * Xếp hạng theo vị trí `coords` của người dùng; lỗi mạng được hiển thị như một tin nhắn AI.
 */
export function useAiChat(coords: LatLng) {
  const [messages, setMessages] = useState<AiChatMessage[]>([WELCOME_MESSAGE]);
  const [loading, setLoading] = useState<boolean>(false);

  /** Gửi câu hỏi; trả về `false` nếu bị bỏ qua (rỗng hoặc đang chờ phản hồi). */
  const send = useCallback(
    async (rawText: string): Promise<boolean> => {
      const queryText = rawText.trim();
      if (!queryText || loading) return false;

      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, sender: "user", text: queryText },
      ]);
      setLoading(true);

      try {
        const data = await chatApi.askAiAssistant({
          prompt: queryText,
          lat: coords.lat,
          lng: coords.lng,
          radiusMeters: 15000,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: "ai",
            text: data.replyText,
            detectedCriteria: data.detectedCriteria,
            shops: data.shops,
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-err-${Date.now()}`,
            sender: "ai",
            text: "Hiện chưa kết nối được tới máy chủ gợi ý. Hãy kiểm tra Backend NestJS nhé!",
          },
        ]);
      } finally {
        setLoading(false);
      }
      return true;
    },
    [coords, loading]
  );

  return { messages, loading, send };
}

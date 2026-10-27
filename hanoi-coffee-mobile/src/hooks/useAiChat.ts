import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { chatApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/unwrap";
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
 * Lịch sử chat là state cục bộ của màn hình (không cache); request gửi qua `useMutation`.
 * `send` đọc vị trí và trạng thái đang gửi qua ref nên giữ identity ổn định.
 */
export function useAiChat(coords: LatLng) {
  const [messages, setMessages] = useState<AiChatMessage[]>([WELCOME_MESSAGE]);
  const askMutation = useMutation({ mutationFn: chatApi.askAiAssistant });
  const { mutateAsync, isPending: loading } = askMutation;

  const coordsRef = useRef(coords);
  const loadingRef = useRef(loading);
  useEffect(() => {
    coordsRef.current = coords;
    loadingRef.current = loading;
  }, [coords, loading]);

  /** Gửi câu hỏi; trả về `false` nếu bị bỏ qua (rỗng hoặc đang chờ phản hồi). */
  const send = useCallback(
    async (rawText: string): Promise<boolean> => {
      const queryText = rawText.trim();
      if (!queryText || loadingRef.current) return false;
      loadingRef.current = true;

      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: "user", text: queryText }]);
      try {
        const data = await mutateAsync({
          prompt: queryText,
          lat: coordsRef.current.lat,
          lng: coordsRef.current.lng,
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
      } catch (error) {
        // Có phản hồi từ server (vd. 429 khi hỏi quá nhanh, 400 sai dữ liệu) thì hiện đúng lý do;
        // chỉ báo mất kết nối khi request không tới được server.
        const hasServerResponse = Boolean(
          (error as { response?: unknown } | null)?.response
        );
        const networkMessage = __DEV__
          ? "Hiện chưa kết nối được tới máy chủ gợi ý. Hãy kiểm tra Backend NestJS nhé!"
          : "Hiện chưa kết nối được tới máy chủ gợi ý. Bạn kiểm tra mạng rồi hỏi lại nhé!";
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-err-${Date.now()}`,
            sender: "ai",
            text: hasServerResponse
              ? getApiErrorMessage(error, networkMessage)
              : networkMessage,
          },
        ]);
      }
      return true;
    },
    [mutateAsync]
  );

  return { messages, loading, send };
}

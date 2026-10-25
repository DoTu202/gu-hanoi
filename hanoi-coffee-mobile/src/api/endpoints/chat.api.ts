import { apiClient } from "../client";
import {
  AiAssistantResponse,
  ChatConversationDetailResponse,
  ChatConversationItem,
  ChatMessageItem,
  OwnerInboxConversationItem,
} from "../../types/api.types";

export interface AiAssistantPayload {
  prompt: string;
  lat: number;
  lng: number;
  radiusMeters?: number;
}

export interface SendDirectMessageResponse {
  conversationId: string;
  userMessage: ChatMessageItem;
  ownerReply: ChatMessageItem;
}

export const chatApi = {
  async askAiAssistant(
    payload: AiAssistantPayload
  ): Promise<AiAssistantResponse> {
    const res = await apiClient.post<AiAssistantResponse>(
      "/chat/ai-assistant",
      payload
    );
    return res.data;
  },

  async listConversations(signal?: AbortSignal): Promise<ChatConversationItem[]> {
    const res = await apiClient.get<{
      count: number;
      items: ChatConversationItem[];
    }>("/chat/conversations", { signal });
    return res.data.items || [];
  },

  async getConversation(
    shopIdOrSlug: string,
    signal?: AbortSignal
  ): Promise<ChatConversationDetailResponse> {
    const res = await apiClient.get<ChatConversationDetailResponse>(
      `/chat/conversations/${shopIdOrSlug}`,
      { signal }
    );
    return res.data;
  },

  async sendDirectMessage(
    shopIdOrSlug: string,
    content: string
  ): Promise<SendDirectMessageResponse> {
    const res = await apiClient.post<SendDirectMessageResponse>(
      `/chat/conversations/${shopIdOrSlug}/messages`,
      { content }
    );
    return res.data;
  },

  async getOwnerInbox(signal?: AbortSignal): Promise<OwnerInboxConversationItem[]> {
    const res = await apiClient.get<{ items?: OwnerInboxConversationItem[] }>(
      "/chat/owner-inbox",
      { signal }
    );
    return Array.isArray(res.data?.items) ? res.data.items : [];
  },

  async replyOwnerInbox(conversationId: string, content: string) {
    await apiClient.post(`/chat/owner-inbox/${conversationId}/reply`, {
      content,
    });
  },
};

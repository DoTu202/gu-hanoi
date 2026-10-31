import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { chatApi } from "../../api/endpoints";
import { useDirectChat } from "../useDirectChat";

jest.mock("../../api/endpoints", () => ({
  chatApi: {
    listConversations: jest.fn(),
    getConversation: jest.fn(),
    sendDirectMessage: jest.fn(),
  },
}));

const listConversations = chatApi.listConversations as jest.Mock;
const getConversation = chatApi.getConversation as jest.Mock;
const sendDirectMessage = chatApi.sendDirectMessage as jest.Mock;

const renderChat = async () => {
  // gcTime Infinity: không để hẹn giờ dọn cache giữ Jest lại sau khi chạy xong.
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const hook = await renderHook(() => useDirectChat(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook.result;
};

beforeEach(() => {
  listConversations.mockReset().mockResolvedValue([]);
  getConversation.mockReset().mockResolvedValue({ shop: { id: "s1", slug: "quan-a" }, messages: [] });
  sendDirectMessage.mockReset().mockResolvedValue({
    userMessage: { id: "m1", senderRole: "USER", content: "Chào quán" },
    ownerReply: null,
  });
});

describe("useDirectChat", () => {
  it("chưa chọn quán: không gửi tin cho quán nào", async () => {
    const chat = await renderChat();
    expect(chat.current.hasConversation).toBe(false);

    let sent = true;
    await act(async () => {
      sent = await chat.current.send("Chào quán");
    });

    expect(sent).toBe(false);
    expect(sendDirectMessage).not.toHaveBeenCalled();
  });

  it("đã chọn quán: gửi đúng quán đó", async () => {
    const chat = await renderChat();
    await act(async () => chat.current.loadConversation("quan-a"));
    await waitFor(() => expect(chat.current.hasConversation).toBe(true));

    await act(async () => {
      await chat.current.send("  Chào quán ");
    });

    expect(sendDirectMessage).toHaveBeenCalledWith("quan-a", "Chào quán");
  });
});

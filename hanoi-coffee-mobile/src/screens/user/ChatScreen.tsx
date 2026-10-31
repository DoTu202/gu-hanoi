import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import {
  ActiveShopBanner,
  AiMessageItem,
  ChatComposer,
  ConversationSelector,
  DirectMessageItem,
  WaitingForOwnerHint,
} from "../../components/chat";
import {
  AppScreenHeader,
  EmptyStateCard,
  QuickPromptChips,
  SegmentedControl,
  SegmentOption,
} from "../../components/ui";
import {
  AiChatMessage,
  useAiChat,
  useCurrentLocation,
  useDirectChat,
  useResponsive,
  useShopNavigation,
} from "../../hooks";
import { UserTabParamList } from "../../navigation/types";
import { COLORS } from "../../theme/theme";
import { ChatMessageItem, NearbyShopItem } from "../../types/api.types";

type ChatTab = "AI" | "DIRECT";

const QUICK_AI_PROMPTS = [
  "Quán yên tĩnh làm việc có đỗ ô tô",
  "Gợi ý quán Matcha Kyoto ngon nhất",
  "Quán Tây Hồ có sân vườn thoáng mát",
  "Quán Pour Over Specialty đặc sắc",
  "Quán bánh Croissant & Brunch Hoàn Kiếm",
];

const QUICK_DIRECT_PROMPTS = [
  "Quán có chỗ đỗ ô tô không ạ?",
  "Cho mình xin pass Wifi & ổ điện làm việc",
  "Menu quán có món gì signature?",
  "Tối nay quán mở cửa đến mấy giờ?",
];

export const ChatScreen: React.FC = () => {
  const route = useRoute<RouteProp<UserTabParamList, "UserChat">>();
  const { contentMaxWidth, horizontalPadding } = useResponsive();
  const { openShop } = useShopNavigation();
  const { coords } = useCurrentLocation();
  const ai = useAiChat(coords);
  const direct = useDirectChat();
  const { loadInitial, loadConversation } = direct;

  const aiListRef = useRef<FlatList<AiChatMessage> | null>(null);
  const directListRef = useRef<FlatList<ChatMessageItem> | null>(null);
  const [tab, setTab] = useState<ChatTab>("AI");
  const [inputText, setInputText] = useState<string>("");

  // Mở từ màn Chi tiết quán ("Nhắn quán"): chuyển sang tab Trực tiếp với đúng quán đó.
  const initialSubTab = route.params?.initialSubTab;
  const targetShopKey = route.params?.targetShopSlug || route.params?.targetShopId;
  useEffect(() => {
    if (initialSubTab === "DIRECT" || targetShopKey) setTab("DIRECT");
    loadInitial(targetShopKey);
  }, [initialSubTab, targetShopKey, loadInitial]);

  const scrollToEnd = (ref: React.RefObject<FlatList<any> | null>) => {
    setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 150);
  };

  const sendAi = async (text: string, fromInput: boolean) => {
    if (fromInput && text.trim() && !ai.loading) setInputText("");
    if (await ai.send(text)) scrollToEnd(aiListRef);
  };

  const sendDirect = async (text: string, fromInput: boolean) => {
    if (fromInput && text.trim() && !direct.sending) setInputText("");
    if (await direct.send(text)) scrollToEnd(directListRef);
  };

  const handleChatWithShop = useCallback(
    (shop: NearbyShopItem) => {
      setTab("DIRECT");
      loadConversation(shop.slug);
    },
    [loadConversation]
  );
  const handleOpenShop = useCallback(
    (shop: NearbyShopItem) => openShop(shop.slug, shop.id),
    [openShop]
  );

  const tabOptions: SegmentOption<ChatTab>[] = [
    { value: "AI", label: "Trợ lý gu", icon: "sparkles-outline", activeIcon: "sparkles" },
    {
      value: "DIRECT",
      label: direct.activeShop ? `Nhắn Quán (${direct.activeShop.name})` : "Nhắn Chủ Quán",
      icon: "storefront-outline",
      activeIcon: "storefront",
    },
  ];

  const isAiTab = tab === "AI";

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="Trò chuyện"
        kickerIcon="robot-confused-outline"
        title="Trợ lý gu & chủ quán"
      >
        <SegmentedControl options={tabOptions} value={tab} onChange={setTab} />
      </AppScreenHeader>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View
          style={[
            styles.mainWrapper,
            { paddingHorizontal: horizontalPadding, maxWidth: contentMaxWidth },
          ]}
        >
          {isAiTab ? (
            <>
              <FlatList
                ref={aiListRef}
                data={ai.messages}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                  <AiMessageItem
                    message={item}
                    onOpenShop={handleOpenShop}
                    onChatWithShop={handleChatWithShop}
                  />
                )}
              />
              <QuickPromptChips prompts={QUICK_AI_PROMPTS} onPick={(p) => sendAi(p, false)} />
            </>
          ) : (
            <>
              {direct.conversations.length > 0 ? (
                <ConversationSelector
                  conversations={direct.conversations}
                  activeShopId={direct.activeShop?.id}
                  onSelect={loadConversation}
                />
              ) : null}

              {direct.activeShop ? (
                <ActiveShopBanner
                  shop={direct.activeShop}
                  onOpenShop={() =>
                    direct.activeShop && openShop(direct.activeShop.slug, direct.activeShop.id)
                  }
                />
              ) : null}

              {direct.loading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                </View>
              ) : !direct.hasConversation ? (
                <View style={[styles.flex, styles.listContent]}>
                  <EmptyStateCard
                    iconName="chatbubbles-outline"
                    title="Chưa có cuộc trò chuyện nào"
                    description="Chọn một quán để nhắn với chủ quán."
                    steps={[
                      "Mở trang quán và bấm \"Nhắn quán\"",
                      "Hoặc hỏi Trợ lý gu rồi bấm \"Nhắn chủ quán\" ở quán được gợi ý",
                    ]}
                  />
                </View>
              ) : (
                <FlatList
                  ref={directListRef}
                  data={direct.messages}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={[styles.listContent, { gap: 10 }]}
                  renderItem={({ item }) => <DirectMessageItem message={item} />}
                  ListFooterComponent={
                    !direct.sending &&
                    direct.messages[direct.messages.length - 1]?.senderRole === "USER" ? (
                      <WaitingForOwnerHint />
                    ) : undefined
                  }
                />
              )}

              {direct.hasConversation ? (
                <QuickPromptChips
                  prompts={QUICK_DIRECT_PROMPTS}
                  icon="chatbubble-outline"
                  onPick={(q) => sendDirect(q, false)}
                />
              ) : null}
            </>
          )}

          {isAiTab || direct.hasConversation ? (
            <ChatComposer
              value={inputText}
              onChangeText={setInputText}
              onSend={() => (isAiTab ? sendAi(inputText, true) : sendDirect(inputText, true))}
              placeholder={
                isAiTab
                  ? "Hỏi AI: Quán Tây Hồ yên tĩnh có đỗ ô tô..."
                  : `Nhắn cho ${direct.activeShop?.name || "chủ quán"}...`
              }
              busy={ai.loading || direct.sending}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: { flex: 1, width: "100%", alignItems: "center" },
  mainWrapper: { flex: 1, width: "100%", paddingTop: 8, paddingBottom: 10 },
  listContent: { gap: 12, paddingVertical: 8 },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

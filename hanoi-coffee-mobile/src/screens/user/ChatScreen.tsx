import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as Location from "expo-location";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { apiClient } from "../../api/client";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import { getShopCoverImage } from "../../theme/shopImages";
import {
  AiAssistantResponse,
  ChatConversationDetailResponse,
  ChatConversationItem,
  ChatMessageItem,
  ChatShopSummary,
  NearbyShopItem,
} from "../../types/api.types";

interface AiChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  detectedCriteria?: string[];
  shops?: NearbyShopItem[];
}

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

function formatMessageTime(isoOrText?: string): string {
  if (!isoOrText) return "Vừa xong";
  const d = new Date(isoOrText);
  if (Number.isNaN(d.getTime())) return isoOrText;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export const ChatScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();

  const aiListRef = useRef<FlatList<AiChatMessage> | null>(null);
  const directListRef = useRef<FlatList<ChatMessageItem> | null>(null);

  const [subTab, setSubTab] = useState<"AI" | "DIRECT">("AI");
  const [inputText, setInputText] = useState<string>("");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({
    lat: 21.0285,
    lng: 105.8542,
  });

  // Tab 1: AI Assistant State
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([
    {
      id: "welcome-ai",
      sender: "ai",
      text: "Chào bạn! Mình là Trợ lý AI Gu Hà Nội. Hãy mô tả quận, gu đồ uống hoặc tiện ích bạn cần (đỗ ô tô, bàn làm việc, sân vườn, pet-friendly...), mình sẽ lọc và gợi ý quán chuẩn nhất cho bạn!",
    },
  ]);

  // Tab 2: Direct Shop Owner Chat State
  const [conversations, setConversations] = useState<ChatConversationItem[]>(
    [],
  );
  const [activeShop, setActiveShop] = useState<ChatShopSummary | null>(null);
  const [directMessages, setDirectMessages] = useState<ChatMessageItem[]>([]);
  const [loadingDirect, setLoadingDirect] = useState<boolean>(false);
  const [sendingDirect, setSendingDirect] = useState<boolean>(false);

  // Get user GPS coordinates for accurate distance & PostGIS ranking
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          setUserCoords({
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
          });
        }
      } catch {
        // Keep Hanoi center fallback
      }
    })();
  }, []);

  const loadConversationForShop = useCallback(async (shopIdOrSlug: string) => {
    setLoadingDirect(true);
    try {
      const res = await apiClient.get<ChatConversationDetailResponse>(
        `/chat/conversations/${shopIdOrSlug}`,
      );
      setActiveShop(res.data.shop);
      setDirectMessages(res.data.messages || []);

      // Refresh conversation list order
      const listRes = await apiClient.get<{
        count: number;
        items: ChatConversationItem[];
      }>("/chat/conversations");
      setConversations(listRes.data.items || []);
    } catch {
      // Fallback if server is unreachable
    } finally {
      setLoadingDirect(false);
    }
  }, []);

  const fetchInitialConversations = useCallback(
    async (preferredShopKey?: string) => {
      setLoadingDirect(true);
      try {
        const listRes = await apiClient.get<{
          count: number;
          items: ChatConversationItem[];
        }>("/chat/conversations");
        const items = listRes.data.items || [];
        setConversations(items);

        const targetKey = preferredShopKey || items[0]?.shop?.slug;
        if (targetKey) {
          await loadConversationForShop(targetKey);
        }
      } catch {
        // Ignore if not authenticated or offline
      } finally {
        setLoadingDirect(false);
      }
    },
    [loadConversationForShop],
  );

  // Handle incoming navigation params from ShopDetailScreen or AI cards
  useEffect(() => {
    const initialSubTab = route.params?.initialSubTab;
    const targetKey =
      route.params?.targetShopSlug || route.params?.targetShopId;

    if (initialSubTab === "DIRECT" || targetKey) {
      setSubTab("DIRECT");
      fetchInitialConversations(targetKey);
    } else {
      fetchInitialConversations();
    }
  }, [
    route.params?.initialSubTab,
    route.params?.targetShopSlug,
    route.params?.targetShopId,
    fetchInitialConversations,
  ]);

  const handleOpenDirectChatWithShop = (shopSlugOrId: string) => {
    setSubTab("DIRECT");
    loadConversationForShop(shopSlugOrId);
  };

  const handleSendAiQuery = async (customPrompt?: string) => {
    const queryText = (customPrompt ?? inputText).trim();
    if (!queryText || aiLoading) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: queryText,
    };
    setAiMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInputText("");
    setAiLoading(true);

    try {
      const res = await apiClient.post<AiAssistantResponse>(
        "/chat/ai-assistant",
        {
          prompt: queryText,
          lat: userCoords.lat,
          lng: userCoords.lng,
          radiusMeters: 15000,
        },
      );

      setAiMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: "ai",
          text: res.data.replyText,
          detectedCriteria: res.data.detectedCriteria,
          shops: res.data.shops,
        },
      ]);
    } catch {
      setAiMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: "ai",
          text: "Hiện chưa kết nối được tới máy chủ gợi ý. Hãy kiểm tra Backend NestJS nhé!",
        },
      ]);
    } finally {
      setAiLoading(false);
      setTimeout(() => {
        aiListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  };

  const handleSendDirectMessage = async (customContent?: string) => {
    const textToSend = (customContent ?? inputText).trim();
    if (!textToSend || sendingDirect) return;

    const targetKey =
      activeShop?.slug || activeShop?.id || "nomi-coffee-bar-vu-duc-than";
    if (!customContent) setInputText("");
    setSendingDirect(true);

    // Optimistic user message
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: ChatMessageItem = {
      id: tempId,
      conversationId: "temp",
      senderRole: "USER",
      authorLabel: "Bạn",
      content: textToSend,
      isRead: true,
      createdAt: new Date().toISOString(),
    };
    setDirectMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await apiClient.post<{
        conversationId: string;
        userMessage: ChatMessageItem;
        ownerReply: ChatMessageItem;
      }>(`/chat/conversations/${targetKey}/messages`, {
        content: textToSend,
      });

      setDirectMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        res.data.userMessage,
        res.data.ownerReply,
      ]);

      // Refresh conversation preview list
      const listRes = await apiClient.get<{
        count: number;
        items: ChatConversationItem[];
      }>("/chat/conversations");
      setConversations(listRes.data.items || []);
    } catch {
      // Keep optimistic message if request fails
    } finally {
      setSendingDirect(false);
      setTimeout(() => {
        directListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  };

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* HEADER BANNER ESPRESSO ĐỒNG BỘ THƯƠNG HIỆU */}
      <View
        style={[
          styles.headerBanner,
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View>
            <View style={styles.kickerRow}>
              <MaterialCommunityIcons
                name="robot-confused-outline"
                size={13}
                color="#FDE68A"
              />
              <Text style={styles.kickerText}>AI SOMMELIER & CHỦ QUÁN</Text>
            </View>
            <Text style={[styles.headerTitle, { fontSize: rf(19) }]}>
              Tư Vấn Gu & Chat Trực Tiếp
            </Text>
          </View>
        </View>

        <View style={styles.tabSwitchRow}>
          <TouchableOpacity
            style={[
              styles.subTabBtn,
              subTab === "AI" && styles.subTabBtnActive,
            ]}
            onPress={() => setSubTab("AI")}
          >
            <MaterialCommunityIcons
              name="robot-outline"
              size={rf(15)}
              color={subTab === "AI" ? COLORS.white : "#E5DCD3"}
            />
            <Text
              style={[
                styles.subTabText,
                subTab === "AI" && styles.subTabTextActive,
              ]}
            >
              Trợ Lý AI Gu Cà Phê
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.subTabBtn,
              subTab === "DIRECT" && styles.subTabBtnActive,
            ]}
            onPress={() => setSubTab("DIRECT")}
          >
            <MaterialCommunityIcons
              name="storefront-outline"
              size={rf(15)}
              color={subTab === "DIRECT" ? COLORS.white : "#E5DCD3"}
            />
            <Text
              style={[
                styles.subTabText,
                subTab === "DIRECT" && styles.subTabTextActive,
              ]}
              numberOfLines={1}
            >
              {activeShop
                ? `Nhắn Quán (${activeShop.name})`
                : "Nhắn Chủ Quán"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1, width: "100%", alignItems: "center" }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View
          style={[
            styles.mainWrapper,
            { paddingHorizontal: horizontalPadding, maxWidth: contentMaxWidth },
          ]}
        >

          {subTab === "AI" ? (
            <>
              <FlatList
                ref={aiListRef}
                data={aiMessages}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ gap: 12, paddingVertical: 8 }}
                renderItem={({ item }) => (
                  <View
                    style={[
                      styles.msgRow,
                      item.sender === "user"
                        ? styles.msgRowRight
                        : styles.msgRowLeft,
                    ]}
                  >
                    <View
                      style={[
                        styles.msgBubble,
                        item.sender === "user"
                          ? styles.bubbleUser
                          : styles.bubbleAi,
                      ]}
                    >
                      {item.sender === "ai" && (
                        <View style={styles.aiHeaderBadgeRow}>
                          <MaterialCommunityIcons
                            name="robot-happy-outline"
                            size={14}
                            color={COLORS.primary}
                          />
                          <Text style={styles.aiHeaderBadgeText}>
                            Trợ lý AI • PostGIS Hà Nội
                          </Text>
                        </View>
                      )}

                      {item.detectedCriteria &&
                        item.detectedCriteria.length > 0 && (
                          <View style={styles.criteriaTagsWrap}>
                            {item.detectedCriteria.map((crit) => (
                              <View key={crit} style={styles.criteriaTagBadge}>
                                <Ionicons
                                  name="checkmark-circle"
                                  size={11}
                                  color={COLORS.success}
                                />
                                <Text style={styles.criteriaTagText}>
                                  {crit}
                                </Text>
                              </View>
                            ))}
                          </View>
                        )}

                      <Text
                        style={[
                          styles.msgText,
                          item.sender === "user" && { color: COLORS.white },
                          { fontSize: rf(13) },
                        ]}
                      >
                        {item.text.replace(/\*\*/g, "")}
                      </Text>

                      {item.shops &&
                        item.shops.map((s) => (
                          <View key={s.id} style={styles.aiShopCard}>
                            <TouchableOpacity
                              style={styles.aiShopTopTouch}
                              activeOpacity={0.85}
                              onPress={() =>
                                navigation.navigate("ShopDetail", {
                                  slug: s.slug,
                                  shopId: s.id,
                                })
                              }
                            >
                              <Image
                                source={{
                                  uri: getShopCoverImage(
                                    s.slug,
                                    s.coverImageUrl,
                                    s.primaryStyleCode,
                                  ),
                                }}
                                style={styles.aiShopThumb}
                                resizeMode="cover"
                              />
                              <View style={{ flex: 1, gap: 3 }}>
                                <View style={styles.aiShopTitleRow}>
                                  <Text
                                    style={styles.aiShopName}
                                    numberOfLines={1}
                                  >
                                    {s.name}
                                  </Text>
                                  <View style={styles.aiMiniScore}>
                                    <Ionicons
                                      name="star"
                                      size={10}
                                      color="#B45309"
                                    />
                                    <Text style={styles.aiMiniScoreText}>
                                      {s.experienceScore}
                                    </Text>
                                  </View>
                                </View>
                                <View style={styles.aiShopSubRow}>
                                  <Ionicons
                                    name="location-outline"
                                    size={12}
                                    color={COLORS.accent}
                                  />
                                  <Text
                                    style={styles.aiShopSub}
                                    numberOfLines={1}
                                  >
                                    {s.addressLine}, {s.district} •{" "}
                                    {(s.distanceMeters / 1000).toFixed(1)} km
                                  </Text>
                                </View>
                                <Text
                                  style={styles.aiShopSummary}
                                  numberOfLines={1}
                                >
                                  {s.shortSummary}
                                </Text>
                              </View>
                            </TouchableOpacity>

                            <View style={styles.aiShopActionsRow}>
                              <TouchableOpacity
                                style={styles.aiShopChatBtn}
                                onPress={() =>
                                  handleOpenDirectChatWithShop(s.slug)
                                }
                              >
                                <Ionicons
                                  name="chatbubble-ellipses-outline"
                                  size={12}
                                  color={COLORS.primary}
                                />
                                <Text style={styles.aiShopChatBtnText}>
                                  Nhắn chủ quán
                                </Text>
                              </TouchableOpacity>

                              <TouchableOpacity
                                style={styles.aiShopOpenBtn}
                                onPress={() =>
                                  navigation.navigate("ShopDetail", {
                                    slug: s.slug,
                                    shopId: s.id,
                                  })
                                }
                              >
                                <Text style={styles.aiShopOpenBtnText}>
                                  Xem chi tiết
                                </Text>
                                <Ionicons
                                  name="arrow-forward"
                                  size={12}
                                  color={COLORS.white}
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))}
                    </View>
                  </View>
                )}
              />

              <View style={{ height: 38, marginVertical: 4 }}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, alignItems: "center" }}
                >
                  {QUICK_AI_PROMPTS.map((p) => (
                    <TouchableOpacity
                      key={p}
                      style={styles.promptChip}
                      onPress={() => handleSendAiQuery(p)}
                    >
                      <Ionicons
                        name="sparkles-outline"
                        size={12}
                        color={COLORS.primary}
                      />
                      <Text style={styles.promptChipText}>{p}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </>
          ) : (
            <>
              {/* Shop Conversations Horizontal Selector */}
              {conversations.length > 0 && (
                <View style={styles.convSelectorWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.convSelectorScroll}
                  >
                    {conversations.map((conv) => {
                      const isCurrent = activeShop?.id === conv.shop.id;
                      return (
                        <TouchableOpacity
                          key={conv.conversationId}
                          style={[
                            styles.convShopChip,
                            isCurrent && styles.convShopChipActive,
                          ]}
                          onPress={() =>
                            loadConversationForShop(conv.shop.slug)
                          }
                        >
                          <Image
                            source={{
                              uri: getShopCoverImage(
                                conv.shop.slug,
                                conv.shop.coverImageUrl,
                                conv.shop.primaryStyleCode,
                              ),
                            }}
                            style={styles.convShopAvatar}
                          />
                          <View style={{ maxWidth: 115 }}>
                            <Text
                              style={[
                                styles.convShopChipName,
                                isCurrent && { color: COLORS.white },
                              ]}
                              numberOfLines={1}
                            >
                              {conv.shop.name}
                            </Text>
                            <Text
                              style={[
                                styles.convShopChipSub,
                                isCurrent && {
                                  color: "rgba(255,255,255,0.8)",
                                },
                              ]}
                              numberOfLines={1}
                            >
                              {conv.shop.district}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Active Shop Header Banner */}
              {activeShop && (
                <View style={styles.activeShopBanner}>
                  <Image
                    source={{
                      uri: getShopCoverImage(
                        activeShop.slug,
                        activeShop.coverImageUrl,
                        activeShop.primaryStyleCode,
                      ),
                    }}
                    style={styles.activeShopBannerImg}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activeShopBannerTitle} numberOfLines={1}>
                      {activeShop.name}
                    </Text>
                    <Text style={styles.activeShopBannerSub} numberOfLines={1}>
                      {activeShop.addressLine}, {activeShop.district} •{" "}
                      {activeShop.openingHours}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.activeShopViewBtn}
                    onPress={() =>
                      navigation.navigate("ShopDetail", {
                        slug: activeShop.slug,
                        shopId: activeShop.id,
                      })
                    }
                  >
                    <Text style={styles.activeShopViewBtnText}>Xem quán</Text>
                    <Ionicons
                      name="open-outline"
                      size={12}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>
                </View>
              )}

              {loadingDirect ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                </View>
              ) : (
                <FlatList
                  ref={directListRef}
                  data={directMessages}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
                  renderItem={({ item }) => {
                    const isUser = item.senderRole === "USER";
                    return (
                      <View
                        style={[
                          styles.msgRow,
                          isUser ? styles.msgRowRight : styles.msgRowLeft,
                        ]}
                      >
                        <View
                          style={[
                            styles.msgBubble,
                            isUser ? styles.bubbleUser : styles.bubbleAi,
                          ]}
                        >
                          <View style={styles.msgAuthorRow}>
                            <Ionicons
                              name={
                                isUser
                                  ? "person-circle-outline"
                                  : "storefront-outline"
                              }
                              size={12}
                              color={isUser ? "#E5E7EB" : COLORS.accent}
                            />
                            <Text
                              style={[
                                styles.msgAuthor,
                                isUser && { color: "#E5E7EB" },
                              ]}
                            >
                              {item.authorLabel} •{" "}
                              {formatMessageTime(item.createdAt)}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.msgText,
                              isUser && { color: COLORS.white },
                              { fontSize: rf(13) },
                            ]}
                          >
                            {item.content.replace(/\*\*/g, "")}
                          </Text>
                        </View>
                      </View>
                    );
                  }}
                />
              )}

              <View style={{ height: 38, marginVertical: 4 }}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, alignItems: "center" }}
                >
                  {QUICK_DIRECT_PROMPTS.map((q) => (
                    <TouchableOpacity
                      key={q}
                      style={styles.promptChip}
                      onPress={() => handleSendDirectMessage(q)}
                    >
                      <Ionicons
                        name="chatbubble-outline"
                        size={12}
                        color={COLORS.primary}
                      />
                      <Text style={styles.promptChipText}>{q}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </>
          )}

          <View style={styles.inputBar}>
            <TextInput
              style={[styles.chatInput, { fontSize: rf(13) }]}
              placeholder={
                subTab === "AI"
                  ? "Hỏi AI: Quán Tây Hồ yên tĩnh có đỗ ô tô..."
                  : `Nhắn cho ${activeShop?.name || "chủ quán"}...`
              }
              placeholderTextColor={COLORS.textMuted}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() =>
                subTab === "AI"
                  ? handleSendAiQuery()
                  : handleSendDirectMessage()
              }
              returnKeyType="send"
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                (aiLoading || sendingDirect) && { opacity: 0.7 },
              ]}
              disabled={aiLoading || sendingDirect}
              onPress={() =>
                subTab === "AI"
                  ? handleSendAiQuery()
                  : handleSendDirectMessage()
              }
            >
              {aiLoading || sendingDirect ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Ionicons name="send" size={rf(15)} color={COLORS.white} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
  },
  headerBanner: {
    width: "100%",
    backgroundColor: COLORS.textMain,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    marginBottom: 10,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
  },
  kickerText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontWeight: "800",
    color: COLORS.white,
  },
  mainWrapper: { flex: 1, width: "100%", paddingTop: 8, paddingBottom: 10 },
  tabSwitchRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  subTabBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  subTabBtnActive: { backgroundColor: COLORS.accent },
  subTabText: { fontSize: 12, fontWeight: "700", color: "#E5DCD3" },
  subTabTextActive: { color: COLORS.white },
  msgRow: { width: "100%", flexDirection: "row" },
  msgRowRight: { justifyContent: "flex-end" },
  msgRowLeft: { justifyContent: "flex-start" },
  msgBubble: { maxWidth: "90%", padding: 12, borderRadius: 18, gap: 8 },
  bubbleUser: { backgroundColor: COLORS.primary },
  bubbleAi: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aiHeaderBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  aiHeaderBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.primary,
  },
  criteriaTagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  criteriaTagBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  criteriaTagText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  msgAuthorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  msgAuthor: { fontSize: 10.5, fontWeight: "700", color: COLORS.textMuted },
  msgText: { color: COLORS.textMain, lineHeight: 19 },
  aiShopCard: {
    backgroundColor: COLORS.subtle,
    padding: 10,
    borderRadius: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aiShopTopTouch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  aiShopThumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: COLORS.border,
  },
  aiShopTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  aiShopName: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.textMain,
    flex: 1,
  },
  aiMiniScore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  aiMiniScoreText: { fontSize: 11, fontWeight: "800", color: "#B45309" },
  aiShopSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  aiShopSub: { fontSize: 11, color: COLORS.textMuted, flex: 1 },
  aiShopSummary: {
    fontSize: 11,
    color: COLORS.textMain,
  },
  aiShopActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  aiShopChatBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.card,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aiShopChatBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
  },
  aiShopOpenBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingVertical: 7,
    borderRadius: 9,
  },
  aiShopOpenBtnText: { color: COLORS.white, fontSize: 11, fontWeight: "700" },
  convSelectorWrap: {
    marginBottom: 6,
  },
  convSelectorScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  convShopChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  convShopChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  convShopAvatar: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.subtle,
  },
  convShopChipName: {
    fontSize: 11.5,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  convShopChipSub: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  activeShopBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.card,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 4,
  },
  activeShopBannerImg: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.subtle,
  },
  activeShopBannerTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  activeShopBannerSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  activeShopViewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  activeShopViewBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  promptChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  promptChipText: { fontSize: 11, fontWeight: "700", color: COLORS.textMain },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 6,
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textMain,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});

import React, { useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { apiClient } from "../../api/client";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import { NearbyShopItem, NearbyShopsResponse } from "../../types/api.types";

interface AiChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  shops?: NearbyShopItem[];
}

interface DirectChatMessage {
  id: string;
  sender: "user" | "owner";
  author: string;
  time: string;
  text: string;
}

const QUICK_AI_PROMPTS = [
  "Quán yên tĩnh làm việc có đỗ ô tô",
  "Gợi ý quán Matcha Kyoto ngon nhất",
  "Quán Pour Over Specialty đặc sắc",
  "Quán bánh Croissant & Brunch",
];

export const ChatScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();

  const [subTab, setSubTab] = useState<"AI" | "DIRECT">("AI");
  const [inputText, setInputText] = useState<string>("");

  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([
    {
      id: "welcome-ai",
      sender: "ai",
      text: "Chào bạn! Mình là Trợ lý Gu Cà Phê Hà Nội (kết nối trực tiếp với 75 quán tuyển chọn @bemycoffee.hn trên PostGIS). Hãy mô tả nhu cầu của bạn, mình sẽ lọc ngay quán chuẩn nhất!",
    },
  ]);

  const [directMessages, setDirectMessages] = useState<DirectChatMessage[]>([
    {
      id: "dm-1",
      sender: "owner",
      author: "Nomi Coffee Bar (Chủ quán)",
      time: "18:30",
      text: "Chào bạn! Hôm nay Nomi vừa khui mẻ hạt Ethiopia Gotiti Alemu mới rang hương hoa cam rất thơm ạ.",
    },
    {
      id: "dm-2",
      sender: "user",
      author: "Bạn",
      time: "18:45",
      text: "Tối nay khoảng 20h mình qua ngồi quầy bar 2 người còn chỗ không quán ơi?",
    },
    {
      id: "dm-3",
      sender: "owner",
      author: "Nomi Coffee Bar (Chủ quán)",
      time: "18:46",
      text: "Dạ 20h quầy bar vẫn còn 2 ghế đẹp nhất ạ! Ngõ 89 Vũ Đức Thận rộng, bạn đỗ ô tô hoặc xe máy ngay cửa quán thoải mái nhé.",
    },
  ]);

  const handleSendAiQuery = async (customPrompt?: string) => {
    const queryText = (customPrompt ?? inputText).trim();
    if (!queryText) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: queryText,
    };
    setAiMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInputText("");

    try {
      const lower = queryText.toLowerCase();
      const params: Record<string, any> = {
        lat: 21.0285,
        lng: 105.8542,
        radiusMeters: 15000,
      };

      if (lower.includes("ô tô") || lower.includes("oto"))
        params.hasCarParking = true;
      if (
        lower.includes("làm việc") ||
        lower.includes("deadline") ||
        lower.includes("bàn cao")
      ) {
        params.needsWorkTable = true;
      }
      if (lower.includes("matcha")) {
        params.styleCode = "MATCHA_TEA";
      } else if (
        lower.includes("bánh") ||
        lower.includes("brunch") ||
        lower.includes("croissant")
      ) {
        params.styleCode = "BAKERY_BRUNCH";
      } else if (lower.includes("pour over") || lower.includes("specialty")) {
        params.styleCode = "SPECIALTY";
      }

      const res = await apiClient.get<NearbyShopsResponse>("/shops/nearby", {
        params,
      });
      const topShops = (res.data.items || []).slice(0, 3);

      setAiMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: "ai",
          text:
            topShops.length > 0
              ? `Dựa trên dữ liệu PostGIS, mình tìm thấy ${res.data.count} quán phù hợp. Đây là ${topShops.length} quán có điểm Đồ uống & Phục vụ cao nhất dành cho bạn:`
              : "Mình chưa tìm thấy quán khớp hoàn toàn tiêu chí này, bạn thử nới rộng yêu cầu nhé!",
          shops: topShops,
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
    }
  };

  const handleSendDirectMessage = () => {
    if (!inputText.trim()) return;
    const newMsg: DirectChatMessage = {
      id: `dm-${Date.now()}`,
      sender: "user",
      author: "Bạn",
      time: "Vừa xong",
      text: inputText.trim(),
    };
    setDirectMessages((prev) => [...prev, newMsg]);
    setInputText("");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View
          style={[
            styles.mainWrapper,
            { paddingHorizontal: horizontalPadding, maxWidth: contentMaxWidth },
          ]}
        >
          <Text style={[styles.screenTitle, { fontSize: rf(20) }]}>
            Trò Chuyện & Tư Vấn Gu Cà Phê
          </Text>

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
                color={subTab === "AI" ? COLORS.white : COLORS.textMuted}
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
                color={subTab === "DIRECT" ? COLORS.white : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.subTabText,
                  subTab === "DIRECT" && styles.subTabTextActive,
                ]}
              >
                Nhắn Chủ Quán (Nomi)
              </Text>
            </TouchableOpacity>
          </View>

          {subTab === "AI" ? (
            <>
              <FlatList
                data={aiMessages}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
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
                      <Text
                        style={[
                          styles.msgText,
                          item.sender === "user" && { color: COLORS.white },
                          { fontSize: rf(13) },
                        ]}
                      >
                        {item.text}
                      </Text>

                      {item.shops &&
                        item.shops.map((s) => (
                          <TouchableOpacity
                            key={s.id}
                            style={styles.aiShopCard}
                            onPress={() =>
                              navigation.navigate("ShopDetail", {
                                slug: s.slug,
                                shopId: s.id,
                              })
                            }
                          >
                            <View style={{ flex: 1 }}>
                              <View style={styles.aiShopTitleRow}>
                                <Text style={styles.aiShopName}>{s.name}</Text>
                                <View style={styles.aiMiniScore}>
                                  <Text style={styles.aiMiniScoreText}>
                                    {s.experienceScore}
                                  </Text>
                                  <Ionicons
                                    name="star"
                                    size={10}
                                    color="#B45309"
                                  />
                                </View>
                              </View>
                              <View style={styles.aiShopSubRow}>
                                <Ionicons
                                  name="location-outline"
                                  size={12}
                                  color={COLORS.textMuted}
                                />
                                <Text
                                  style={styles.aiShopSub}
                                  numberOfLines={1}
                                >
                                  {s.addressLine}, {s.district}
                                </Text>
                              </View>
                            </View>
                            <View style={styles.aiShopOpenBtn}>
                              <Text style={styles.aiShopOpenBtnText}>
                                Mở quán
                              </Text>
                              <Ionicons
                                name="arrow-forward"
                                size={12}
                                color={COLORS.white}
                              />
                            </View>
                          </TouchableOpacity>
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
            <FlatList
              data={directMessages}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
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
                    <Text
                      style={[
                        styles.msgAuthor,
                        item.sender === "user" && { color: "#E5E7EB" },
                      ]}
                    >
                      {item.author} • {item.time}
                    </Text>
                    <Text
                      style={[
                        styles.msgText,
                        item.sender === "user" && { color: COLORS.white },
                        { fontSize: rf(13) },
                      ]}
                    >
                      {item.text}
                    </Text>
                  </View>
                </View>
              )}
            />
          )}

          <View style={styles.inputBar}>
            <TextInput
              style={[styles.chatInput, { fontSize: rf(13) }]}
              placeholder={
                subTab === "AI"
                  ? "Hỏi AI: Tìm quán yên tĩnh có đỗ ô tô..."
                  : "Nhắn cho chủ quán Nomi Coffee Bar..."
              }
              placeholderTextColor={COLORS.textMuted}
              value={inputText}
              onChangeText={setInputText}
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={() =>
                subTab === "AI"
                  ? handleSendAiQuery()
                  : handleSendDirectMessage()
              }
            >
              <Ionicons name="send" size={rf(15)} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
  },
  mainWrapper: { flex: 1, width: "100%", paddingTop: 8, paddingBottom: 10 },
  screenTitle: { fontWeight: "800", color: COLORS.textMain, marginBottom: 8 },
  tabSwitchRow: {
    flexDirection: "row",
    backgroundColor: COLORS.subtle,
    padding: 4,
    borderRadius: 14,
    marginBottom: 8,
  },
  subTabBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  subTabBtnActive: { backgroundColor: COLORS.primary },
  subTabText: { fontSize: 12, fontWeight: "700", color: COLORS.textMuted },
  subTabTextActive: { color: COLORS.white },
  msgRow: { width: "100%", flexDirection: "row" },
  msgRowRight: { justifyContent: "flex-end" },
  msgRowLeft: { justifyContent: "flex-start" },
  msgBubble: { maxWidth: "88%", padding: 12, borderRadius: 18, gap: 8 },
  bubbleUser: { backgroundColor: COLORS.primary },
  bubbleAi: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  msgAuthor: { fontSize: 10, fontWeight: "700", color: COLORS.textMuted },
  msgText: { color: COLORS.textMain, lineHeight: 19 },
  aiShopCard: {
    backgroundColor: COLORS.subtle,
    padding: 10,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  aiShopTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  aiShopName: { fontSize: 12, fontWeight: "800", color: COLORS.textMain },
  aiMiniScore: { flexDirection: "row", alignItems: "center", gap: 2 },
  aiMiniScoreText: { fontSize: 11, fontWeight: "800", color: "#B45309" },
  aiShopSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  aiShopSub: { fontSize: 11, color: COLORS.textMuted, flex: 1 },
  aiShopOpenBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  aiShopOpenBtnText: { color: COLORS.white, fontSize: 11, fontWeight: "700" },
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

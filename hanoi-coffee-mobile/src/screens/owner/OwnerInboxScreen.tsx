import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { apiClient } from "../../api/client";
import { UserAvatarSvg } from "../../components/BrandSvgLogo";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import { OwnerInboxConversationItem } from "../../types/api.types";

interface CustomerInquiryThread {
  id: string;
  isRealBackendThread?: boolean;
  customerName: string;
  shopName?: string;
  timeAgo: string;
  topicTag: string;
  customerMessage: string;
  ownerReply: string | null;
}

const QUICK_REPLIES: Array<{ shortLabel: string; fullText: string }> = [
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

export const OwnerInboxScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { rf, horizontalPadding, contentMaxWidth } = useResponsive();

  const [threads, setThreads] =
    useState<CustomerInquiryThread[]>(INITIAL_DEMO_THREADS);
  const [filterMode, setFilterMode] = useState<"ALL" | "UNREPLIED" | "REPLIED">(
    "ALL"
  );
  const [activeThreadId, setActiveThreadId] = useState<string | null>("inq-1");
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchOwnerInbox = useCallback(async () => {
    try {
      const res = await apiClient.get("/chat/owner-inbox");
      const items: OwnerInboxConversationItem[] = res.data?.items || [];
      if (Array.isArray(items) && items.length > 0) {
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
      // Fallback to demo threads seamlessly
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOwnerInbox();
  }, [fetchOwnerInbox]);

  const handleSendReply = async (threadId: string, text: string) => {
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
        await apiClient.post(`/chat/owner-inbox/${threadId}/reply`, {
          content: replyContent,
        });
      } catch (err) {
        console.warn("Không thể lưu tin nhắn phản hồi lên server:", err);
      }
    }
  };

  const handleConfirmLogout = () => {
    if (Platform.OS === "web") {
      logout();
      return;
    }
    Alert.alert(
      "Đăng xuất tài khoản Chủ Quán",
      "Bạn muốn đăng xuất để chuyển sang tài khoản Admin hoặc Khách hàng?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Đăng xuất",
          style: "destructive",
          onPress: () => logout(),
        },
      ]
    );
  };

  const unrepliedCount = threads.filter((t) => !t.ownerReply).length;
  const repliedCount = threads.filter((t) => Boolean(t.ownerReply)).length;

  const filteredThreads = threads.filter((t) => {
    if (filterMode === "UNREPLIED") return !t.ownerReply;
    if (filterMode === "REPLIED") return Boolean(t.ownerReply);
    return true;
  });

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* HEADER */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 8, 20),
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <View style={styles.kickerRow}>
              <MaterialCommunityIcons
                name="chat-processing-outline"
                size={12}
                color="#FDE68A"
              />
              <Text style={styles.kicker}>MERCHANT CONCIERGE & HỒ SƠ</Text>
            </View>
            <Text
              style={[styles.title, { fontSize: rf(18) }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              Hộp Thư Khách Hàng
            </Text>
          </View>
          <TouchableOpacity
            style={styles.logoutHeaderBtn}
            onPress={handleConfirmLogout}
            activeOpacity={0.85}
          >
            <Ionicons name="log-out-outline" size={14} color="#FCA5A5" />
            <Text style={styles.logoutHeaderBtnText}>Đăng xuất</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom + 90, 110),
          alignItems: "center",
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchOwnerInbox();
            }}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
          {/* THẺ HỒ SƠ CHỦ QUÁN CHUYÊN NGHIỆP */}
          <View style={styles.ownerProfileCard}>
            <View style={styles.profileTopRow}>
              <UserAvatarSvg
                seedName={user?.fullName || "MerchantOwner"}
                size={52}
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={styles.roleTag}>
                  <MaterialCommunityIcons
                    name="check-decagram"
                    size={13}
                    color={COLORS.accent}
                  />
                  <Text style={styles.roleTagText}>
                    VERIFIED MERCHANT · CHỦ QUÁN
                  </Text>
                </View>
                <Text style={styles.ownerName}>
                  {user?.fullName || "Chủ Quán Cà Phê"}
                </Text>
                <Text style={styles.ownerEmail}>
                  {user?.email || "owner@hanoicoffee.vn"}
                </Text>
              </View>
            </View>

            <View style={styles.profileMetricsRow}>
              <View style={styles.profileMetricBox}>
                <Text style={styles.profileMetricValue}>98%</Text>
                <Text style={styles.profileMetricLabel}>Tỉ lệ phản hồi</Text>
              </View>
              <View style={styles.profileMetricDivider} />
              <View style={styles.profileMetricBox}>
                <Text style={styles.profileMetricValue}>&lt; 5 phút</Text>
                <Text style={styles.profileMetricLabel}>Thời gian TB</Text>
              </View>
              <View style={styles.profileMetricDivider} />
              <View style={styles.profileMetricBox}>
                <Text
                  style={[
                    styles.profileMetricValue,
                    {
                      color:
                        unrepliedCount > 0 ? COLORS.accent : COLORS.success,
                    },
                  ]}
                >
                  {unrepliedCount} tin
                </Text>
                <Text style={styles.profileMetricLabel}>Chờ trả lời</Text>
              </View>
            </View>
          </View>

          {/* BỘ LỌC HỘP THƯ CSKH */}
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={[
                styles.filterChip,
                filterMode === "ALL" && styles.filterChipActive,
              ]}
              onPress={() => setFilterMode("ALL")}
            >
              <Text
                style={[
                  styles.filterChipText,
                  filterMode === "ALL" && styles.filterChipTextActive,
                ]}
              >
                Tất cả ({threads.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                filterMode === "UNREPLIED" && styles.filterChipActive,
              ]}
              onPress={() => setFilterMode("UNREPLIED")}
            >
              <View
                style={[
                  styles.dotIndicator,
                  {
                    backgroundColor:
                      filterMode === "UNREPLIED" ? COLORS.white : COLORS.accent,
                  },
                ]}
              />
              <Text
                style={[
                  styles.filterChipText,
                  filterMode === "UNREPLIED" && styles.filterChipTextActive,
                ]}
              >
                Chờ phản hồi ({unrepliedCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                filterMode === "REPLIED" && styles.filterChipActive,
              ]}
              onPress={() => setFilterMode("REPLIED")}
            >
              <Text
                style={[
                  styles.filterChipText,
                  filterMode === "REPLIED" && styles.filterChipTextActive,
                ]}
              >
                Đã trả lời ({repliedCount})
              </Text>
            </TouchableOpacity>
          </View>

          {/* DANH SÁCH HỘI THOẠI KHÁCH HÀNG */}
          {filteredThreads.length === 0 ? (
            <View style={styles.emptyInboxBox}>
              <Ionicons
                name="chatbubbles-outline"
                size={38}
                color={COLORS.border}
              />
              <Text style={styles.emptyInboxTitle}>
                {filterMode === "UNREPLIED"
                  ? "Đã phản hồi toàn bộ khách hàng!"
                  : filterMode === "REPLIED"
                  ? "Chưa có tin nhắn nào đã trả lời"
                  : "Hộp thư hiện đang trống"}
              </Text>
              <Text style={styles.emptyInboxSubtitle}>
                {filterMode === "UNREPLIED"
                  ? "Quán đang duy trì tốc độ phản hồi rất tốt."
                  : "Khi khách hàng gửi tin nhắn hoặc thắc mắc, danh sách sẽ hiển thị tại đây."}
              </Text>
            </View>
          ) : (
            filteredThreads.map((thread) => {
              const isExpanded = activeThreadId === thread.id;
              const initials = thread.customerName
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0])
                .join("")
                .toUpperCase();
              const currentDraft = draftReplies[thread.id] || "";

              return (
                <View
                  key={thread.id}
                  style={[
                    styles.threadCard,
                    !thread.ownerReply && styles.threadCardUnread,
                  ]}
                >
                  {/* Header của Thread */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() =>
                      setActiveThreadId(isExpanded ? null : thread.id)
                    }
                  >
                    <View style={styles.threadTopRow}>
                      <View style={styles.customerInfoRow}>
                        <View style={styles.customerInitialCircle}>
                          <Text style={styles.customerInitialText}>
                            {initials}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.customerName} numberOfLines={1}>
                            {thread.customerName}
                          </Text>
                          <View style={styles.topicMetaRow}>
                            <Text style={styles.topicTagText}>
                              {thread.topicTag}
                            </Text>
                            <Text style={styles.timeText}>
                              · {thread.timeAgo}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {thread.ownerReply ? (
                        <View style={styles.repliedPill}>
                          <Ionicons
                            name="checkmark-done"
                            size={13}
                            color="#1E7A4C"
                          />
                          <Text style={styles.repliedPillText}>Đã trả lời</Text>
                        </View>
                      ) : (
                        <View style={styles.unrepliedPill}>
                          <Text style={styles.unrepliedPillText}>Mới</Text>
                        </View>
                      )}
                    </View>

                    {/* Bong bóng tin nhắn của khách hàng */}
                    <View style={styles.customerBubble}>
                      <Text style={styles.customerMessage}>
                        {thread.customerMessage}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* Bong bóng trả lời của chủ quán (nếu đã trả lời) */}
                  {thread.ownerReply && (
                    <View style={styles.ownerBubbleWrap}>
                      <View style={styles.ownerBubble}>
                        <View style={styles.ownerBubbleHeader}>
                          <Ionicons
                            name="storefront"
                            size={12}
                            color="#FDE68A"
                          />
                          <Text style={styles.ownerBubbleAuthor}>
                            Phản hồi của bạn
                          </Text>
                        </View>
                        <Text style={styles.ownerBubbleText}>
                          {thread.ownerReply}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Khu vực trả lời nhanh 1 chạm */}
                  {isExpanded ? (
                    <View style={styles.replyZone}>
                      <View style={styles.quickReplyHeader}>
                        <Ionicons
                          name="flash"
                          size={13}
                          color={COLORS.accent}
                        />
                        <Text style={styles.quickReplyTitle}>
                          1-Tap Quick Reply (Chạm để gửi ngay):
                        </Text>
                      </View>

                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.quickPillsScroll}
                      >
                        {QUICK_REPLIES.map((qr, idx) => (
                          <TouchableOpacity
                            key={idx}
                            style={styles.quickReplyChip}
                            onPress={() =>
                              handleSendReply(thread.id, qr.fullText)
                            }
                            activeOpacity={0.8}
                          >
                            <Ionicons
                              name="sparkles-outline"
                              size={12}
                              color={COLORS.accent}
                            />
                            <Text style={styles.quickReplyChipText}>
                              {qr.shortLabel}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>

                      <View style={styles.customReplyRow}>
                        <TextInput
                          style={styles.replyInput}
                          value={currentDraft}
                          onChangeText={(txt) =>
                            setDraftReplies((prev) => ({
                              ...prev,
                              [thread.id]: txt,
                            }))
                          }
                          placeholder="Nhập tin nhắn tư vấn cho khách..."
                          placeholderTextColor={COLORS.textMuted}
                        />
                        <TouchableOpacity
                          style={styles.sendBtn}
                          onPress={() =>
                            handleSendReply(thread.id, currentDraft)
                          }
                          activeOpacity={0.85}
                        >
                          <Ionicons
                            name="send"
                            size={15}
                            color={COLORS.white}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.quickExpandBar}
                      onPress={() => setActiveThreadId(thread.id)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={
                          thread.ownerReply
                            ? "create-outline"
                            : "flash-outline"
                        }
                        size={13}
                        color={COLORS.accent}
                      />
                      <Text style={styles.quickExpandBarText}>
                        {thread.ownerReply
                          ? "Sửa / Gửi lại phản hồi"
                          : "Chạm để phản hồi nhanh 1 chạm"}
                      </Text>
                      <Ionicons
                        name="chevron-down"
                        size={14}
                        color={COLORS.accent}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.textMain,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  kicker: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  title: {
    fontWeight: "800",
    color: COLORS.white,
    marginTop: 2,
  },
  logoutHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.35)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    flexShrink: 0,
  },
  logoutHeaderBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FCA5A5",
  },
  ownerProfileCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileTopRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  roleTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
    letterSpacing: 0.5,
  },
  ownerName: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  ownerEmail: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  profileMetricsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
  },
  profileMetricBox: {
    flex: 1,
    alignItems: "center",
  },
  profileMetricDivider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.border,
  },
  profileMetricValue: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  profileMetricLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dotIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  filterChipTextActive: {
    color: COLORS.white,
    fontWeight: "800",
  },
  threadCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  threadCardUnread: {
    borderColor: "#E8C4AD",
  },
  threadTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  customerInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  customerInitialCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F5EFE6",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  customerInitialText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.primary,
  },
  customerName: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  topicMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  topicTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.accent,
  },
  timeText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  repliedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E7F6EC",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  repliedPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#1E7A4C",
  },
  unrepliedPill: {
    backgroundColor: "#FDF3EE",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  unrepliedPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
  },
  customerBubble: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderTopLeftRadius: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customerMessage: {
    fontSize: 13.5,
    color: COLORS.textMain,
    lineHeight: 20,
  },
  ownerBubbleWrap: {
    marginTop: 10,
    alignItems: "flex-end",
  },
  ownerBubble: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    borderTopRightRadius: 4,
    padding: 12,
    width: "92%",
  },
  ownerBubbleHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 4,
  },
  ownerBubbleAuthor: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.4,
  },
  ownerBubbleText: {
    fontSize: 13,
    color: COLORS.white,
    lineHeight: 19,
  },
  editReplyLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  editReplyLinkText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
  },
  replyZone: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginTop: 12,
  },
  quickReplyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 8,
  },
  quickReplyTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.accent,
  },
  quickPillsScroll: {
    gap: 8,
    paddingBottom: 10,
    paddingRight: 16,
  },
  quickReplyChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FDF6EE",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "#F2D4BE",
  },
  quickReplyChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  customReplyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  replyInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textMain,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  quickExpandBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FDF6EE",
    borderWidth: 1,
    borderColor: "#F2D4BE",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
  },
  quickExpandBarText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.accent,
    flex: 1,
    marginLeft: 6,
  },
  emptyInboxBox: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  emptyInboxTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.textMain,
    textAlign: "center",
  },
  emptyInboxSubtitle: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 18,
  },
});

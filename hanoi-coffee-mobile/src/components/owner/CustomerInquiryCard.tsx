import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../ui/Text";
import {
  CustomerInquiryThread,
  OWNER_QUICK_REPLIES,
} from "../../hooks/useOwnerInbox";
import { COLORS } from "../../theme/theme";
import { extractInitials } from "../../utils/formatters";

interface CustomerInquiryCardProps {
  thread: CustomerInquiryThread;
  isExpanded: boolean;
  /** Nháp phản hồi của thread này (giữ ở cấp màn hình để không mất khi card unmount). */
  draft: string;
  onChangeDraft: (threadId: string, text: string) => void;
  onToggleExpand: (threadId: string) => void;
  onSendReply: (threadId: string, text: string) => void;
}

/**
 * Domain Component (Memoized): Thẻ hội thoại 2 chiều giữa Khách hàng và Chủ Quán.
 * Bao gồm bong bóng câu hỏi của khách, bong bóng phản hồi của chủ quán và thanh phản hồi nhanh 1 chạm.
 */
export const CustomerInquiryCard: React.FC<CustomerInquiryCardProps> =
  React.memo(
    ({ thread, isExpanded, draft, onChangeDraft, onToggleExpand, onSendReply }) => {
    const handleSendCustom = () => {
      if (!draft.trim()) return;
      onSendReply(thread.id, draft);
    };

    return (
      <View style={styles.threadCard}>
        {/* DÒNG ĐẦU: AVATAR + TÊN KHÁCH + TRẠNG THÁI */}
        <TouchableOpacity
          style={styles.threadHeader}
          activeOpacity={0.85}
          onPress={() => onToggleExpand(thread.id)}
        >
          <View style={styles.customerLeft}>
            <View style={styles.customerAvatar}>
              <Text style={styles.customerInitials}>
                {extractInitials(thread.customerName, "KH")}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.nameAndTimeRow}>
                <Text style={styles.customerName} numberOfLines={1}>
                  {thread.customerName}
                </Text>
                <Text style={styles.timeAgoText}>{thread.timeAgo}</Text>
              </View>
              <View style={styles.topicBadgeRow}>
                <View style={styles.topicPill}>
                  <Ionicons
                    name="pricetag-outline"
                    size={11}
                    color={COLORS.accent}
                  />
                  <Text style={styles.topicPillText}>{thread.topicTag}</Text>
                </View>
                <View
                  style={[
                    styles.statusTag,
                    {
                      backgroundColor: thread.ownerReply
                        ? COLORS.successSoft
                        : COLORS.warningSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      thread.ownerReply ? "checkmark-done" : "time-outline"
                    }
                    size={12}
                    color={thread.ownerReply ? COLORS.success : COLORS.warning}
                  />
                  <Text
                    style={[
                      styles.statusTagText,
                      {
                        color: thread.ownerReply ? COLORS.success : COLORS.warning,
                      },
                    ]}
                  >
                    {thread.ownerReply ? "Đã phản hồi" : "Chờ trả lời"}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* BONG BÓNG TIN NHẮN CỦA KHÁCH HÀNG */}
        <View style={styles.customerBubble}>
          <Text style={styles.customerBubbleText}>
            {thread.customerMessage}
          </Text>
        </View>

        {/* BONG BÓNG PHẢN HỒI CỦA CHỦ QUÁN (NẾU ĐÃ TRẢ LỜI) */}
        {thread.ownerReply ? (
          <View style={styles.ownerBubbleWrap}>
            <View style={styles.ownerBubbleHeader}>
              <MaterialCommunityIcons
                name="storefront-check"
                size={13}
                color={COLORS.white}
              />
              <Text style={styles.ownerBubbleAuthor}>
                Phản hồi chính thức từ chủ quán
              </Text>
            </View>
            <Text style={styles.ownerBubbleText}>{thread.ownerReply}</Text>
          </View>
        ) : null}

        {/* KHU VỰC TRẢ LỜI NHANH 1 CHẠM + Ô NHẬP TIN NHẮN */}
        {isExpanded ? (
          <View style={styles.replyComposerBox}>
            <Text style={styles.quickReplyKicker}>
              Trả lời nhanh:
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickReplyScroll}
            >
              {OWNER_QUICK_REPLIES.map((qr) => (
                <TouchableOpacity
                  key={qr.shortLabel}
                  style={styles.quickReplyChip}
                  onPress={() => onSendReply(thread.id, qr.fullText)}
                >
                  <Ionicons
                    name="flash-outline"
                    size={12}
                    color={COLORS.primary}
                  />
                  <Text style={styles.quickReplyChipText}>
                    {qr.shortLabel}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.replyInput}
                value={draft}
                onChangeText={(text) => onChangeDraft(thread.id, text)}
                placeholder="Nhập tin nhắn phản hồi trực tiếp cho khách..."
                placeholderTextColor={COLORS.textMuted}
              />
              <TouchableOpacity
                style={styles.sendBtn}
                onPress={handleSendCustom}
              >
                <Ionicons name="send" size={16} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.expandReplyBtn}
            onPress={() => onToggleExpand(thread.id)}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={14}
              color={COLORS.accent}
            />
            <Text style={styles.expandReplyBtnText}>
              {thread.ownerReply
                ? "Cập nhật lại câu trả lời"
                : "Phản hồi khách hàng ngay"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  });

CustomerInquiryCard.displayName = "CustomerInquiryCard";

const styles = StyleSheet.create({
  threadCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  threadHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  customerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  customerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  customerInitials: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  nameAndTimeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  customerName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textMain,
    flex: 1,
  },
  timeAgoText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginLeft: 8,
  },
  topicBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  topicPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.brandSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  topicPillText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  statusTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusTagText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  customerBubble: {
    marginTop: 11,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderTopLeftRadius: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customerBubbleText: {
    fontSize: 13,
    color: COLORS.textMain,
    lineHeight: 19,
  },
  ownerBubbleWrap: {
    marginTop: 9,
    marginLeft: 18,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    borderTopRightRadius: 4,
    padding: 11,
  },
  ownerBubbleHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
  },
  ownerBubbleAuthor: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.white,
  },
  ownerBubbleText: {
    fontSize: 12.5,
    color: COLORS.white,
    lineHeight: 18,
  },
  replyComposerBox: {
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  quickReplyKicker: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginBottom: 7,
  },
  quickReplyScroll: {
    gap: 7,
    paddingBottom: 9,
  },
  quickReplyChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  quickReplyChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  replyInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.textMain,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  expandReplyBtn: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },
  expandReplyBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.accent,
  },
});

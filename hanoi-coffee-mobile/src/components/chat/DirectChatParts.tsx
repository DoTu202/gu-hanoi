import React from "react";
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";
import { ChatConversationItem, ChatMessageItem, ChatShopSummary } from "../../types/api.types";
import { formatMessageTime } from "../../utils/formatters";
import { ChatBubble } from "./ChatBubble";

/** Các phần của tab Chat trực tiếp với chủ quán. */

export const DirectMessageItem: React.FC<{ message: ChatMessageItem }> = React.memo(
  ({ message }) => {
    const isMine = message.senderRole === "USER";
    const isAutoAssistant = message.senderRole === "AUTO_ASSISTANT";
    return (
      <ChatBubble
        isMine={isMine}
        text={message.content}
        header={
          <View style={styles.authorRow}>
            <Ionicons
              name={
                isMine
                  ? "person-circle-outline"
                  : isAutoAssistant
                    ? "sparkles-outline"
                    : "storefront-outline"
              }
              size={12}
              color={isMine ? COLORS.border : COLORS.accent}
            />
            <Text style={[styles.author, isMine && { color: COLORS.border }]}>
              {message.authorLabel} • {formatMessageTime(message.createdAt)}
            </Text>
          </View>
        }
      />
    );
  }
);

/** Hiện dưới tin nhắn cuối khi tin đó là của khách: quán có chủ thật sẽ trả lời sau. */
export const WaitingForOwnerHint: React.FC = () => (
  <View style={styles.waitingHint}>
    <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
    <Text style={styles.waitingHintText}>
      Đã gửi tới chủ quán. Chủ quán sẽ trả lời bạn ngay khi xem tin nhắn.
    </Text>
  </View>
);

export const ConversationSelector: React.FC<{
  conversations: ChatConversationItem[];
  activeShopId?: string;
  onSelect: (shopSlug: string) => void;
}> = ({ conversations, activeShopId, onSelect }) => (
  <View style={styles.selectorWrap}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.selectorRow}
    >
      {conversations.map((conv) => {
        const isCurrent = activeShopId === conv.shop.id;
        return (
          <TouchableOpacity
            key={conv.conversationId}
            style={[styles.convChip, isCurrent && styles.convChipActive]}
            onPress={() => onSelect(conv.shop.slug)}
          >
            <Image
              source={{
                uri: getShopCoverImage(
                  conv.shop.slug,
                  conv.shop.coverImageUrl,
                  conv.shop.primaryStyleCode
                ),
              }}
              style={styles.convAvatar}
            />
            <View style={{ maxWidth: 115 }}>
              <Text style={[styles.convName, isCurrent && { color: COLORS.white }]} numberOfLines={1}>
                {conv.shop.name}
              </Text>
              <Text
                style={[styles.convSub, isCurrent && { color: "rgba(255,255,255,0.8)" }]}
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
);

export const ActiveShopBanner: React.FC<{
  shop: ChatShopSummary;
  onOpenShop: () => void;
}> = ({ shop, onOpenShop }) => (
  <View style={styles.banner}>
    <Image
      source={{ uri: getShopCoverImage(shop.slug, shop.coverImageUrl, shop.primaryStyleCode) }}
      style={styles.bannerImg}
    />
    <View style={{ flex: 1 }}>
      <Text style={styles.bannerTitle} numberOfLines={1}>
        {shop.name}
      </Text>
      <Text style={styles.bannerSub} numberOfLines={1}>
        {shop.addressLine}, {shop.district} • {shop.openingHours}
      </Text>
    </View>
    <TouchableOpacity style={styles.viewBtn} onPress={onOpenShop}>
      <Text style={styles.viewBtnText}>Xem quán</Text>
      <Ionicons name="open-outline" size={12} color={COLORS.primary} />
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  waitingHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 6,
  },
  waitingHintText: { fontSize: 11.5, color: COLORS.textMuted, textAlign: "center" },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  author: { fontSize: 10.5, fontWeight: "700", color: COLORS.textMuted },
  selectorWrap: { marginBottom: 6 },
  selectorRow: { gap: 8, paddingVertical: 2 },
  convChip: {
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
  convChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  convAvatar: { width: 30, height: 30, borderRadius: 10, backgroundColor: COLORS.subtle },
  convName: { fontSize: 11.5, fontWeight: "700", color: COLORS.textMain },
  convSub: { fontSize: 10, color: COLORS.textMuted },
  banner: {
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
  bannerImg: { width: 40, height: 40, borderRadius: 10, backgroundColor: COLORS.subtle },
  bannerTitle: { fontSize: 13, fontWeight: "700", color: COLORS.textMain },
  bannerSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },
  viewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  viewBtnText: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
});

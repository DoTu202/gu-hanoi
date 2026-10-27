import React from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { AiChatMessage } from "../../hooks/useAiChat";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";
import { ChatBubble } from "./ChatBubble";

export interface AiMessageItemProps {
  message: AiChatMessage;
  onOpenShop: (shop: NearbyShopItem) => void;
  onChatWithShop: (shop: NearbyShopItem) => void;
}

/** Một tin nhắn trong hội thoại AI: tiêu chí đã nhận diện, nội dung và các quán được gợi ý. */
export const AiMessageItem: React.FC<AiMessageItemProps> = React.memo(
  ({ message, onOpenShop, onChatWithShop }) => {
    const isAi = message.sender === "ai";
    const criteria = message.detectedCriteria ?? [];

    const header = isAi ? (
      <>
        <View style={styles.aiBadgeRow}>
          <MaterialCommunityIcons name="robot-happy-outline" size={14} color={COLORS.primary} />
          <Text style={styles.aiBadgeText}>Trợ lý AI • PostGIS Hà Nội</Text>
        </View>
        {criteria.length > 0 ? (
          <View style={styles.criteriaWrap}>
            {criteria.map((crit) => (
              <View key={crit} style={styles.criteriaBadge}>
                <Ionicons name="checkmark-circle" size={11} color={COLORS.success} />
                <Text style={styles.criteriaText}>{crit}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </>
    ) : null;

    return (
      <ChatBubble isMine={!isAi} text={message.text} header={header}>
        {message.shops?.map((shop) => (
          <AiShopSuggestionCard
            key={shop.id}
            shop={shop}
            onOpen={onOpenShop}
            onChat={onChatWithShop}
          />
        ))}
      </ChatBubble>
    );
  }
);

const AiShopSuggestionCard: React.FC<{
  shop: NearbyShopItem;
  onOpen: (shop: NearbyShopItem) => void;
  onChat: (shop: NearbyShopItem) => void;
}> = ({ shop, onOpen, onChat }) => (
  <View style={styles.shopCard}>
    <TouchableOpacity style={styles.shopTop} activeOpacity={0.85} onPress={() => onOpen(shop)}>
      <Image
        source={{ uri: getShopCoverImage(shop.slug, shop.coverImageUrl, shop.primaryStyleCode) }}
        style={styles.shopThumb}
        resizeMode="cover"
      />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.shopTitleRow}>
          <Text style={styles.shopName} numberOfLines={1}>
            {shop.name}
          </Text>
          <View style={styles.miniScore}>
            <Ionicons name="star" size={10} color={COLORS.warning} />
            <Text style={styles.miniScoreText}>{shop.experienceScore}</Text>
          </View>
        </View>
        <View style={styles.shopSubRow}>
          <Ionicons name="location-outline" size={12} color={COLORS.accent} />
          <Text style={styles.shopSub} numberOfLines={1}>
            {shop.addressLine}, {shop.district} • {(shop.distanceMeters / 1000).toFixed(1)} km
          </Text>
        </View>
        <Text style={styles.shopSummary} numberOfLines={1}>
          {shop.shortSummary}
        </Text>
      </View>
    </TouchableOpacity>

    <View style={styles.actionsRow}>
      <TouchableOpacity style={styles.chatBtn} onPress={() => onChat(shop)}>
        <Ionicons name="chatbubble-ellipses-outline" size={12} color={COLORS.primary} />
        <Text style={styles.chatBtnText}>Nhắn chủ quán</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.openBtn} onPress={() => onOpen(shop)}>
        <Text style={styles.openBtnText}>Xem chi tiết</Text>
        <Ionicons name="arrow-forward" size={12} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  aiBadgeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  aiBadgeText: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  criteriaWrap: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  criteriaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  criteriaText: { fontSize: 10.5, fontWeight: "700", color: COLORS.textMain },
  shopCard: {
    backgroundColor: COLORS.subtle,
    padding: 10,
    borderRadius: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shopTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  shopThumb: { width: 64, height: 64, borderRadius: 12, backgroundColor: COLORS.border },
  shopTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  shopName: { fontSize: 13, fontWeight: "700", color: COLORS.textMain, flex: 1 },
  miniScore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  miniScoreText: { fontSize: 11, fontWeight: "700", color: COLORS.warning },
  shopSubRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  shopSub: { fontSize: 11, color: COLORS.textMuted, flex: 1 },
  shopSummary: { fontSize: 11, color: COLORS.textMain },
  actionsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  chatBtn: {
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
  chatBtnText: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  openBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingVertical: 7,
    borderRadius: 9,
  },
  openBtnText: { color: COLORS.white, fontSize: 11, fontWeight: "700" },
});

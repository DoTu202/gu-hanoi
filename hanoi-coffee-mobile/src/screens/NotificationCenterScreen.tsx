import React, { ComponentProps } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { AppScreenHeader, EmptyStateCard, LoadingView } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useNotificationInbox, useResponsive } from "../hooks";
import { RootStackNavigation } from "../navigation/types";
import { openNotificationTarget } from "../notifications/notificationRouting";
import { COLORS } from "../theme/theme";
import { NotificationItem, NotificationType } from "../types/api.types";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

const TYPE_ICON: Record<NotificationType, IoniconsName> = {
  MODERATION_NEW_REQUEST: "document-text-outline",
  MODERATION_DECISION: "shield-checkmark-outline",
  CHAT_MESSAGE: "chatbubble-ellipses-outline",
  REVIEW_HIDDEN: "eye-off-outline",
};

function timeAgo(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
}

/** Trung tâm thông báo (dùng chung 3 vai trò). */
export const NotificationCenterScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const { user } = useAuth();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const inbox = useNotificationInbox();
  const hasUnread = inbox.notifications.some((n) => !n.readAt);

  const handleOpen = (item: NotificationItem) => {
    if (!item.readAt) inbox.markRead([item.id]);
    openNotificationTarget(item.data, user?.role);
  };

  const headerActions = (
    <View style={styles.headerActions}>
      {hasUnread ? (
        <TouchableOpacity
          style={styles.headerChip}
          onPress={() => inbox.markRead(undefined)}
          disabled={inbox.markingAll}
        >
          <Ionicons name="checkmark-done" size={14} color={COLORS.white} />
          <Text style={styles.headerChipText}>Đọc hết</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        style={styles.closeBtn}
        onPress={() => navigation.goBack()}
        accessibilityLabel="Đóng"
      >
        <Ionicons name="close" size={20} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader kicker="THÔNG BÁO" title="Hộp Thư Của Bạn" rightSlot={headerActions} />

      {inbox.loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={inbox.notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            padding: horizontalPadding,
            gap: 8,
            paddingBottom: 32,
            width: "100%",
            maxWidth: contentMaxWidth,
            alignSelf: "center",
          }}
          refreshControl={
            <RefreshControl refreshing={inbox.refreshing} onRefresh={inbox.refresh} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (inbox.hasMore && !inbox.loadingMore) inbox.loadMore();
          }}
          ListEmptyComponent={
            <EmptyStateCard
              iconName="notifications-off-outline"
              title="Chưa có thông báo nào"
              description="Tin nhắn mới, kết quả duyệt đơn và các cập nhật quan trọng sẽ xuất hiện ở đây."
            />
          }
          ListFooterComponent={
            inbox.loadingMore ? <ActivityIndicator color={COLORS.primary} /> : undefined
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.item, !item.readAt && styles.itemUnread]}
              onPress={() => handleOpen(item)}
              activeOpacity={0.85}
            >
              <View style={styles.iconCircle}>
                <Ionicons
                  name={TYPE_ICON[item.type] ?? "notifications-outline"}
                  size={18}
                  color={COLORS.primary}
                />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.body} numberOfLines={2}>
                  {item.body}
                </Text>
                <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
              </View>
              {!item.readAt ? <View style={styles.unreadDot} /> : null}
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  headerChipText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemUnread: { backgroundColor: "#FDF3EE", borderColor: "#F4D7C8" },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 13.5, fontWeight: "800", color: COLORS.textMain },
  body: { fontSize: 12.5, color: COLORS.textMain, lineHeight: 17 },
  time: { fontSize: 11, color: COLORS.textMuted },
  unreadDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.accent },
});

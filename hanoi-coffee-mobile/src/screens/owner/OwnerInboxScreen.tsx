import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomerInquiryCard, OwnerProfileCard } from "../../components/owner";
import { AccountSettingsCard } from "../../components/user";
import {
  AppScreenHeader,
  EmptyStateCard,
  LogoutChip,
  SegmentedControl,
  SegmentOption,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { InboxFilterMode, useOwnerInbox, useResponsive } from "../../hooks";
import { COLORS } from "../../theme/theme";

const EMPTY_COPY: Record<InboxFilterMode, { title: string; description: string }> = {
  ALL: {
    title: "Hộp thư hiện đang trống",
    description:
      "Khi khách hàng gửi tin nhắn hoặc thắc mắc, danh sách sẽ hiển thị tại đây.",
  },
  UNREPLIED: {
    title: "Đã phản hồi toàn bộ khách hàng!",
    description: "Quán đang duy trì tốc độ phản hồi rất tốt.",
  },
  REPLIED: {
    title: "Chưa có tin nhắn nào đã trả lời",
    description:
      "Khi khách hàng gửi tin nhắn hoặc thắc mắc, danh sách sẽ hiển thị tại đây.",
  },
};

export const OwnerInboxScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const inbox = useOwnerInbox();

  const filterOptions: SegmentOption<InboxFilterMode>[] = [
    { value: "ALL", label: "Tất cả", badgeCount: inbox.threads.length },
    { value: "UNREPLIED", label: "Chờ phản hồi", badgeCount: inbox.unrepliedCount },
    { value: "REPLIED", label: "Đã trả lời", badgeCount: inbox.repliedCount },
  ];

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="MERCHANT CONCIERGE & HỒ SƠ"
        kickerIcon="chat-processing-outline"
        title="Hộp Thư Khách Hàng"
        rightSlot={
          <LogoutChip
            confirm={{
              title: "Đăng xuất tài khoản Chủ Quán",
              message:
                "Bạn muốn đăng xuất để chuyển sang tài khoản Admin hoặc Khách hàng?",
            }}
          />
        }
      />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom + 90, 110),
          alignItems: "center",
        }}
        refreshControl={
          <RefreshControl
            refreshing={inbox.refreshing}
            onRefresh={inbox.refreshInbox}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
          <OwnerProfileCard
            fullName={user?.fullName}
            email={user?.email}
            unrepliedCount={inbox.unrepliedCount}
          />

          <SegmentedControl
            options={filterOptions}
            value={inbox.filterMode}
            onChange={inbox.setFilterMode}
          />

          {inbox.filteredThreads.length === 0 ? (
            <EmptyStateCard
              iconName="chatbubbles-outline"
              iconColor={COLORS.textMuted}
              iconBgColor={COLORS.subtle}
              title={EMPTY_COPY[inbox.filterMode].title}
              description={EMPTY_COPY[inbox.filterMode].description}
            />
          ) : (
            inbox.filteredThreads.map((thread) => (
              <CustomerInquiryCard
                key={thread.id}
                thread={thread}
                isExpanded={inbox.activeThreadId === thread.id}
                draft={inbox.draftReplies[thread.id] || ""}
                onChangeDraft={inbox.setDraft}
                onToggleExpand={inbox.toggleThread}
                onSendReply={inbox.sendReply}
              />
            ))
          )}

          <AccountSettingsCard />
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
});

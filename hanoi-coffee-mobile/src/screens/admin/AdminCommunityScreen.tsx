import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Text, TextInput } from "../../components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import { AdminUserRow, ROLE_META } from "../../components/admin";
import { ReviewActionButton, ReviewCard } from "../../components/reviews";
import { AccountSettingsCard } from "../../components/user";
import {
  AppScreenHeader,
  BottomSheetModal,
  ChipOption,
  ChipSelector,
  EmptyStateCard,
  LoadingView,
  LogoutChip,
  PrimaryButton,
  SegmentedControl,
  SegmentOption,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import {
  useAdminUsers,
  useReportedReviews,
  useResponsive,
  useReviewMutations,
  useShopNavigation,
} from "../../hooks";
import { COLORS } from "../../theme/theme";
import {
  AccountStatusFilter,
  AdminUserItem,
  ReportedReviewItem,
  ReviewStatus,
  UserRole,
} from "../../types/api.types";

type Section = "USERS" | "REVIEWS" | "ACCOUNT";

const SECTION_OPTIONS: SegmentOption<Section>[] = [
  { value: "USERS", label: "Người dùng", icon: "people-outline", activeIcon: "people" },
  { value: "REVIEWS", label: "Báo cáo", icon: "flag-outline", activeIcon: "flag" },
  { value: "ACCOUNT", label: "Tài khoản", icon: "key-outline", activeIcon: "key" },
];

const ROLE_FILTERS: ChipOption<UserRole | "ALL">[] = [
  { value: "ALL", label: "Mọi vai trò" },
  { value: "USER", label: "Khách hàng" },
  { value: "SHOP_OWNER", label: "Chủ quán" },
  { value: "ADMIN", label: "Admin" },
];

const STATUS_FILTERS: ChipOption<AccountStatusFilter | "ALL">[] = [
  { value: "ALL", label: "Chưa xoá" },
  { value: "ACTIVE", label: "Hoạt động" },
  { value: "INACTIVE", label: "Bị khoá" },
  { value: "DELETED", label: "Đã xoá" },
];

const REVIEW_FILTERS: ChipOption<ReviewStatus | "ALL">[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PUBLISHED", label: "Đang hiển thị" },
  { value: "HIDDEN", label: "Đã ẩn" },
];

const ROLE_OPTIONS: ChipOption<UserRole>[] = (Object.keys(ROLE_META) as UserRole[]).map(
  (role) => ({ value: role, label: ROLE_META[role].label })
);

export const AdminCommunityScreen: React.FC = () => {
  const [section, setSection] = useState<Section>("USERS");

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="Quản trị"
        kickerIcon="account-group"
        title="Người dùng & đánh giá"
        rightSlot={<LogoutChip label="Thoát" />}
      >
        <SegmentedControl
          options={SECTION_OPTIONS}
          value={section}
          onChange={setSection}
        />
      </AppScreenHeader>
      {section === "USERS" ? (
        <UsersSection />
      ) : section === "REVIEWS" ? (
        <ReportedReviewsSection />
      ) : (
        <AccountSection />
      )}
    </View>
  );
};

const AccountSection: React.FC = () => {
  const { horizontalPadding } = useResponsive();
  return (
    <ScrollView contentContainerStyle={{ padding: horizontalPadding }}>
      <AccountSettingsCard />
    </ScrollView>
  );
};

const UsersSection: React.FC = () => {
  const { user: me } = useAuth();
  const { horizontalPadding } = useResponsive();
  const admin = useAdminUsers();
  const [roleTarget, setRoleTarget] = useState<AdminUserItem | null>(null);

  const confirmToggleActive = (target: AdminUserItem) => {
    const locking = target.isActive;
    Alert.alert(
      locking ? "Khoá tài khoản?" : "Mở khoá tài khoản?",
      locking
        ? `${target.fullName} sẽ bị đăng xuất và không thể đăng nhập cho tới khi được mở khoá.`
        : `${target.fullName} sẽ có thể đăng nhập lại.`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: locking ? "Khoá" : "Mở khoá",
          style: locking ? "destructive" : "default",
          onPress: async () => {
            try {
              await admin.setUserActive(target.id, !locking);
            } catch (error) {
              Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể cập nhật tài khoản."));
            }
          },
        },
      ]
    );
  };

  return (
    <>
      <View style={[styles.filterBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo email, họ tên, tên doanh nghiệp..."
            placeholderTextColor={COLORS.textMuted}
            value={admin.search}
            onChangeText={admin.setSearch}
            autoCapitalize="none"
          />
        </View>
        <ChipSelector
          options={ROLE_FILTERS}
          value={admin.role}
          onChange={admin.setRole}
          tone="primary"
          layout="scroll"
        />
        <ChipSelector
          options={STATUS_FILTERS}
          value={admin.status}
          onChange={admin.setStatus}
          layout="scroll"
        />
      </View>

      {admin.loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={admin.users}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: horizontalPadding, gap: 10, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl refreshing={admin.refreshing} onRefresh={admin.refresh} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (admin.hasMore && !admin.loadingMore) admin.loadMore();
          }}
          ListEmptyComponent={
            <EmptyStateCard
              iconName="people-outline"
              title="Không tìm thấy người dùng"
              description="Thử đổi từ khoá hoặc bộ lọc vai trò / trạng thái."
            />
          }
          ListFooterComponent={
            admin.loadingMore ? <ActivityIndicator color={COLORS.primary} /> : undefined
          }
          renderItem={({ item }) => (
            <AdminUserRow
              user={item}
              readOnly={item.id === me?.id || Boolean(item.deletedAt)}
              disabled={admin.updating}
              onToggleActive={confirmToggleActive}
              onChangeRole={setRoleTarget}
            />
          )}
        />
      )}

      <ChangeRoleModal
        target={roleTarget}
        submitting={admin.updating}
        onClose={() => setRoleTarget(null)}
        onSubmit={async (nextRole) => {
          if (!roleTarget) return;
          try {
            await admin.changeUserRole(roleTarget.id, nextRole);
            setRoleTarget(null);
          } catch (error) {
            Alert.alert("Không thể đổi vai trò", getApiErrorMessage(error, "Vui lòng thử lại."));
          }
        }}
      />
    </>
  );
};

const ChangeRoleModal: React.FC<{
  target: AdminUserItem | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (role: UserRole) => void;
}> = ({ target, submitting, onClose, onSubmit }) => {
  const [role, setRole] = useState<UserRole>("USER");

  useEffect(() => {
    if (target) setRole(target.role);
  }, [target]);

  return (
    <BottomSheetModal
      visible={Boolean(target)}
      onClose={onClose}
      kicker="Phân quyền"
      title={target ? `Vai trò của ${target.fullName}` : "Đổi vai trò"}
    >
      <Text style={styles.modalNote}>
        Thay đổi có hiệu lực ngay ở lần thao tác tiếp theo của người dùng. Chủ quán đang sở hữu
        quán không thể chuyển về Khách hàng.
      </Text>
      <ChipSelector options={ROLE_OPTIONS} value={role} onChange={setRole} tone="primary" />
      <PrimaryButton
        label="Lưu vai trò"
        icon="checkmark-circle-outline"
        loading={submitting}
        disabled={!target || role === target.role}
        onPress={() => onSubmit(role)}
      />
    </BottomSheetModal>
  );
};

const ReportedReviewsSection: React.FC = () => {
  const { horizontalPadding } = useResponsive();
  const { openShop } = useShopNavigation();
  const reported = useReportedReviews();
  const { deleteReview } = useReviewMutations();

  const changeStatus = async (review: ReportedReviewItem, next: ReviewStatus) => {
    try {
      await reported.setReviewStatus(review.id, next);
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể cập nhật đánh giá."));
    }
  };

  const confirmDelete = (review: ReportedReviewItem) => {
    Alert.alert("Xoá vĩnh viễn đánh giá?", "Điểm của quán sẽ được tính lại.", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteReview(review.id);
            await reported.refresh();
          } catch (error) {
            Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể xoá đánh giá."));
          }
        },
      },
    ]);
  };

  return (
    <>
      <View style={[styles.filterBar, { paddingHorizontal: horizontalPadding }]}>
        <ChipSelector
          options={REVIEW_FILTERS}
          value={reported.status}
          onChange={reported.setStatus}
          tone="primary"
          layout="scroll"
        />
      </View>

      {reported.loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={reported.reviews}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: horizontalPadding, gap: 10, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl refreshing={reported.refreshing} onRefresh={reported.refresh} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (reported.hasMore && !reported.loadingMore) reported.loadMore();
          }}
          ListEmptyComponent={
            <EmptyStateCard
              iconName="shield-checkmark-outline"
              iconColor={COLORS.success}
              iconBgColor={COLORS.successSoft}
              title="Không có đánh giá bị báo cáo"
              description="Cộng đồng đang đánh giá rất văn minh!"
            />
          }
          ListFooterComponent={
            reported.loadingMore ? <ActivityIndicator color={COLORS.primary} /> : undefined
          }
          renderItem={({ item }) => (
            <ReviewCard
              review={item}
              title={`${item.shop.name} • ${item.user?.fullName ?? "Ẩn danh"}`}
              onPressTitle={() => openShop(item.shop.slug, item.shop.id)}
              actions={
                <>
                  {item.status === "HIDDEN" ? (
                    <ReviewActionButton
                      label="Khôi phục"
                      icon="eye-outline"
                      disabled={reported.updating}
                      onPress={() => changeStatus(item, "PUBLISHED")}
                    />
                  ) : (
                    <ReviewActionButton
                      label="Ẩn bài"
                      icon="eye-off-outline"
                      disabled={reported.updating}
                      onPress={() => changeStatus(item, "HIDDEN")}
                    />
                  )}
                  <ReviewActionButton
                    label="Xoá"
                    icon="trash-outline"
                    tone="danger"
                    onPress={() => confirmDelete(item)}
                  />
                </>
              }
              footer={
                <View style={styles.reportsBox}>
                  <Text style={styles.reportsTitle}>
                    {item._count.reports} báo cáo
                  </Text>
                  {item.reports.slice(0, 3).map((report) => (
                    <Text key={report.id} style={styles.reportLine} numberOfLines={2}>
                      • {report.reporter.fullName}: {report.reason}
                    </Text>
                  ))}
                </View>
              }
            />
          )}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  filterBar: { paddingTop: 12, gap: 8 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 13.5, color: COLORS.textMain },
  modalNote: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17, marginBottom: 8 },
  reportsBox: {
    marginTop: 8,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  reportsTitle: { fontSize: 11, fontWeight: "700", color: COLORS.danger },
  reportLine: { fontSize: 12, color: COLORS.textMain, lineHeight: 17 },
});

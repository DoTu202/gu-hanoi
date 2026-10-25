import React, { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  AdminRejectModal,
  AdminScoringModal,
  ModerationQueueCard,
} from "../../components/admin";
import {
  AppScreenHeader,
  ChipOption,
  ChipSelector,
  EmptyStateCard,
  LoadingView,
  LogoutChip,
  SegmentedControl,
  SegmentOption,
} from "../../components/ui";
import { useAdminModeration, useResponsive, useShopNavigation } from "../../hooks";
import { COLORS } from "../../theme/theme";
import {
  ApproveModerationPayload,
  ModerationRequestItem,
  ModerationStatus,
} from "../../types/api.types";

const STATUS_TABS: Array<{ value: ModerationStatus; label: string }> = [
  { value: "PENDING", label: "Chờ Duyệt" },
  { value: "APPROVED", label: "Đã Duyệt" },
  { value: "REJECTED", label: "Từ Chối" },
];

const TYPE_FILTER_OPTIONS: ChipOption<string>[] = [
  { value: "ALL", label: "Tất cả loại phiếu" },
  { value: "NEW_SHOP_SUBMISSION", label: "Quán mới" },
  { value: "CLAIM_EXISTING_SHOP", label: "Claim chủ quán" },
  { value: "UPDATE_SHOP_INFO", label: "Cập nhật vận hành" },
];

type ActiveModal = { kind: "approve" | "reject"; request: ModerationRequestItem } | null;

export const AdminModerationScreen: React.FC = () => {
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const { openShop } = useShopNavigation();
  const moderation = useAdminModeration();
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const statusOptions: SegmentOption<ModerationStatus>[] = STATUS_TABS.map((tab) => ({
    ...tab,
    badgeCount: tab.value === moderation.statusFilter ? moderation.requests.length : undefined,
  }));

  const handleViewTargetShop = useCallback(
    (_shopId: string, slug?: string) => openShop(slug),
    [openShop]
  );
  const handleOpenApprove = useCallback(
    (request: ModerationRequestItem) => setActiveModal({ kind: "approve", request }),
    []
  );
  const handleOpenReject = useCallback(
    (request: ModerationRequestItem) => setActiveModal({ kind: "reject", request }),
    []
  );
  const closeModal = () => setActiveModal(null);

  const handleConfirmApprove = async (
    requestId: string,
    payload: ApproveModerationPayload
  ) => {
    try {
      const message = await moderation.approveRequest(requestId, payload);
      closeModal();
      Alert.alert("Đã phê duyệt & Xuất bản!", message);
    } catch (error) {
      Alert.alert("Lỗi phê duyệt", getApiErrorMessage(error, "Không thể phê duyệt phiếu này."));
    }
  };

  const handleConfirmReject = async (requestId: string, reason: string) => {
    try {
      const message = await moderation.rejectRequest(requestId, reason);
      closeModal();
      Alert.alert("Đã từ chối hồ sơ", message);
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể từ chối phiếu này."));
    }
  };

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="ADMIN EDITORIAL CONSOLE"
        kickerIcon="shield-crown"
        title="Kiểm Duyệt & Chấm Điểm"
        showBrandLogo
        rightSlot={<LogoutChip label="Thoát" />}
      >
        <SegmentedControl
          options={statusOptions}
          value={moderation.statusFilter}
          onChange={moderation.setStatusFilter}
          variant="dark"
        />
      </AppScreenHeader>

      <View style={[styles.typeFilterBar, { paddingHorizontal: horizontalPadding }]}>
        <ChipSelector
          options={TYPE_FILTER_OPTIONS}
          value={moderation.typeFilter}
          onChange={moderation.setTypeFilter}
          tone="primary"
          layout="scroll"
        />
      </View>

      {moderation.loading && !moderation.refreshing ? (
        <LoadingView message="Đang đồng bộ hàng đợi kiểm duyệt..." />
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: 10,
            paddingBottom: 40,
            alignItems: "center",
          }}
          refreshControl={
            <RefreshControl
              refreshing={moderation.refreshing}
              onRefresh={moderation.refreshQueue}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
            {moderation.visibleRequests.length === 0 ? (
              <EmptyStateCard
                iconName="checkmark-done-circle"
                iconColor={COLORS.success}
                iconBgColor="#E7F6EC"
                title="Không có phiếu nào ở mục này"
                description="Toàn bộ yêu cầu từ Chủ quán đã được hội đồng biên tập xử lý sạch sẽ!"
              />
            ) : (
              moderation.visibleRequests.map((request) => (
                <ModerationQueueCard
                  key={request.id}
                  request={request}
                  onViewTargetShop={handleViewTargetShop}
                  onOpenApprove={handleOpenApprove}
                  onOpenReject={handleOpenReject}
                />
              ))
            )}
          </View>
        </ScrollView>
      )}

      <AdminScoringModal
        visible={activeModal?.kind === "approve"}
        request={activeModal?.kind === "approve" ? activeModal.request : null}
        submitting={moderation.submittingApprove}
        onClose={closeModal}
        onConfirmApprove={handleConfirmApprove}
      />
      <AdminRejectModal
        visible={activeModal?.kind === "reject"}
        request={activeModal?.kind === "reject" ? activeModal.request : null}
        submitting={moderation.submittingReject}
        onClose={closeModal}
        onConfirmReject={handleConfirmReject}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  typeFilterBar: {
    paddingTop: 12,
    paddingBottom: 4,
  },
});

import React, { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  AdminDecisionMode,
  AdminRejectModal,
  AdminScoringModal,
  AuditLogModal,
  ModerationQueueCard,
} from "../../components/admin";
import {
  AppScreenHeader,
  ChipOption,
  ChipSelector,
  EmptyStateCard,
  LoadingView,
  LogoutChip,
  NotificationBell,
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
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "NEEDS_REVISION", label: "Bổ sung" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Từ chối" },
];

const TYPE_FILTER_OPTIONS: ChipOption<string>[] = [
  { value: "ALL", label: "Tất cả loại đơn" },
  { value: "NEW_SHOP_SUBMISSION", label: "Quán mới" },
  { value: "CLAIM_EXISTING_SHOP", label: "Nhận quán" },
  { value: "UPDATE_SHOP_INFO", label: "Đổi thông tin" },
];

type ActiveModal =
  | { kind: "approve" | "reject" | "revision" | "history"; request: ModerationRequestItem }
  | null;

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
  const handleOpenRevision = useCallback(
    (request: ModerationRequestItem) => setActiveModal({ kind: "revision", request }),
    []
  );
  const handleOpenHistory = useCallback(
    (request: ModerationRequestItem) => setActiveModal({ kind: "history", request }),
    []
  );
  const closeModal = () => setActiveModal(null);
  const decisionMode: AdminDecisionMode =
    activeModal?.kind === "revision" ? "revision" : "reject";

  const handleConfirmApprove = async (
    requestId: string,
    payload: ApproveModerationPayload
  ) => {
    try {
      const message = await moderation.approveRequest(requestId, payload);
      closeModal();
      Alert.alert("Đã duyệt", message);
    } catch (error) {
      Alert.alert("Lỗi phê duyệt", getApiErrorMessage(error, "Không thể duyệt đơn này."));
    }
  };

  const handleConfirmDecision = async (requestId: string, reason: string) => {
    const isRevision = decisionMode === "revision";
    try {
      const message = isRevision
        ? await moderation.requestRevision(requestId, reason)
        : await moderation.rejectRequest(requestId, reason);
      closeModal();
      Alert.alert(isRevision ? "Đã gửi yêu cầu bổ sung" : "Đã từ chối đơn", message);
    } catch (error) {
      Alert.alert(
        "Lỗi",
        getApiErrorMessage(
          error,
          isRevision ? "Không thể gửi yêu cầu bổ sung." : "Không thể từ chối đơn này."
        )
      );
    }
  };

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="Quản trị"
        kickerIcon="shield-crown"
        title="Kiểm duyệt & chấm điểm"
        showBrandLogo
        rightSlot={
          <View style={styles.headerActions}>
            <NotificationBell />
            <LogoutChip label="Thoát" />
          </View>
        }
      >
        <SegmentedControl
          options={statusOptions}
          value={moderation.statusFilter}
          onChange={moderation.setStatusFilter}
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
        <LoadingView message="Đang tải hàng đợi kiểm duyệt…" />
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
                iconBgColor={COLORS.successSoft}
                title="Không có đơn nào ở mục này"
                description="Đơn mới từ chủ quán sẽ hiện ở đây, kèm thông báo cho bạn."
              />
            ) : (
              moderation.visibleRequests.map((request) => (
                <ModerationQueueCard
                  key={request.id}
                  request={request}
                  onViewTargetShop={handleViewTargetShop}
                  onOpenApprove={handleOpenApprove}
                  onOpenReject={handleOpenReject}
                  onOpenRevision={handleOpenRevision}
                  onOpenHistory={handleOpenHistory}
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
        visible={activeModal?.kind === "reject" || activeModal?.kind === "revision"}
        mode={decisionMode}
        request={
          activeModal?.kind === "reject" || activeModal?.kind === "revision"
            ? activeModal.request
            : null
        }
        submitting={
          decisionMode === "revision"
            ? moderation.submittingRevision
            : moderation.submittingReject
        }
        onClose={closeModal}
        onConfirm={handleConfirmDecision}
      />
      <AuditLogModal
        request={activeModal?.kind === "history" ? activeModal.request : null}
        onClose={closeModal}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  typeFilterBar: {
    paddingTop: 12,
    paddingBottom: 4,
  },
});

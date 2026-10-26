import React, { ComponentRef, useEffect, useRef, useState } from "react";
import { RouteProp, useRoute } from "@react-navigation/native";
import { OwnerTabParamList } from "../../navigation/types";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "../../components/ui/Text";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  ModerationHistoryCard,
  ResubmitRequestModal,
  SubmitShopForm,
} from "../../components/owner";
import { ModerationRequestItem } from "../../types/api.types";
import {
  AppScreenHeader,
  EmptyStateCard,
  SegmentedControl,
  SegmentOption,
  StatStrip,
} from "../../components/ui";
import { useMerchantSubmissions, useResponsive, useSubmitShopForm } from "../../hooks";
import { COLORS } from "../../theme/theme";

type SubTab = "FORM" | "HISTORY";

export const OwnerSubmitShopScreen: React.FC = () => {
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const route = useRoute<RouteProp<OwnerTabParamList, "OwnerSubmitTab">>();
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("FORM");
  // Mở thẳng Lịch sử phiếu khi đến từ thông báo kết quả duyệt.
  const requestedSubTab = route.params?.initialSubTab;
  useEffect(() => {
    if (requestedSubTab) setActiveSubTab(requestedSubTab);
  }, [requestedSubTab]);
  const submissions = useMerchantSubmissions();
  const form = useSubmitShopForm();
  const formScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const { pendingCount, approvedCount, totalCount, needsRevisionCount } = submissions.stats;
  const [resubmitting, setResubmitting] = useState<ModerationRequestItem | null>(null);

  const handleResubmit = async (requestId: string, payload: Record<string, unknown>) => {
    try {
      await submissions.resubmitRequest(requestId, payload);
      setResubmitting(null);
      Alert.alert("Đã gửi lại đơn", "Đơn của bạn đã quay lại hàng đợi chờ Admin duyệt.");
    } catch (error) {
      Alert.alert("Không thể gửi lại", getApiErrorMessage(error, "Vui lòng thử lại."));
      throw error;
    }
  };

  const confirmCancel = (request: ModerationRequestItem) => {
    Alert.alert("Rút đơn này?", "Đơn sẽ chuyển sang trạng thái Đã rút và Admin không xét duyệt nữa.", [
      { text: "Giữ lại", style: "cancel" },
      {
        text: "Rút đơn",
        style: "destructive",
        onPress: async () => {
          try {
            await submissions.cancelRequest(request.id);
          } catch (error) {
            Alert.alert("Không thể rút đơn", getApiErrorMessage(error, "Vui lòng thử lại."));
          }
        },
      },
    ]);
  };

  const tabOptions: SegmentOption<SubTab>[] = [
    {
      value: "FORM",
      label: "Đề xuất quán mới",
      icon: "add-circle-outline",
      activeIcon: "add-circle",
    },
    {
      value: "HISTORY",
      label: "Lịch sử phiếu",
      icon: "document-text-outline",
      activeIcon: "document-text",
      badgeCount: totalCount,
    },
  ];

  const handleSubmitNewShop = async () => {
    const payload = form.buildPayload();
    if (!payload) {
      Alert.alert(
        "Thiếu thông tin bắt buộc",
        "Vui lòng nhập đầy đủ Tên quán cà phê và Địa chỉ chi tiết tại Hà Nội."
      );
      return;
    }
    try {
      const message = await submissions.submitNewShop(payload);
      Alert.alert("Đã gửi hồ sơ quán mới!", message);
      form.resetIdentity();
      setActiveSubTab("HISTORY");
    } catch (error) {
      Alert.alert(
        "Lỗi gửi hồ sơ",
        getApiErrorMessage(
          error,
          "Không thể gửi hồ sơ quán mới. Vui lòng kiểm tra lại dữ liệu."
        )
      );
    }
  };

  const contentStyle = {
    paddingHorizontal: horizontalPadding,
    paddingTop: 14,
    alignItems: "center" as const,
  };

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="Chủ quán"
        title="Đề xuất quán & tiến độ duyệt"
        rightSlot={
          pendingCount > 0 ? (
            <View style={styles.pendingCountPill}>
              <View style={styles.pendingDot} />
              <Text style={styles.pendingCountText} numberOfLines={1}>
                {pendingCount} chờ duyệt
              </Text>
            </View>
          ) : null
        }
      >
        <SegmentedControl
          options={tabOptions}
          value={activeSubTab}
          onChange={setActiveSubTab}
        />
      </AppScreenHeader>

      {activeSubTab === "FORM" ? (
        <ScrollView
          ref={formScrollRef}
          contentContainerStyle={[contentStyle, { paddingBottom: 44 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
            <SubmitShopForm
              form={form}
              submitting={submissions.submitting}
              onSubmit={handleSubmitNewShop}
              onStepChange={() => formScrollRef.current?.scrollTo({ y: 0, animated: true })}
            />
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={[contentStyle, { paddingBottom: 40 }]}
          refreshControl={
            <RefreshControl
              refreshing={submissions.refreshing}
              onRefresh={submissions.refreshRequests}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 12 }}>
            <StatStrip
              items={[
                { value: totalCount, label: "Tổng số phiếu" },
                { value: pendingCount, label: "Đang chờ duyệt", color: COLORS.warning },
                { value: approvedCount, label: "Đã phê duyệt", color: COLORS.success },
                ...(needsRevisionCount > 0
                  ? [{ value: needsRevisionCount, label: "Cần bổ sung", color: COLORS.info }]
                  : []),
              ]}
            />

            {submissions.loadingHistory && !submissions.refreshing ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : submissions.myRequests.length === 0 ? (
              <EmptyStateCard
                title="Chưa có phiếu kiểm duyệt nào"
                description="Các đơn đề xuất quán mới, nhận quán hoặc đổi thông tin của bạn sẽ hiện ở đây."
              />
            ) : (
              submissions.myRequests.map((request) => (
                <ModerationHistoryCard
                  key={request.id}
                  request={request}
                  onCancel={confirmCancel}
                  onResubmit={setResubmitting}
                />
              ))
            )}
          </View>
        </ScrollView>
      )}

      <ResubmitRequestModal
        request={resubmitting}
        submitting={submissions.resubmitting}
        onClose={() => setResubmitting(null)}
        onSubmit={handleResubmit}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pendingCountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pendingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.warning,
  },
  pendingCountText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.warning,
  },
});

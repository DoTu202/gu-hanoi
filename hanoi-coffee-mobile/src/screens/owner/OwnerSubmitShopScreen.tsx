import React, { useEffect, useState } from "react";
import { RouteProp, useRoute } from "@react-navigation/native";
import { OwnerTabParamList } from "../../navigation/types";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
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
      label: "Đề Xuất Quán Mới",
      icon: "add-circle-outline",
      activeIcon: "add-circle",
    },
    {
      value: "HISTORY",
      label: "Lịch Sử Phiếu",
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
        kicker="MERCHANT SUBMISSIONS · POSTGIS"
        title="Đề Xuất Quán & Tiến Độ Duyệt"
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
          variant="dark"
        />
      </AppScreenHeader>

      {activeSubTab === "FORM" ? (
        <ScrollView contentContainerStyle={[contentStyle, { paddingBottom: 44 }]}>
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
            <SubmitShopForm
              form={form}
              submitting={submissions.submitting}
              onSubmit={handleSubmitNewShop}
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
                  ? [{ value: needsRevisionCount, label: "Cần bổ sung", color: "#4338CA" }]
                  : []),
              ]}
            />

            {submissions.loadingHistory && !submissions.refreshing ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : submissions.myRequests.length === 0 ? (
              <EmptyStateCard
                title="Chưa có phiếu kiểm duyệt nào"
                description="Các yêu cầu Đề xuất quán mới, Claim quán hoặc Cập nhật thông tin vận hành của bạn sẽ hiển thị tại đây."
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
    backgroundColor: "rgba(253, 230, 138, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(253, 230, 138, 0.4)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pendingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#FDE68A",
  },
  pendingCountText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FDE68A",
  },
});

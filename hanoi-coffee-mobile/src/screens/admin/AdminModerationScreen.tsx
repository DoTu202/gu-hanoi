import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { apiClient } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import {
  ApproveModerationPayload,
  ModerationRequestItem,
  ModerationRequestType,
  ModerationStatus,
} from "../../types/api.types";

const APP_LOGO = require("../../../assets/icon.png");

const SCORE_PRESETS = ["8.5", "8.8", "9.0", "9.2", "9.5"];

function getRequestMeta(type: ModerationRequestType) {
  switch (type) {
    case "NEW_SHOP_SUBMISSION":
      return {
        labelVi: "Đề Xuất Quán Mới",
        icon: "storefront-outline" as const,
        bg: "#FDF3EE",
        color: COLORS.accent,
      };
    case "CLAIM_EXISTING_SHOP":
      return {
        labelVi: "Claim Quyền Sở Hữu",
        icon: "key-outline" as const,
        bg: "#FEF3C7",
        color: "#B45309",
      };
    default:
      return {
        labelVi: "Cập Nhật Vận Hành",
        icon: "options-outline" as const,
        bg: "#E0F2FE",
        color: "#0369A1",
      };
  }
}

export const AdminModerationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { logout } = useAuth();
  const { rf, horizontalPadding, contentMaxWidth } = useResponsive();

  const [statusFilter, setStatusFilter] =
    useState<ModerationStatus>("PENDING");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [requests, setRequests] = useState<ModerationRequestItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Modal Phê duyệt & Chấm điểm 3 trụ cột (@bemycoffee.hn)
  const [approveModalVisible, setApproveModalVisible] =
    useState<boolean>(false);
  const [selectedRequest, setSelectedRequest] =
    useState<ModerationRequestItem | null>(null);
  const [drinkScore, setDrinkScore] = useState<string>("9.0");
  const [serviceScore, setServiceScore] = useState<string>("8.8");
  const [spaceScore, setSpaceScore] = useState<string>("9.2");
  const [editorialMarkdown, setEditorialMarkdown] = useState<string>(
    "Không gian có gu thẩm mỹ rõ nét, chiết xuất cà phê cân bằng và đội ngũ Barista nhiệt tình. Đạt chuẩn xuất bản @bemycoffee.hn."
  );
  const [adminNotes, setAdminNotes] = useState<string>(
    "Đã kiểm tra thực tế và phê duyệt xuất bản lên Bản đồ PostGIS."
  );
  const [submittingApprove, setSubmittingApprove] = useState<boolean>(false);

  // Modal Từ chối phiếu
  const [rejectModalVisible, setRejectModalVisible] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>(
    "Vui lòng bổ sung địa chỉ số nhà cụ thể và xác nhận lại khung giờ mở cửa thực tế của quán."
  );
  const [submittingReject, setSubmittingReject] = useState<boolean>(false);

  const fetchQueue = useCallback(
    async (filter: ModerationStatus = statusFilter) => {
      setLoading(true);
      try {
        const res = await apiClient.get("/admin/moderation-requests", {
          params: { status: filter },
        });
        const list: ModerationRequestItem[] =
          res.data?.data || res.data || [];
        setRequests(Array.isArray(list) ? list : []);
      } catch (error) {
        console.warn("Lỗi tải hàng đợi kiểm duyệt Admin:", error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    fetchQueue(statusFilter);
  }, [statusFilter, fetchQueue]);

  const handleOpenApprove = (req: ModerationRequestItem) => {
    setSelectedRequest(req);
    setDrinkScore("9.0");
    setServiceScore("8.8");
    setSpaceScore("9.2");
    setApproveModalVisible(true);
  };

  const handleConfirmApprove = async () => {
    if (!selectedRequest) return;
    setSubmittingApprove(true);
    try {
      const payload: ApproveModerationPayload = {
        adminNotes: adminNotes.trim() || undefined,
      };

      if (selectedRequest.requestType === "NEW_SHOP_SUBMISSION") {
        payload.drinkScore = Number(drinkScore) || 8.8;
        payload.serviceScore = Number(serviceScore) || 8.8;
        payload.spaceScore = Number(spaceScore) || 8.8;
        payload.editorialMarkdown = editorialMarkdown.trim();
      }

      const res = await apiClient.post(
        `/admin/moderation-requests/${selectedRequest.id}/approve`,
        payload
      );

      setApproveModalVisible(false);
      Alert.alert(
        "Đã phê duyệt & Xuất bản!",
        res.data?.message ||
        "Hồ sơ đã được duyệt và cập nhật trực tiếp lên cơ sở dữ liệu PostGIS."
      );
      fetchQueue(statusFilter);
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message || "Không thể phê duyệt phiếu này.";
      Alert.alert(
        "Lỗi phê duyệt",
        Array.isArray(errMsg) ? errMsg.join("\n") : errMsg
      );
    } finally {
      setSubmittingApprove(false);
    }
  };

  const handleOpenReject = (req: ModerationRequestItem) => {
    setSelectedRequest(req);
    setRejectModalVisible(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedRequest) return;
    if (!rejectionReason.trim()) {
      Alert.alert("Nhập lý do", "Vui lòng nhập lý do từ chối cho Chủ quán.");
      return;
    }

    setSubmittingReject(true);
    try {
      const res = await apiClient.post(
        `/admin/moderation-requests/${selectedRequest.id}/reject`,
        {
          rejectionReason: rejectionReason.trim(),
        }
      );
      setRejectModalVisible(false);
      Alert.alert(
        "Đã từ chối hồ sơ",
        res.data?.message || "Đã gửi phản hồi yêu cầu chỉnh sửa cho Chủ quán."
      );
      fetchQueue(statusFilter);
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message || "Không thể từ chối phiếu này.";
      Alert.alert("Lỗi", Array.isArray(errMsg) ? errMsg.join("\n") : errMsg);
    } finally {
      setSubmittingReject(false);
    }
  };

  const computedOverallPreview = (
    (Number(drinkScore) || 0) * 0.45 +
    (Number(serviceScore) || 0) * 0.35 +
    (Number(spaceScore) || 0) * 0.2
  ).toFixed(1);

  const visibleRequests = requests.filter((r) =>
    typeFilter === "ALL" ? true : r.requestType === typeFilter
  );

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* HEADER BIÊN TẬP VIÊN TÔNG ESPRESSO ĐỒNG BỘ THƯƠNG HIỆU */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <View style={styles.brandRow}>
            <Image source={APP_LOGO} style={styles.brandLogo} />
            <View>
              <View style={styles.kickerRow}>
                <MaterialCommunityIcons
                  name="shield-crown"
                  size={13}
                  color="#FDE68A"
                />
                <Text style={styles.kickerText}>
                  ADMIN EDITORIAL CONSOLE
                </Text>
              </View>
              <Text style={[styles.headerTitle, { fontSize: rf(19) }]}>
                Kiểm Duyệt & Chấm Điểm
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.logoutChip}
            onPress={() => logout()}
            activeOpacity={0.85}
          >
            <Ionicons name="log-out-outline" size={15} color="#FCA5A5" />
            <Text style={styles.logoutChipText}>Thoát</Text>
          </TouchableOpacity>
        </View>

        {/* Bộ lọc trạng thái: PENDING / APPROVED / REJECTED */}
        <View style={styles.filterTabs}>
          {(["PENDING", "APPROVED", "REJECTED"] as ModerationStatus[]).map(
            (st) => {
              const active = statusFilter === st;
              const label =
                st === "PENDING"
                  ? "Chờ Duyệt"
                  : st === "APPROVED"
                    ? "Đã Duyệt"
                    : "Từ Chối";
              return (
                <TouchableOpacity
                  key={st}
                  style={[styles.filterBtn, active && styles.filterBtnActive]}
                  onPress={() => setStatusFilter(st)}
                >
                  <Text
                    style={[
                      styles.filterBtnText,
                      active && styles.filterBtnTextActive,
                    ]}
                  >
                    {label}
                    {active ? ` (${requests.length})` : ""}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>
      </View>

      {/* THANH LỌC LOẠI PHIẾU NHANH */}
      <View
        style={[
          styles.typeFilterBar,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {[
            { code: "ALL", label: "Tất cả loại phiếu" },
            { code: "NEW_SHOP_SUBMISSION", label: "Quán mới" },
            { code: "CLAIM_EXISTING_SHOP", label: "Claim chủ quán" },
            { code: "UPDATE_SHOP_INFO", label: "Cập nhật vận hành" },
          ].map((item) => {
            const active = typeFilter === item.code;
            return (
              <TouchableOpacity
                key={item.code}
                style={[
                  styles.typeFilterChip,
                  active && styles.typeFilterChipActive,
                ]}
                onPress={() => setTypeFilter(item.code)}
              >
                <Text
                  style={[
                    styles.typeFilterChipText,
                    active && styles.typeFilterChipTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>
            Đang đồng bộ hàng đợi kiểm duyệt...
          </Text>
        </View>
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
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchQueue(statusFilter);
              }}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
            {visibleRequests.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyCheckCircle}>
                  <Ionicons
                    name="checkmark-done-circle"
                    size={42}
                    color={COLORS.success}
                  />
                </View>
                <Text style={styles.emptyTitle}>
                  Không có phiếu nào ở mục này
                </Text>
                <Text style={styles.emptySub}>
                  Toàn bộ yêu cầu từ Chủ quán đã được hội đồng biên tập xử lý
                  sạch sẽ!
                </Text>
              </View>
            ) : (
              visibleRequests.map((req) => {
                const payload = req.submittedPayload || {};
                const displayTitle =
                  req.targetShop?.name || payload.name || "Yêu cầu hệ thống";
                const displayDistrict =
                  req.targetShop?.district || payload.district || "Hà Nội";
                const meta = getRequestMeta(req.requestType);

                return (
                  <View key={req.id} style={styles.queueCard}>
                    <View style={styles.queueHeader}>
                      <View
                        style={[
                          styles.typePill,
                          { backgroundColor: meta.bg },
                        ]}
                      >
                        <Ionicons
                          name={meta.icon}
                          size={13}
                          color={meta.color}
                        />
                        <Text
                          style={[
                            styles.typePillText,
                            { color: meta.color },
                          ]}
                        >
                          {meta.labelVi}
                        </Text>
                      </View>
                      <Text style={styles.dateText}>
                        {new Date(req.createdAt).toLocaleString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </Text>
                    </View>

                    <View style={styles.shopTitleRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.shopName}>{displayTitle}</Text>
                        <View style={styles.districtRow}>
                          <Ionicons
                            name="location"
                            size={13}
                            color={COLORS.accent}
                          />
                          <Text style={styles.districtText}>
                            Quận {displayDistrict}
                            {(payload.addressLine ||
                              req.targetShop?.addressLine) &&
                              ` · ${payload.addressLine ||
                              req.targetShop?.addressLine
                              }`}
                          </Text>
                        </View>
                      </View>

                      {req.targetShop?.slug && (
                        <TouchableOpacity
                          style={styles.viewTargetBtn}
                          onPress={() =>
                            navigation.navigate("ShopDetail", {
                              slug: req.targetShop?.slug,
                            })
                          }
                        >
                          <Ionicons
                            name="open-outline"
                            size={14}
                            color={COLORS.primary}
                          />
                          <Text style={styles.viewTargetBtnText}>
                            Xem quán
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* THÔNG TIN NGƯỜI GỬI */}
                    <View style={styles.requesterStrip}>
                      <Ionicons
                        name="person-circle-outline"
                        size={18}
                        color={COLORS.primary}
                      />
                      <Text style={styles.requesterText} numberOfLines={1}>
                        Người gửi:{" "}
                        <Text style={{ fontWeight: "800" }}>
                          {req.requester?.fullName || "Chủ quán"}
                        </Text>{" "}
                        ({req.requester?.email || "owner@hanoicoffee.vn"})
                      </Text>
                    </View>

                    {/* BẢNG CHI TIẾT DỮ LIỆU ĐỀ XUẤT (VISUAL PAYLOAD GRID) */}
                    <View style={styles.payloadBox}>
                      <Text style={styles.payloadHeader}>
                        CHI TIẾT DỮ LIỆU ĐỀ XUẤT
                      </Text>

                      <View style={styles.payloadPillsRow}>
                        {(payload.openTime || payload.closeTime) && (
                          <View style={styles.payloadAttrChip}>
                            <Ionicons
                              name="time-outline"
                              size={13}
                              color={COLORS.primary}
                            />
                            <Text style={styles.payloadAttrText}>
                              {payload.openTime} – {payload.closeTime}
                            </Text>
                          </View>
                        )}

                        {payload.priceMin && payload.priceMax && (
                          <View style={styles.payloadAttrChip}>
                            <Ionicons
                              name="pricetag-outline"
                              size={13}
                              color={COLORS.primary}
                            />
                            <Text style={styles.payloadAttrText}>
                              {(Number(payload.priceMin) / 1000).toFixed(0)}k –{" "}
                              {(Number(payload.priceMax) / 1000).toFixed(0)}k
                            </Text>
                          </View>
                        )}

                        {payload.wifiPassword && (
                          <View style={styles.payloadAttrChip}>
                            <Ionicons
                              name="wifi-outline"
                              size={13}
                              color={COLORS.accent}
                            />
                            <Text style={styles.payloadAttrText}>
                              Wi-Fi: {payload.wifiPassword}
                            </Text>
                          </View>
                        )}

                        {payload.hasCarParking !== undefined && (
                          <View style={styles.payloadAttrChip}>
                            <Ionicons
                              name="car-outline"
                              size={13}
                              color={
                                payload.hasCarParking
                                  ? COLORS.success
                                  : COLORS.textMuted
                              }
                            />
                            <Text style={styles.payloadAttrText}>
                              {payload.hasCarParking
                                ? "Đỗ Ô tô"
                                : "Chỉ xe máy"}
                            </Text>
                          </View>
                        )}
                      </View>

                      {payload.ownerAnnouncementMarkdown && (
                        <View style={styles.payloadQuoteBox}>
                          <Text style={styles.payloadQuoteLabel}>
                            Thông báo ghim mới:
                          </Text>
                          <Text style={styles.payloadQuoteText}>
                            "{payload.ownerAnnouncementMarkdown}"
                          </Text>
                        </View>
                      )}

                      {payload.proofNote && (
                        <View style={styles.payloadQuoteBox}>
                          <Text style={styles.payloadQuoteLabel}>
                            Minh chứng chủ sở hữu:
                          </Text>
                          <Text style={styles.payloadQuoteText}>
                            "{payload.proofNote}"
                          </Text>
                        </View>
                      )}

                      {(payload.shortSummary || payload.ownerNotes) && (
                        <View style={styles.payloadQuoteBox}>
                          <Text style={styles.payloadQuoteLabel}>
                            Mô tả không gian & Điểm nhấn:
                          </Text>
                          <Text style={styles.payloadQuoteText}>
                            "{payload.shortSummary || payload.ownerNotes}"
                          </Text>
                        </View>
                      )}

                      {Array.isArray(payload.signatureDrinks) &&
                        payload.signatureDrinks.length > 0 && (
                          <Text style={styles.payloadDrinksLine}>
                            <Text style={{ fontWeight: "800" }}>
                              Signature Drinks:{" "}
                            </Text>
                            {payload.signatureDrinks
                              .map((d: any) =>
                                typeof d === "string" ? d : d?.name
                              )
                              .join(" · ")}
                          </Text>
                        )}
                    </View>

                    {req.status === "PENDING" && (
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => handleOpenReject(req)}
                          activeOpacity={0.85}
                        >
                          <Ionicons
                            name="close-circle-outline"
                            size={17}
                            color="#B91C1C"
                          />
                          <Text style={styles.rejectBtnText}>Từ Chối</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleOpenApprove(req)}
                          activeOpacity={0.88}
                        >
                          <Ionicons
                            name="checkmark-circle"
                            size={17}
                            color={COLORS.white}
                          />
                          <Text style={styles.approveBtnText}>
                            {req.requestType === "NEW_SHOP_SUBMISSION"
                              ? "Chấm Điểm & Xuất Bản"
                              : "Phê Duyệt Ngay"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      )}

      {/* ===================================================================== */}
      {/* MODAL PHÊ DUYỆT & CHẤM ĐIỂM 3 TRỤ CỘT @BEMYCOFFEE.HN                  */}
      {/* ===================================================================== */}
      <Modal
        visible={approveModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setApproveModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalKicker}>
                  {selectedRequest?.requestType}
                </Text>
                <Text style={styles.modalTitle}>
                  Thẩm Định & Phê Duyệt Hồ Sơ
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setApproveModalVisible(false)}
              >
                <Ionicons name="close" size={20} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedRequest?.requestType === "NEW_SHOP_SUBMISSION" && (
                <>
                  <View style={styles.scorePreviewBanner}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.scorePreviewLabel}>
                        ĐIỂM TỔNG KẾT TỰ ĐỘNG (@BEMYCOFFEE.HN)
                      </Text>
                      <Text style={styles.scoreFormulaSub}>
                        45% Đồ uống · 35% Dịch vụ · 20% Không gian
                      </Text>
                    </View>
                    <View style={styles.scoreBigBadge}>
                      <Ionicons name="star" size={16} color="#FDE68A" />
                      <Text style={styles.scorePreviewValue}>
                        {computedOverallPreview}
                      </Text>
                    </View>
                  </View>

                  {/* Chấm điểm nhanh từng trụ cột */}
                  {[
                    {
                      label: "1. Chất lượng Đồ uống (45%)",
                      value: drinkScore,
                      setter: setDrinkScore,
                    },
                    {
                      label: "2. Thái độ Dịch vụ (35%)",
                      value: serviceScore,
                      setter: setServiceScore,
                    },
                    {
                      label: "3. Thẩm mỹ Không gian (20%)",
                      value: spaceScore,
                      setter: setSpaceScore,
                    },
                  ].map((pillar) => (
                    <View key={pillar.label} style={styles.pillarScoreBlock}>
                      <View style={styles.pillarHeaderRow}>
                        <Text style={styles.pillarLabel}>{pillar.label}</Text>
                        <TextInput
                          style={styles.pillarNumericInput}
                          value={pillar.value}
                          onChangeText={pillar.setter}
                          keyboardType="numeric"
                        />
                      </View>
                      <View style={styles.presetScoreRow}>
                        {SCORE_PRESETS.map((sp) => {
                          const active = pillar.value === sp;
                          return (
                            <TouchableOpacity
                              key={sp}
                              style={[
                                styles.scoreChip,
                                active && styles.scoreChipActive,
                              ]}
                              onPress={() => pillar.setter(sp)}
                            >
                              <Text
                                style={[
                                  styles.scoreChipText,
                                  active && styles.scoreChipTextActive,
                                ]}
                              >
                                {sp}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  ))}

                  <Text style={styles.label}>
                    Nhận xét Biên tập (Editorial Verdict hiển thị cho User)
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      { height: 68, textAlignVertical: "top" },
                    ]}
                    value={editorialMarkdown}
                    onChangeText={setEditorialMarkdown}
                    multiline
                  />
                </>
              )}

              <Text style={styles.label}>Ghi chú Kiểm duyệt gửi Chủ quán</Text>
              <TextInput
                style={styles.input}
                value={adminNotes}
                onChangeText={setAdminNotes}
              />

              <TouchableOpacity
                style={styles.confirmApproveBtn}
                onPress={handleConfirmApprove}
                disabled={submittingApprove}
              >
                {submittingApprove ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.white}
                    />
                    <Text style={styles.confirmApproveBtnText}>
                      Xác Nhận Phê Duyệt & Xuất Bản
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL TỪ CHỐI PHIẾU YÊU CẦU                                           */}
      {/* ===================================================================== */}
      <Modal
        visible={rejectModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setRejectModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Từ Chối Phiếu Yêu Cầu</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setRejectModalVisible(false)}
              >
                <Ionicons name="close" size={20} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>
              Lý do từ chối / Yêu cầu chỉnh sửa (Gửi trực tiếp cho Chủ quán):
            </Text>
            <TextInput
              style={[styles.input, { height: 84, textAlignVertical: "top" }]}
              value={rejectionReason}
              onChangeText={setRejectionReason}
              multiline
            />

            <TouchableOpacity
              style={[
                styles.confirmApproveBtn,
                { backgroundColor: "#B91C1C" },
              ]}
              onPress={handleConfirmReject}
              disabled={submittingReject}
            >
              {submittingReject ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={COLORS.white}
                  />
                  <Text style={styles.confirmApproveBtnText}>
                    Xác Nhận Từ Chối Hồ Sơ
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.textMain,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  kickerText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.9,
  },
  headerTitle: {
    fontWeight: "800",
    color: COLORS.white,
    marginTop: 1,
  },
  logoutChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  logoutChipText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FCA5A5",
  },
  filterTabs: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.09)",
    borderRadius: 14,
    padding: 4,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: 10,
  },
  filterBtnActive: {
    backgroundColor: COLORS.accent,
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#D6C7B8",
  },
  filterBtnTextActive: {
    color: COLORS.white,
    fontWeight: "800",
  },
  typeFilterBar: {
    paddingTop: 12,
    paddingBottom: 4,
  },
  typeFilterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeFilterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeFilterChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  typeFilterChipTextActive: {
    color: COLORS.white,
    fontWeight: "800",
  },
  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
  },
  emptyCheckCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#E7F6EC",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.textMain,
    marginTop: 12,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 19,
  },
  queueCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  queueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: "800",
  },
  dateText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: "600",
  },
  shopTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 8,
  },
  shopName: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  districtRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  districtText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: "600",
  },
  viewTargetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  viewTargetBtnText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.primary,
  },
  requesterStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F8F4EC",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    marginBottom: 10,
  },
  requesterText: {
    fontSize: 12,
    color: COLORS.textMain,
    flex: 1,
  },
  payloadBox: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  payloadHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  payloadPillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 8,
  },
  payloadAttrChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.card,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  payloadAttrText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  payloadQuoteBox: {
    backgroundColor: COLORS.card,
    borderRadius: 10,
    padding: 9,
    marginTop: 4,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.accent,
  },
  payloadQuoteLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
    marginBottom: 2,
  },
  payloadQuoteText: {
    fontSize: 12,
    color: COLORS.textMain,
    lineHeight: 18,
  },
  payloadDrinksLine: {
    fontSize: 12,
    color: COLORS.textMain,
    marginTop: 6,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#FEE2E2",
    paddingVertical: 12,
    borderRadius: 13,
  },
  rejectBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#B91C1C",
  },
  approveBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 13,
  },
  approveBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.white,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(35, 24, 16, 0.6)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 34 : 22,
    maxHeight: "90%",
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: "center",
    marginBottom: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalKicker: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  scorePreviewBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.textMain,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  scorePreviewLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.5,
  },
  scoreFormulaSub: {
    fontSize: 11,
    color: "#D8C8B8",
    marginTop: 2,
  },
  scoreBigBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  scorePreviewValue: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.white,
  },
  pillarScoreBlock: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillarHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  pillarLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  pillarNumericInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.primary,
    minWidth: 54,
    textAlign: "center",
  },
  presetScoreRow: {
    flexDirection: "row",
    gap: 6,
  },
  scoreChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scoreChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  scoreChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  scoreChipTextActive: {
    color: COLORS.white,
    fontWeight: "800",
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
    marginTop: 8,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textMain,
  },
  confirmApproveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 16,
    marginBottom: 8,
  },
  confirmApproveBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.white,
  },
});

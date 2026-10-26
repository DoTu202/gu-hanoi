import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { COLORS } from "../../theme/theme";
import {
  ModerationRequestItem,
  ModerationRequestType,
} from "../../types/api.types";
import { formatShortPriceRange } from "../../utils/formatters";
import { StatusBadge } from "../ui/StatusBadge";

interface ModerationQueueCardProps {
  request: ModerationRequestItem;
  onViewTargetShop: (shopId: string, slug?: string) => void;
  onOpenApprove: (request: ModerationRequestItem) => void;
  onOpenReject: (request: ModerationRequestItem) => void;
  /** Yêu cầu chủ quán sửa và gửi lại (NEEDS_REVISION). */
  onOpenRevision: (request: ModerationRequestItem) => void;
  /** Xem lịch sử thay đổi trạng thái (audit log). */
  onOpenHistory: (request: ModerationRequestItem) => void;
}

export function getModerationRequestMeta(type: ModerationRequestType) {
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

/**
 * Domain Component (Memoized): Thẻ hiển thị 1 hồ sơ trong hàng đợi kiểm duyệt của Admin (@bemycoffee.hn).
 * Trực quan hóa dữ liệu payload thành các Chip có icon thay vì hiển thị JSON thô.
 */
export const ModerationQueueCard: React.FC<ModerationQueueCardProps> =
  React.memo(
    ({
      request,
      onViewTargetShop,
      onOpenApprove,
      onOpenReject,
      onOpenRevision,
      onOpenHistory,
    }) => {
      const meta = getModerationRequestMeta(request.requestType);
      const payload = request.submittedPayload || {};
      const displayShopTitle =
        request.targetShop?.name || payload.name || "Quán cà phê đề xuất";
      const displayDistrict =
        request.targetShop?.district || payload.district || "Hà Nội";
      const displayAddress =
        request.targetShop?.addressLine ||
        payload.addressLine ||
        "Đang cập nhật địa chỉ";

      return (
        <View style={styles.reqCard}>
          {/* DÒNG NHÃN LOẠI PHIẾU & THỜI GIAN */}
          <View style={styles.reqTopRow}>
            <View style={[styles.typeBadge, { backgroundColor: meta.bg }]}>
              <Ionicons name={meta.icon} size={13} color={meta.color} />
              <Text style={[styles.typeBadgeText, { color: meta.color }]}>
                {meta.labelVi}
              </Text>
            </View>
            <View style={styles.statusAndDateRow}>
              <StatusBadge mode="moderation" status={request.status} />
            </View>
          </View>

          {/* TIÊU ĐỀ QUÁN & ĐỊA CHỈ */}
          <View style={styles.shopTitleBlock}>
            <Text style={styles.shopTitle}>{displayShopTitle}</Text>
            <View style={styles.addressRow}>
              <Ionicons
                name="location-outline"
                size={13}
                color={COLORS.accent}
              />
              <Text style={styles.addressText}>
                {displayAddress}, Quận {displayDistrict}
              </Text>
            </View>
          </View>

          {/* THÔNG TIN CHỦ QUÁN GỬI PHIẾU */}
          <View style={styles.requesterStrip}>
            <View style={styles.requesterAvatar}>
              <Ionicons name="person" size={14} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.requesterName}>
                {request.requester?.fullName || "Chủ quán đối tác"} (
                {request.requester?.businessName || "Merchant"})
              </Text>
              <Text style={styles.requesterEmail}>
                {request.requester?.email || "owner@hanoicoffee.vn"} •{" "}
                {new Date(request.createdAt).toLocaleDateString("vi-VN")}
              </Text>
            </View>
          </View>

          {/* HỘP TRỰC QUAN HÓA PAYLOAD (VISUAL DIFF / SPEC PREVIEW) */}
          <View style={styles.payloadBox}>
            <Text style={styles.payloadBoxTitle}>
              CHI TIẾT DỮ LIỆU ĐỀ XUẤT CẬP NHẬT:
            </Text>

            <View style={styles.specChipsWrap}>
              {payload.openTime ? (
                <View style={styles.specChip}>
                  <Ionicons
                    name="time-outline"
                    size={12}
                    color={COLORS.primary}
                  />
                  <Text style={styles.specChipText}>
                    {payload.openTime} – {payload.closeTime || "22:30"}
                  </Text>
                </View>
              ) : null}

              {payload.priceMin ? (
                <View style={styles.specChip}>
                  <Ionicons
                    name="cash-outline"
                    size={12}
                    color={COLORS.primary}
                  />
                  <Text style={styles.specChipText}>
                    {formatShortPriceRange(
                      Number(payload.priceMin),
                      Number(payload.priceMax || 75000)
                    )}
                  </Text>
                </View>
              ) : null}

              {payload.wifiPassword ? (
                <View style={styles.specChip}>
                  <Ionicons name="wifi" size={12} color={COLORS.accent} />
                  <Text style={styles.specChipText}>
                    Wi-Fi: {payload.wifiPassword}
                  </Text>
                </View>
              ) : null}

              {payload.hasCarParking !== undefined ? (
                <View style={styles.specChip}>
                  <Ionicons
                    name="car-outline"
                    size={12}
                    color={
                      payload.hasCarParking ? "#1E7A4C" : COLORS.textMuted
                    }
                  />
                  <Text style={styles.specChipText}>
                    {payload.hasCarParking ? "Đỗ Ô tô" : "Xe máy"}
                  </Text>
                </View>
              ) : null}

              {payload.isPetFriendly ? (
                <View style={styles.specChip}>
                  <Ionicons
                    name="paw-outline"
                    size={12}
                    color={COLORS.accent}
                  />
                  <Text style={styles.specChipText}>Pet-Friendly</Text>
                </View>
              ) : null}
            </View>

            {Array.isArray(payload.signatureDrinks) &&
            payload.signatureDrinks.length > 0 ? (
              <Text style={styles.payloadDetailLine}>
                • Món Signature: {payload.signatureDrinks.join(" • ")}
              </Text>
            ) : null}

            {payload.shortSummary ? (
              <Text style={styles.payloadDetailLine} numberOfLines={3}>
                • Mô tả không gian: "{payload.shortSummary}"
              </Text>
            ) : null}

            {payload.ownerAnnouncementMarkdown ? (
              <Text style={styles.payloadDetailLine} numberOfLines={2}>
                • Thông báo ghim mới: "{payload.ownerAnnouncementMarkdown}"
              </Text>
            ) : null}

            {payload.proofNote ? (
              <Text style={styles.payloadDetailLine} numberOfLines={3}>
                • Bằng chứng xác thực chủ quán: "{payload.proofNote}"
              </Text>
            ) : null}
          </View>

          {/* NÚT XEM QUÁN GỐC NẾU CÓ TARGET SHOP */}
          {request.targetShop?.id ? (
            <TouchableOpacity
              style={styles.previewShopLink}
              onPress={() =>
                onViewTargetShop(
                  request.targetShop!.id,
                  request.targetShop?.slug
                )
              }
            >
              <Ionicons name="open-outline" size={14} color={COLORS.primary} />
              <Text style={styles.previewShopLinkText}>
                Mở xem trang quán hiện tại trên ứng dụng
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={styles.previewShopLink}
            onPress={() => onOpenHistory(request)}
          >
            <Ionicons name="time-outline" size={14} color={COLORS.primary} />
            <Text style={styles.previewShopLinkText}>Xem lịch sử xử lý phiếu</Text>
          </TouchableOpacity>

          {/* DẢI NÚT HÀNH ĐỘNG (CHỈ HIỆN KHI PENDING): từ chối hẳn / yêu cầu bổ sung / duyệt */}
          {request.status === "PENDING" ? (
            <View style={styles.actionBtnRow}>
              <TouchableOpacity
                style={styles.rejectBtn}
                onPress={() => onOpenReject(request)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="close-circle-outline"
                  size={16}
                  color="#B91C1C"
                />
                <Text style={styles.rejectBtnText}>Từ Chối</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.revisionBtn}
                onPress={() => onOpenRevision(request)}
                activeOpacity={0.85}
              >
                <Ionicons name="create-outline" size={16} color="#4338CA" />
                <Text style={styles.revisionBtnText}>Cần Bổ Sung</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.approveBtn}
                onPress={() => onOpenApprove(request)}
                activeOpacity={0.9}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={COLORS.white}
                />
                <Text style={styles.approveBtnText}>
                  {request.requestType === "NEW_SHOP_SUBMISSION"
                    ? "Chấm Điểm & Xuất Bản"
                    : "Phê Duyệt Ngay"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.reviewedNoticeRow}>
              <Ionicons
                name={
                  request.status === "APPROVED"
                    ? "checkmark-done-circle"
                    : "information-circle"
                }
                size={16}
                color={request.status === "APPROVED" ? "#1E7A4C" : "#B91C1C"}
              />
              <Text
                style={[
                  styles.reviewedNoticeText,
                  {
                    color:
                      request.status === "APPROVED" ? "#1E7A4C" : "#B91C1C",
                  },
                ]}
              >
                {request.status === "APPROVED"
                  ? `Đã phê duyệt xuất bản • ${
                      request.adminQualityNotes || "Đạt chuẩn @bemycoffee.hn"
                    }`
                  : request.status === "NEEDS_REVISION"
                    ? `Đang chờ chủ quán bổ sung: ${request.rejectionOrRevisionReason || ""}`
                    : request.status === "CANCELLED"
                      ? "Chủ quán đã rút đơn"
                      : `Lý do từ chối: ${
                          request.rejectionOrRevisionReason || "Cần bổ sung hồ sơ"
                        }`}
              </Text>
            </View>
          )}
        </View>
      );
    }
  );

ModerationQueueCard.displayName = "ModerationQueueCard";

const styles = StyleSheet.create({
  reqCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 13,
  },
  reqTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  typeBadgeText: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  statusAndDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  shopTitleBlock: {
    marginBottom: 10,
  },
  shopTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  addressText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    flex: 1,
  },
  requesterStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "#FAF6F0",
    padding: 9,
    borderRadius: 11,
    marginBottom: 10,
  },
  requesterAvatar: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: "#EFE8DC",
    alignItems: "center",
    justifyContent: "center",
  },
  requesterName: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  requesterEmail: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  payloadBox: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  payloadBoxTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textMuted,
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  specChipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 6,
  },
  specChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  specChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  payloadDetailLine: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginTop: 3,
  },
  previewShopLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
  },
  previewShopLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  actionBtnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 13,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#FEE2E2",
  },
  rejectBtnText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#B91C1C",
  },
  revisionBtn: {
    flex: 1.2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#E0E7FF",
  },
  revisionBtnText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#4338CA",
  },
  approveBtn: {
    flex: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  approveBtnText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.white,
  },
  reviewedNoticeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  reviewedNoticeText: {
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
});

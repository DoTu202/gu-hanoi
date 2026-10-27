import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS, RADIUS, SHADOW, SPACING } from "../../theme/theme";
import {
  ModerationRequestItem,
  ModerationRequestType,
} from "../../types/api.types";
import { formatShortPriceRange } from "../../utils/formatters";
import { StatusBadge } from "../ui/StatusBadge";
import { LocationCompareMap } from "../map/LocationCompareMap";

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
        labelVi: "Đề xuất quán mới",
        icon: "storefront-outline" as const,
        bg: COLORS.brandSoft,
        color: COLORS.accent,
      };
    case "CLAIM_EXISTING_SHOP":
      return {
        labelVi: "Nhận quán",
        icon: "key-outline" as const,
        bg: COLORS.warningSoft,
        color: COLORS.warning,
      };
    default:
      return {
        labelVi: "Đổi thông tin quán",
        icon: "options-outline" as const,
        bg: COLORS.infoSoft,
        color: COLORS.info,
      };
  }
}

/**
 * Thẻ một đơn trong hàng đợi kiểm duyệt của Admin: loại đơn, quán, người gửi, nội dung đề xuất
 * (gập được) và hàng nút Từ chối / Bổ sung / Duyệt khi đơn đang chờ.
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
      const [showDetails, setShowDetails] = useState<boolean>(request.status === "PENDING");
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

          {/* NGƯỜI GỬI */}
          <View style={styles.requesterStrip}>
            <View style={styles.requesterAvatar}>
              <Ionicons name="person" size={14} color={COLORS.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.requesterName} numberOfLines={1}>
                {request.requester?.fullName || "Chủ quán"}
                {request.requester?.businessName ? ` · ${request.requester.businessName}` : ""}
              </Text>
              <Text style={styles.requesterEmail} numberOfLines={1}>
                {[request.requester?.email, new Date(request.createdAt).toLocaleDateString("vi-VN")]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>

          {/* NỘI DUNG ĐỀ XUẤT: mở sẵn khi đơn đang chờ, gập lại khi đã xử lý */}
          <TouchableOpacity
            style={styles.detailsToggle}
            onPress={() => setShowDetails((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showDetails }}
          >
            <Text style={styles.payloadBoxTitle}>Nội dung đề xuất</Text>
            <Ionicons
              name={showDetails ? "chevron-up" : "chevron-down"}
              size={16}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>
          {showDetails ? (
          <View style={styles.payloadBox}>

            {request.requestType === "UPDATE_SHOP_INFO" &&
            (payload.name || payload.addressLine || payload.district) ? (
              <View style={styles.identityBox}>
                {payload.name ? (
                  <Text style={styles.payloadDetailLine}>
                    • Tên: {request.targetShop?.name} →{" "}
                    <Text style={styles.identityNew}>{payload.name}</Text>
                  </Text>
                ) : null}
                {payload.addressLine || payload.district ? (
                  <Text style={styles.payloadDetailLine}>
                    • Địa chỉ mới:{" "}
                    <Text style={styles.identityNew}>
                      {[payload.addressLine, payload.district && `Quận ${payload.district}`]
                        .filter(Boolean)
                        .join(", ")}
                    </Text>
                  </Text>
                ) : null}
              </View>
            ) : null}

            {request.requestType === "UPDATE_SHOP_INFO" &&
            payload.lat !== undefined &&
            request.targetShop?.latitude !== undefined &&
            request.targetShop?.longitude !== undefined ? (
              <LocationCompareMap
                current={{
                  lat: request.targetShop.latitude,
                  lng: request.targetShop.longitude,
                }}
                proposed={{ lat: Number(payload.lat), lng: Number(payload.lng) }}
              />
            ) : null}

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
                      payload.hasCarParking ? COLORS.success : COLORS.textMuted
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
          ) : null}

          <View style={styles.linkRow}>
            {request.targetShop?.id ? (
              <TouchableOpacity
                style={styles.previewShopLink}
                onPress={() =>
                  onViewTargetShop(request.targetShop!.id, request.targetShop?.slug)
                }
              >
                <Ionicons name="open-outline" size={14} color={COLORS.accent} />
                <Text style={styles.previewShopLinkText}>Trang quán hiện tại</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity style={styles.previewShopLink} onPress={() => onOpenHistory(request)}>
              <Ionicons name="time-outline" size={14} color={COLORS.accent} />
              <Text style={styles.previewShopLinkText}>Lịch sử xử lý</Text>
            </TouchableOpacity>
          </View>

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
                  color={COLORS.danger}
                />
                <Text style={styles.rejectBtnText}>Từ chối</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.revisionBtn}
                onPress={() => onOpenRevision(request)}
                activeOpacity={0.85}
              >
                <Ionicons name="create-outline" size={16} color={COLORS.info} />
                <Text style={styles.revisionBtnText}>Bổ sung</Text>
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
                  {request.requestType === "NEW_SHOP_SUBMISSION" ? "Chấm điểm & đăng" : "Duyệt"}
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
                color={request.status === "APPROVED" ? COLORS.success : COLORS.danger}
              />
              <Text
                style={[
                  styles.reviewedNoticeText,
                  {
                    color:
                      request.status === "APPROVED" ? COLORS.success : COLORS.danger,
                  },
                ]}
              >
                {request.status === "APPROVED"
                  ? `Đã duyệt${request.adminQualityNotes ? ` · ${request.adminQualityNotes}` : ""}`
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
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.card,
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
    fontWeight: "700",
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
    fontWeight: "700",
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
    backgroundColor: COLORS.background,
    padding: 9,
    borderRadius: 11,
    marginBottom: 10,
  },
  requesterAvatar: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.subtle,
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
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMain,
  },
  detailsToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  linkRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md },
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
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.accent,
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
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerSoft,
  },
  rejectBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.danger,
  },
  revisionBtn: {
    flex: 1.2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.infoSoft,
  },
  revisionBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.info,
  },
  approveBtn: {
    flex: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  approveBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.onPrimary,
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
  identityBox: { gap: 2, marginBottom: 6 },
  identityNew: { fontWeight: "700", color: COLORS.accent },
});

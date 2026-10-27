import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import {
  ModerationRequestItem,
  ModerationRequestType,
} from "../../types/api.types";
import { StatusBadge } from "../ui/StatusBadge";

interface ModerationHistoryCardProps {
  request: ModerationRequestItem;
  /** Rút đơn (khi đơn còn PENDING hoặc NEEDS_REVISION). */
  onCancel?: (request: ModerationRequestItem) => void;
  /** Mở form sửa và gửi lại (khi Admin yêu cầu bổ sung). */
  onResubmit?: (request: ModerationRequestItem) => void;
}

function getRequestTypeMeta(type: ModerationRequestType) {
  switch (type) {
    case "NEW_SHOP_SUBMISSION":
      return {
        labelVi: "Đề xuất quán mới",
        icon: "storefront-outline" as const,
        color: COLORS.accent,
      };
    case "CLAIM_EXISTING_SHOP":
      return {
        labelVi: "Nhận quán",
        icon: "key-outline" as const,
        color: COLORS.primary,
      };
    default:
      return {
        labelVi: "Đổi thông tin quán",
        icon: "options-outline" as const,
        color: COLORS.info,
      };
  }
}

/**
 * Domain Component (Memoized): Thẻ hiển thị 1 phiếu kiểm duyệt trong tab Lịch sử của Chủ Quán.
 */
export const ModerationHistoryCard: React.FC<ModerationHistoryCardProps> =
  React.memo(({ request, onCancel, onResubmit }) => {
    const canCancel = request.status === "PENDING" || request.status === "NEEDS_REVISION";
    const canResubmit = request.status === "NEEDS_REVISION";
    const meta = getRequestTypeMeta(request.requestType);
    const payload = request.submittedPayload || {};
    const displayShopName =
      request.targetShop?.name || payload.name || "Hồ sơ quán cà phê";

    return (
      <View style={styles.historyCard}>
        <View style={styles.historyTopRow}>
          <View style={styles.typePill}>
            <Ionicons name={meta.icon} size={13} color={meta.color} />
            <Text style={[styles.typePillText, { color: meta.color }]}>
              {meta.labelVi}
            </Text>
          </View>
          <StatusBadge mode="moderation" status={request.status} />
        </View>

        <Text style={styles.historyShopTitle}>{displayShopName}</Text>
        <Text style={styles.historyTimeText}>
          Gửi lúc: {new Date(request.createdAt).toLocaleString("vi-VN")}
        </Text>

        {/* TÓM TẮT DỮ LIỆU ĐÃ GỬI */}
        <View style={styles.payloadSummaryBox}>
          {payload.name && request.requestType === "UPDATE_SHOP_INFO" ? (
            <Text style={styles.payloadLine}>• Tên mới: {payload.name}</Text>
          ) : null}
          {payload.district || payload.addressLine ? (
            <Text style={styles.payloadLine}>
              • Khu vực: {[payload.addressLine, payload.district && `Quận ${payload.district}`]
                .filter(Boolean)
                .join(", ")}
            </Text>
          ) : null}
          {payload.lat !== undefined && request.requestType === "UPDATE_SHOP_INFO" ? (
            <Text style={styles.payloadLine}>• Đổi vị trí ghim trên bản đồ</Text>
          ) : null}
          {payload.openTime ? (
            <Text style={styles.payloadLine}>
              • Giờ mở cửa: {payload.openTime} – {payload.closeTime}
            </Text>
          ) : null}
          {payload.wifiPassword ? (
            <Text style={styles.payloadLine}>
              • Mật khẩu Wi-Fi: {payload.wifiPassword}
            </Text>
          ) : null}
          {payload.ownerAnnouncementMarkdown ? (
            <Text style={styles.payloadLine} numberOfLines={2}>
              • Thông báo ghim: "{payload.ownerAnnouncementMarkdown}"
            </Text>
          ) : null}
          {payload.proofNote ? (
            <Text style={styles.payloadLine} numberOfLines={2}>
              • Xác minh chủ quán: "{payload.proofNote}"
            </Text>
          ) : null}
        </View>

        {request.adminQualityNotes ? (
          <View style={styles.adminFeedbackBox}>
            <Ionicons
              name="ribbon-outline"
              size={14}
              color={COLORS.primary}
            />
            <Text style={styles.adminFeedbackText}>
              Ghi chú từ Admin: {request.adminQualityNotes}
            </Text>
          </View>
        ) : null}

        {request.rejectionOrRevisionReason ? (
          <View style={styles.rejectFeedbackBox}>
            <Ionicons name="alert-circle" size={14} color={COLORS.danger} />
            <Text style={styles.rejectFeedbackText}>
              {request.status === "REJECTED" ? "Lý do từ chối" : "Admin yêu cầu bổ sung"}:{" "}
              {request.rejectionOrRevisionReason}
            </Text>
          </View>
        ) : null}

        {(canResubmit && onResubmit) || (canCancel && onCancel) ? (
          <View style={styles.actionsRow}>
            {canResubmit && onResubmit ? (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionPrimary]}
                onPress={() => onResubmit(request)}
              >
                <Ionicons name="create-outline" size={14} color={COLORS.white} />
                <Text style={[styles.actionText, { color: COLORS.white }]}>
                  Chỉnh sửa & gửi lại
                </Text>
              </TouchableOpacity>
            ) : null}
            {canCancel && onCancel ? (
              <TouchableOpacity style={styles.actionBtn} onPress={() => onCancel(request)}>
                <Ionicons name="close-circle-outline" size={14} color={COLORS.danger} />
                <Text style={[styles.actionText, { color: COLORS.danger }]}>Rút đơn</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  });

ModerationHistoryCard.displayName = "ModerationHistoryCard";

const styles = StyleSheet.create({
  historyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  historyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.background,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  historyShopTitle: {
    fontSize: 15.5,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  historyTimeText: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
    marginBottom: 8,
  },
  payloadSummaryBox: {
    backgroundColor: COLORS.background,
    borderRadius: 11,
    padding: 10,
    gap: 3,
  },
  payloadLine: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  adminFeedbackBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 9,
    backgroundColor: COLORS.successSoft,
    padding: 9,
    borderRadius: 10,
  },
  adminFeedbackText: {
    fontSize: 12,
    color: COLORS.success,
    fontWeight: "600",
    flex: 1,
  },
  rejectFeedbackBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 9,
    backgroundColor: COLORS.dangerSoft,
    padding: 9,
    borderRadius: 10,
  },
  rejectFeedbackText: {
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: "600",
    flex: 1,
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  actionPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  actionText: {
    fontSize: 12,
    fontWeight: "700",
  },
});

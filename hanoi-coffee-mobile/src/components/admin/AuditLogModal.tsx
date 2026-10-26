import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../../api/endpoints";
import { queryKeys } from "../../api/queryClient";
import { COLORS } from "../../theme/theme";
import { ModerationRequestItem } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { StatusBadge } from "../ui/StatusBadge";

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Admin",
  SHOP_OWNER: "Chủ quán",
  USER: "Người dùng",
};

export interface AuditLogModalProps {
  /** Phiếu cần xem lịch sử; `null` thì đóng modal. */
  request: ModerationRequestItem | null;
  onClose: () => void;
}

/** Dòng thời gian các lần đổi trạng thái của một phiếu kiểm duyệt (ai, khi nào, ghi chú). */
export const AuditLogModal: React.FC<AuditLogModalProps> = ({ request, onClose }) => {
  const requestId = request?.id ?? "";
  const query = useQuery({
    queryKey: queryKeys.admin.auditLogs(requestId),
    queryFn: ({ signal }) => adminApi.getAuditLogs(requestId, signal),
    enabled: Boolean(request),
  });
  const logs = query.data ?? [];

  return (
    <BottomSheetModal
      visible={Boolean(request)}
      onClose={onClose}
      kicker="Lịch sử xử lý"
      title="Lịch sử xử lý phiếu"
    >
      {query.isPending ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} />
      ) : query.isError ? (
        <Text style={styles.empty}>Không tải được lịch sử. Vui lòng thử lại.</Text>
      ) : logs.length === 0 ? (
        <Text style={styles.empty}>
          Phiếu chưa có thay đổi trạng thái nào (đang chờ duyệt lần đầu).
        </Text>
      ) : (
        <View style={styles.timeline}>
          {logs.map((log) => (
            <View key={log.id} style={styles.item}>
              <View style={styles.dot} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.itemHeader}>
                  <StatusBadge mode="moderation" status={log.newStatus} />
                  <Text style={styles.time}>
                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                  </Text>
                </View>
                <Text style={styles.actor}>
                  {log.actor.fullName} • {ROLE_LABEL[log.actor.role] ?? log.actor.role}
                </Text>
                {log.comment ? <Text style={styles.comment}>{log.comment}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      )}
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: COLORS.textMuted, paddingVertical: 12 },
  timeline: { gap: 14, paddingBottom: 8 },
  item: { flexDirection: "row", gap: 10 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.accent,
    marginTop: 6,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  time: { fontSize: 11, color: COLORS.textMuted },
  actor: { fontSize: 12, fontWeight: "700", color: COLORS.textMain },
  comment: { fontSize: 12.5, color: COLORS.textMain, lineHeight: 18 },
});

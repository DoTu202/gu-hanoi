import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { Text, TextInput } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import { ModerationRequestItem } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";

export type AdminDecisionMode = "reject" | "revision";

interface AdminRejectModalProps {
  visible: boolean;
  /** `reject`: từ chối hẳn (đơn kết thúc). `revision`: chủ quán sửa và gửi lại được. */
  mode: AdminDecisionMode;
  request: ModerationRequestItem | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (requestId: string, reason: string) => void;
}

const MODE_COPY: Record<
  AdminDecisionMode,
  {
    kicker: string;
    title: string;
    label: string;
    button: string;
    color: string;
    defaultReason: string;
    note: string;
  }
> = {
  reject: {
    kicker: "TỪ CHỐI HỒ SƠ",
    title: "Từ chối đơn này",
    label: "Lý do từ chối:",
    button: "Xác Nhận Từ Chối",
    color: COLORS.danger,
    defaultReason: "",
    note: "Phiếu sẽ kết thúc; chủ quán phải tạo phiếu mới nếu muốn gửi lại.",
  },
  revision: {
    kicker: "YÊU CẦU BỔ SUNG",
    title: "Yêu cầu chủ quán bổ sung",
    label: "Những điểm chủ quán cần sửa:",
    button: "Gửi Yêu Cầu Bổ Sung",
    color: COLORS.info,
    defaultReason:
      "Vui lòng bổ sung địa chỉ số nhà cụ thể và xác nhận lại khung giờ mở cửa thực tế của quán.",
    note: "Chủ quán sẽ sửa ngay trên phiếu này và gửi lại vào hàng đợi.",
  },
};

/**
 * Domain Component: Modal nhập lý do từ chối hẳn, hoặc yêu cầu Chủ quán bổ sung hồ sơ.
 */
export const AdminRejectModal: React.FC<AdminRejectModalProps> = ({
  visible,
  mode,
  request,
  submitting,
  onClose,
  onConfirm,
}) => {
  const copy = MODE_COPY[mode];
  const [reason, setReason] = useState<string>(copy.defaultReason);

  useEffect(() => {
    if (visible) setReason(MODE_COPY[mode].defaultReason);
  }, [visible, mode]);

  const handleConfirm = () => {
    if (!request) return;
    if (!reason.trim()) {
      Alert.alert("Nhập lý do", "Vui lòng nhập nội dung phản hồi cho Chủ quán.");
      return;
    }
    onConfirm(request.id, reason.trim());
  };

  return (
    <BottomSheetModal
      visible={visible}
      kicker={copy.kicker}
      kickerColor={copy.color}
      title={copy.title}
      onClose={onClose}
      scrollable={false}
    >
      <Text style={styles.note}>{copy.note}</Text>
      <Text style={styles.fieldLabel}>{copy.label}</Text>
      <TextInput
        style={[styles.input, { minHeight: 84 }]}
        value={reason}
        onChangeText={setReason}
        multiline
      />

      <TouchableOpacity
        style={[styles.dangerModalBtn, { backgroundColor: copy.color }]}
        onPress={handleConfirm}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons
              name={mode === "reject" ? "close-circle" : "create"}
              size={16}
              color={COLORS.white}
            />
            <Text style={styles.primaryModalBtnText}>{copy.button}</Text>
          </>
        )}
      </TouchableOpacity>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  note: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.textMain,
  },
  dangerModalBtn: {
    marginTop: 16,
    backgroundColor: COLORS.danger,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryModalBtnText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 14,
  },
});

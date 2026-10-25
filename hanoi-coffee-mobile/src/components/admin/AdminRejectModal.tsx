import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { COLORS } from "../../theme/theme";
import { ModerationRequestItem } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";

interface AdminRejectModalProps {
  visible: boolean;
  request: ModerationRequestItem | null;
  submitting: boolean;
  onClose: () => void;
  onConfirmReject: (requestId: string, reason: string) => void;
}

/**
 * Domain Component: Modal nhập lý do từ chối hoặc yêu cầu Chủ quán bổ sung hồ sơ.
 */
export const AdminRejectModal: React.FC<AdminRejectModalProps> = ({
  visible,
  request,
  submitting,
  onClose,
  onConfirmReject,
}) => {
  const [rejectionReason, setRejectionReason] = useState<string>(
    "Vui lòng bổ sung địa chỉ số nhà cụ thể và xác nhận lại khung giờ mở cửa thực tế của quán."
  );

  const handleConfirm = () => {
    if (!request) return;
    if (!rejectionReason.trim()) {
      Alert.alert("Nhập lý do", "Vui lòng nhập lý do từ chối cho Chủ quán.");
      return;
    }
    onConfirmReject(request.id, rejectionReason.trim());
  };

  return (
    <BottomSheetModal
      visible={visible}
      kicker="PHẢN HỒI CHỈNH SỬA HỒ SƠ"
      kickerColor="#B91C1C"
      title="Yêu Cầu Chủ Quán Bổ Sung Thông Tin"
      onClose={onClose}
      scrollable={false}
    >
      <Text style={styles.fieldLabel}>
        Lý do từ chối / Hướng dẫn bổ sung:
      </Text>
      <TextInput
        style={[styles.input, { minHeight: 84 }]}
        value={rejectionReason}
        onChangeText={setRejectionReason}
        multiline
      />

      <TouchableOpacity
        style={styles.dangerModalBtn}
        onPress={handleConfirm}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="close-circle" size={16} color={COLORS.white} />
            <Text style={styles.primaryModalBtnText}>
              Gửi Yêu Cầu Chỉnh Sửa Hồ Sơ
            </Text>
          </>
        )}
      </TouchableOpacity>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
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
    backgroundColor: "#B91C1C",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryModalBtnText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 14,
  },
});

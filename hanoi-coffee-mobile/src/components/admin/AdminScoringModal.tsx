import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import {
  ApproveModerationPayload,
  ModerationRequestItem,
} from "../../types/api.types";
import { computeWeightedEditorialScore } from "../../utils/formatters";
import { BottomSheetModal } from "../ui/BottomSheetModal";

const SCORE_PRESETS = ["8.5", "8.8", "9.0", "9.2", "9.5"];

interface AdminScoringModalProps {
  visible: boolean;
  request: ModerationRequestItem | null;
  submitting: boolean;
  onClose: () => void;
  onConfirmApprove: (
    requestId: string,
    payload: ApproveModerationPayload
  ) => void;
}

/**
 * Domain Component: Modal Chấm điểm 3 Trụ cột (@bemycoffee.hn) & Phê duyệt xuất bản của Admin.
 * Tính điểm tổng tự động qua Pure Helper `computeWeightedEditorialScore` (Derived State).
 */
export const AdminScoringModal: React.FC<AdminScoringModalProps> = ({
  visible,
  request,
  submitting,
  onClose,
  onConfirmApprove,
}) => {
  const [drinkScore, setDrinkScore] = useState<string>("9.0");
  const [serviceScore, setServiceScore] = useState<string>("8.8");
  const [spaceScore, setSpaceScore] = useState<string>("9.2");
  const [editorialMarkdown, setEditorialMarkdown] = useState<string>("");
  const [adminNotes, setAdminNotes] = useState<string>("");

  useEffect(() => {
    if (visible && request) {
      setDrinkScore("9.0");
      setServiceScore("8.8");
      setSpaceScore("9.2");
      // Mỗi đơn bắt đầu với bài nhận xét và ghi chú trống, không mang chữ của đơn trước sang.
      setEditorialMarkdown("");
      setAdminNotes("");
    }
  }, [visible, request]);

  // Derived state: tính điểm tổng trọng số thời gian thực
  const computedOverallPreview = computeWeightedEditorialScore(
    Number(drinkScore) || 0,
    Number(serviceScore) || 0,
    Number(spaceScore) || 0
  );

  const handleSubmit = () => {
    if (!request) return;
    const payload: ApproveModerationPayload = {
      adminNotes: adminNotes.trim() || undefined,
    };

    if (request.requestType === "NEW_SHOP_SUBMISSION") {
      payload.drinkScore = Number(drinkScore) || 8.8;
      payload.serviceScore = Number(serviceScore) || 8.8;
      payload.spaceScore = Number(spaceScore) || 8.8;
      // Để trống thì backend tự tạo bài giới thiệu từ địa chỉ và mô tả của quán.
      payload.editorialMarkdown = editorialMarkdown.trim() || undefined;
    }

    onConfirmApprove(request.id, payload);
  };

  return (
    <BottomSheetModal
      visible={visible}
      kicker="Chấm điểm biên tập"
      title={
        request?.targetShop?.name ||
        request?.submittedPayload?.name ||
        "Phê duyệt hồ sơ"
      }
      onClose={onClose}
    >
      {request?.requestType === "NEW_SHOP_SUBMISSION" ? (
        <>
          {/* HỘP XEM TRƯỚC ĐIỂM TRỌNG SỐ TỔNG */}
          <View style={styles.overallPreviewBanner}>
            <View>
              <Text style={styles.overallPreviewLabel}>
                Điểm tổng (tự tính)
              </Text>
              <Text style={styles.overallPreviewSub}>
                45% đồ uống + 35% dịch vụ + 20% không gian
              </Text>
            </View>
            <View style={styles.overallScoreBadge}>
              <Text style={styles.overallScoreVal}>
                {computedOverallPreview}
              </Text>
              <Ionicons name="star" size={14} color={COLORS.white} />
            </View>
          </View>

          {/* TRỤ CỘT 1: ĐỒ UỐNG (45%) */}
          <Text style={styles.fieldLabel}>
            1. Chất lượng Đồ uống (Trọng số 45%)
          </Text>
          <View style={styles.scoreRow}>
            <TextInput
              style={styles.scoreInput}
              value={drinkScore}
              onChangeText={setDrinkScore}
              keyboardType="decimal-pad"
            />
            <View style={styles.presetRow}>
              {SCORE_PRESETS.map((p) => (
                <TouchableOpacity
                  key={`drink-${p}`}
                  style={[
                    styles.scorePresetChip,
                    drinkScore === p && styles.scorePresetChipActive,
                  ]}
                  onPress={() => setDrinkScore(p)}
                >
                  <Text
                    style={[
                      styles.scorePresetText,
                      drinkScore === p && styles.scorePresetTextActive,
                    ]}
                  >
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* TRỤ CỘT 2: DỊCH VỤ (35%) */}
          <Text style={styles.fieldLabel}>
            2. Dịch vụ & Barista (Trọng số 35%)
          </Text>
          <View style={styles.scoreRow}>
            <TextInput
              style={styles.scoreInput}
              value={serviceScore}
              onChangeText={setServiceScore}
              keyboardType="decimal-pad"
            />
            <View style={styles.presetRow}>
              {SCORE_PRESETS.map((p) => (
                <TouchableOpacity
                  key={`srv-${p}`}
                  style={[
                    styles.scorePresetChip,
                    serviceScore === p && styles.scorePresetChipActive,
                  ]}
                  onPress={() => setServiceScore(p)}
                >
                  <Text
                    style={[
                      styles.scorePresetText,
                      serviceScore === p && styles.scorePresetTextActive,
                    ]}
                  >
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* TRỤ CỘT 3: KHÔNG GIAN (20%) */}
          <Text style={styles.fieldLabel}>
            3. Không gian & Vibe (Trọng số 20%)
          </Text>
          <View style={styles.scoreRow}>
            <TextInput
              style={styles.scoreInput}
              value={spaceScore}
              onChangeText={setSpaceScore}
              keyboardType="decimal-pad"
            />
            <View style={styles.presetRow}>
              {SCORE_PRESETS.map((p) => (
                <TouchableOpacity
                  key={`spc-${p}`}
                  style={[
                    styles.scorePresetChip,
                    spaceScore === p && styles.scorePresetChipActive,
                  ]}
                  onPress={() => setSpaceScore(p)}
                >
                  <Text
                    style={[
                      styles.scorePresetText,
                      spaceScore === p && styles.scorePresetTextActive,
                    ]}
                  >
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <Text style={styles.fieldLabel}>
            Bài nhận xét của biên tập viên
          </Text>
          <TextInput
            style={[styles.input, { minHeight: 74 }]}
            value={editorialMarkdown}
            onChangeText={setEditorialMarkdown}
            placeholder="Cảm nhận về đồ uống, không gian, phục vụ… Để trống để dùng bài giới thiệu tự động."
            placeholderTextColor={COLORS.textMuted}
            multiline
            textAlignVertical="top"
          />
        </>
      ) : null}

      <Text style={styles.fieldLabel}>Ghi chú kiểm duyệt gửi chủ quán</Text>
      <TextInput
        style={styles.input}
        value={adminNotes}
        onChangeText={setAdminNotes}
        placeholder="Không bắt buộc. Chủ quán sẽ thấy ghi chú này trong thông báo."
        placeholderTextColor={COLORS.textMuted}
      />

      <TouchableOpacity
        style={styles.primaryModalBtn}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons
              name="shield-checkmark"
              size={16}
              color={COLORS.white}
            />
            <Text style={styles.primaryModalBtnText}>
              Xác nhận phê duyệt & xuất bản
            </Text>
          </>
        )}
      </TouchableOpacity>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  overallPreviewBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.brandSoft,
    padding: 13,
    borderRadius: 14,
    marginTop: 12,
  },
  overallPreviewLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  overallPreviewSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  overallScoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  overallScoreVal: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.white,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scoreInput: {
    width: 62,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingVertical: 8,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  presetRow: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
  },
  scorePresetChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scorePresetChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  scorePresetText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  scorePresetTextActive: {
    color: COLORS.white,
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
  primaryModalBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary,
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

import React, { useMemo, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import { COLORS } from "../../theme/theme";
import { OwnedShopItem } from "../../types/api.types";
import { formatHourAndDay, isTemporarilyClosed } from "../../utils/formatters";
import { BottomSheetModal, ChipOption, ChipSelector, FormField, PrimaryButton } from "../ui";

/** Số ngày tính từ 00:00 hôm nay (giờ máy): 1 = mở lại 00:00 ngày mai. */
const DURATION_OPTIONS: ChipOption<string>[] = [
  { value: "1", label: "Hết hôm nay" },
  { value: "2", label: "Hết ngày mai" },
  { value: "3", label: "3 ngày" },
  { value: "7", label: "1 tuần" },
  { value: "14", label: "2 tuần" },
  { value: "30", label: "1 tháng" },
];

function reopenAt(days: number, now = new Date()): Date {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() + days);
  return start;
}

export interface TemporaryClosureCardProps {
  shop: OwnedShopItem;
  saving: boolean;
  onSet: (args: { until: string; note?: string }) => Promise<unknown>;
  onClear: () => Promise<unknown>;
}

/**
 * Domain Component: Bật / tắt "Tạm nghỉ" cho quán. Khi bật, quán vẫn hiện trên bản đồ
 * nhưng luôn là "đang đóng"; khách đã lưu quán nhận thông báo (một lần mỗi đợt nghỉ).
 */
export const TemporaryClosureCard: React.FC<TemporaryClosureCardProps> = ({
  shop,
  saving,
  onSet,
  onClear,
}) => {
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [duration, setDuration] = useState<string>("1");
  const [note, setNote] = useState<string>("");
  const closed = isTemporarilyClosed(shop.temporarilyClosedUntil);
  const until = useMemo(() => reopenAt(Number(duration)), [duration, modalVisible]);

  const openModal = () => {
    setDuration("1");
    setNote(closed ? shop.temporaryClosureNote ?? "" : "");
    setModalVisible(true);
  };

  const handleSave = async () => {
    try {
      await onSet({ until: until.toISOString(), note: note.trim() || undefined });
      setModalVisible(false);
    } catch (error) {
      Alert.alert("Không bật được Tạm nghỉ", getApiErrorMessage(error, "Vui lòng thử lại."));
    }
  };

  const confirmReopen = () => {
    Alert.alert("Mở cửa lại ngay?", "Quán sẽ hiện trạng thái theo giờ mở cửa thường ngày.", [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Mở cửa lại",
        onPress: async () => {
          try {
            await onClear();
          } catch (error) {
            Alert.alert("Không mở lại được", getApiErrorMessage(error, "Vui lòng thử lại."));
          }
        },
      },
    ]);
  };

  return (
    <>
      <View style={[styles.card, closed && styles.cardClosed]}>
        <View style={[styles.iconBox, closed && styles.iconBoxClosed]}>
          <Ionicons
            name={closed ? "pause-circle" : "storefront-outline"}
            size={20}
            color={closed ? COLORS.danger : COLORS.success}
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.title, closed && { color: COLORS.danger }]}>
            {closed
              ? `Đang tạm nghỉ đến ${formatHourAndDay(shop.temporarilyClosedUntil)}`
              : "Quán đang hoạt động bình thường"}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {closed
              ? shop.temporaryClosureNote || "Khách thấy quán là đang đóng cửa."
              : "Nghỉ lễ, sửa chữa hay hết nguyên liệu? Bật Tạm nghỉ để khách không đến nhầm."}
          </Text>
        </View>
        {saving ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : closed ? (
          <View style={styles.actions}>
            <TouchableOpacity onPress={openModal}>
              <Text style={styles.linkText}>Gia hạn</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.reopenBtn} onPress={confirmReopen}>
              <Text style={styles.reopenText}>Mở lại</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.pauseBtn} onPress={openModal}>
            <Text style={styles.pauseText}>Tạm nghỉ</Text>
          </TouchableOpacity>
        )}
      </View>

      <BottomSheetModal
        visible={modalVisible}
        kicker="Tạm nghỉ"
        kickerColor={COLORS.danger}
        title={shop.name}
        onClose={() => setModalVisible(false)}
      >
        <Text style={styles.label}>Nghỉ đến khi nào?</Text>
        <ChipSelector options={DURATION_OPTIONS} value={duration} onChange={setDuration} />
        <Text style={styles.reopenPreview}>
          Tự mở lại lúc <Text style={styles.reopenPreviewStrong}>{formatHourAndDay(until.toISOString())}</Text>
        </Text>
        <FormField
          label="Lời nhắn cho khách (không bắt buộc)"
          value={note}
          onChangeText={setNote}
          placeholder="VD: Quán nghỉ lễ, hẹn gặp lại mọi người sau Tết!"
          maxLength={300}
          multiline
          style={{ minHeight: 64 }}
        />
        {!closed ? (
          <Text style={styles.footNote}>
            Những khách đã lưu quán sẽ nhận được thông báo.
          </Text>
        ) : null}
        <PrimaryButton
          label={closed ? "Cập nhật thời gian nghỉ" : "Bật Tạm nghỉ"}
          icon="pause-circle"
          loading={saving}
          onPress={handleSave}
          style={{ backgroundColor: COLORS.danger }}
        />
      </BottomSheetModal>
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
  },
  cardClosed: { backgroundColor: COLORS.dangerSoft, borderColor: COLORS.dangerSoft },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.successSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxClosed: { backgroundColor: COLORS.dangerSoft },
  title: { fontSize: 13, fontWeight: "700", color: COLORS.textMain },
  subtitle: { fontSize: 11.5, color: COLORS.textMuted, lineHeight: 16 },
  actions: { alignItems: "flex-end", gap: 6 },
  linkText: { fontSize: 12, fontWeight: "700", color: COLORS.accent },
  reopenBtn: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  reopenText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  pauseBtn: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  pauseText: { color: COLORS.danger, fontSize: 12, fontWeight: "700" },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 6,
  },
  reopenPreview: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 10 },
  reopenPreviewStrong: { fontWeight: "700", color: COLORS.textMain },
  footNote: { fontSize: 11, color: COLORS.textMuted, marginTop: 8 },
});

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import { OwnedShopItem, OwnerQuickUpdatePayload } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";

const WEEKDAY_OPTIONS = [
  { code: "MON", label: "T2" },
  { code: "TUE", label: "T3" },
  { code: "WED", label: "T4" },
  { code: "THU", label: "T5" },
  { code: "FRI", label: "T6" },
  { code: "SAT", label: "T7" },
  { code: "SUN", label: "CN" },
];

interface UpdateOperationsModalProps {
  visible: boolean;
  shop?: OwnedShopItem;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: OwnerQuickUpdatePayload) => void;
}

function formFromShop(shop?: OwnedShopItem) {
  return {
    announcement: shop?.ownerAnnouncementMarkdown || "",
    wifiPassword: shop?.wifiPassword || "",
    openTime: shop?.openTime || "07:30",
    closeTime: shop?.closeTime || "22:30",
    closedDays: shop?.closedDays ?? [],
    priceMin: String(shop?.priceMin ?? 40000),
    priceMax: String(shop?.priceMax ?? 75000),
    hasCarParking: Boolean(shop?.hasCarParking),
    isPetFriendly: Boolean(shop?.isPetFriendly),
    parkingInfo: shop?.parkingInfo || "",
  };
}

/** Văn bản tuỳ chọn: chuỗi rỗng nghĩa là xoá trống (null). */
const optionalText = (value: string) => value.trim() || null;

/**
 * Domain Component: Sửa nhanh vận hành quán (giờ, ngày nghỉ, giá, Wi-Fi, gửi xe, thông báo).
 * Áp dụng ngay, không qua Admin duyệt; chỉ gửi các trường đã thay đổi.
 * Tên, địa chỉ, vị trí vẫn đổi qua phiếu gửi Admin (`RequestShopInfoChangeModal`).
 */
export const UpdateOperationsModal: React.FC<UpdateOperationsModalProps> = ({
  visible,
  shop,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState(() => formFromShop(shop));

  // Đồng bộ form khi mở modal với quán được chọn
  useEffect(() => {
    if (shop && visible) setForm(formFromShop(shop));
  }, [shop, visible]);

  const updateField = <K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleClosedDay = (code: string) => {
    setForm((prev) => ({
      ...prev,
      closedDays: prev.closedDays.includes(code)
        ? prev.closedDays.filter((d) => d !== code)
        : [...prev.closedDays, code],
    }));
  };

  const handleConfirm = () => {
    if (!shop) return;
    const initial = formFromShop(shop);
    const priceMin = Number(form.priceMin);
    const priceMax = Number(form.priceMax);
    if (!Number.isInteger(priceMin) || !Number.isInteger(priceMax) || priceMin > priceMax) {
      Alert.alert("Giá chưa hợp lệ", "Nhập giá bằng số, giá thấp nhất không lớn hơn giá cao nhất.");
      return;
    }

    const payload: OwnerQuickUpdatePayload = {};
    if (form.announcement.trim() !== initial.announcement.trim()) {
      payload.ownerAnnouncementMarkdown = optionalText(form.announcement);
    }
    if (form.wifiPassword.trim() !== initial.wifiPassword.trim()) {
      payload.wifiPassword = optionalText(form.wifiPassword);
    }
    if (form.parkingInfo.trim() !== initial.parkingInfo.trim()) {
      payload.parkingInfo = optionalText(form.parkingInfo);
    }
    if (form.openTime.trim() !== initial.openTime) payload.openTime = form.openTime.trim();
    if (form.closeTime.trim() !== initial.closeTime) payload.closeTime = form.closeTime.trim();
    const sortedDays = (days: string[]) =>
      WEEKDAY_OPTIONS.map((d) => d.code).filter((code) => days.includes(code));
    if (sortedDays(form.closedDays).join() !== sortedDays(initial.closedDays).join()) {
      payload.closedDays = sortedDays(form.closedDays);
    }
    if (priceMin !== Number(initial.priceMin)) payload.priceMin = priceMin;
    if (priceMax !== Number(initial.priceMax)) payload.priceMax = priceMax;
    if (form.hasCarParking !== initial.hasCarParking) payload.hasCarParking = form.hasCarParking;
    if (form.isPetFriendly !== initial.isPetFriendly) payload.isPetFriendly = form.isPetFriendly;

    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }
    onSubmit(payload);
  };

  return (
    <BottomSheetModal
      visible={visible}
      kicker="Sửa vận hành · áp dụng ngay"
      title={shop?.name || "Quán sở hữu"}
      onClose={onClose}
    >
      <Text style={styles.fieldLabel}>
        Thông báo ghim nổi bật (Owner Notice)
      </Text>
      <TextInput
        style={[styles.input, { minHeight: 68 }]}
        value={form.announcement}
        onChangeText={(v) => updateField("announcement", v)}
        placeholder="VD: Cuối tuần này quán mới về hạt Ethiopia Gesha, giảm 15% cho khách check-in..."
        placeholderTextColor={COLORS.textMuted}
        multiline
        maxLength={2000}
      />

      <Text style={styles.fieldLabel}>Mật khẩu Wi-Fi tại quán</Text>
      <TextInput
        style={styles.input}
        value={form.wifiPassword}
        onChangeText={(v) => updateField("wifiPassword", v)}
        placeholder="Để trống nếu không công khai"
        placeholderTextColor={COLORS.textMuted}
        maxLength={100}
      />

      <View style={styles.row2Col}>
        <View style={{ flex: 1 }}>
          <Text style={styles.fieldLabel}>Giờ mở cửa</Text>
          <TextInput
            style={styles.input}
            value={form.openTime}
            onChangeText={(v) => updateField("openTime", v)}
            placeholder="07:30"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.fieldLabel}>Giờ đóng cửa</Text>
          <TextInput
            style={styles.input}
            value={form.closeTime}
            onChangeText={(v) => updateField("closeTime", v)}
            placeholder="22:30"
          />
        </View>
      </View>

      <Text style={styles.fieldLabel}>Ngày nghỉ cố định trong tuần</Text>
      <View style={styles.dayRow}>
        {WEEKDAY_OPTIONS.map((day) => {
          const active = form.closedDays.includes(day.code);
          return (
            <TouchableOpacity
              key={day.code}
              style={[styles.dayChip, active && styles.dayChipActive]}
              onPress={() => toggleClosedDay(day.code)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              accessibilityLabel={`Nghỉ ${day.label}`}
            >
              <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                {day.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.row2Col}>
        <View style={{ flex: 1 }}>
          <Text style={styles.fieldLabel}>Giá thấp nhất (VNĐ)</Text>
          <TextInput
            style={styles.input}
            value={form.priceMin}
            onChangeText={(v) => updateField("priceMin", v)}
            keyboardType="numeric"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.fieldLabel}>Giá cao nhất (VNĐ)</Text>
          <TextInput
            style={styles.input}
            value={form.priceMax}
            onChangeText={(v) => updateField("priceMax", v)}
            keyboardType="numeric"
          />
        </View>
      </View>

      <Text style={styles.fieldLabel}>Hướng dẫn gửi xe chi tiết</Text>
      <TextInput
        style={styles.input}
        value={form.parkingInfo}
        onChangeText={(v) => updateField("parkingInfo", v)}
        placeholder="VD: Đỗ xe máy miễn phí trước cửa, bãi ô tô cách 50m..."
        placeholderTextColor={COLORS.textMuted}
        maxLength={500}
      />

      <View style={styles.switchCard}>
        <View style={styles.switchRow}>
          <View style={styles.switchLabelGroup}>
            <Ionicons name="car-outline" size={18} color={COLORS.primary} />
            <Text style={styles.switchText}>Có bãi đỗ xe Ô tô</Text>
          </View>
          <Switch
            value={form.hasCarParking}
            onValueChange={(v) => updateField("hasCarParking", v)}
            trackColor={{ false: COLORS.track, true: COLORS.accent }}
          />
        </View>
        <View style={[styles.switchRow, styles.switchRowBorder]}>
          <View style={styles.switchLabelGroup}>
            <Ionicons name="paw-outline" size={18} color={COLORS.primary} />
            <Text style={styles.switchText}>
              Thân thiện thú cưng (Pet-Friendly)
            </Text>
          </View>
          <Switch
            value={form.isPetFriendly}
            onValueChange={(v) => updateField("isPetFriendly", v)}
            trackColor={{ false: COLORS.track, true: COLORS.accent }}
          />
        </View>
      </View>

      <TouchableOpacity
        style={styles.submitModalBtn}
        onPress={handleConfirm}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.white} />
            <Text style={styles.submitModalBtnText}>Lưu thay đổi</Text>
          </>
        )}
      </TouchableOpacity>
      <Text style={styles.footNote}>
        Thay đổi hiển thị cho khách ngay. Đổi tên, địa chỉ hoặc vị trí quán cần gửi phiếu cho
        Admin duyệt.
      </Text>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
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
  row2Col: {
    flexDirection: "row",
    gap: 10,
  },
  switchCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    marginTop: 14,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  switchRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  switchLabelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  switchText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  submitModalBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitModalBtnText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 14,
  },
  footNote: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 8,
  },
  dayRow: { flexDirection: "row", gap: 6 },
  dayChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  dayChipActive: { backgroundColor: COLORS.danger, borderColor: COLORS.danger },
  dayChipText: { fontSize: 12, fontWeight: "700", color: COLORS.textMain },
  dayChipTextActive: { color: COLORS.white },
});

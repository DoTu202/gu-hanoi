import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { COLORS } from "../../theme/theme";
import { OwnedShopItem, UpdateShopInfoPayload } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";

interface UpdateOperationsModalProps {
  visible: boolean;
  shop?: OwnedShopItem;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: UpdateShopInfoPayload) => void;
}

/**
 * Domain Component: Modal Cập nhật Vận hành Quán (Sử dụng Composable `<BottomSheetModal />`).
 * Gom nhóm State biểu mẫu vào 1 đối tượng `formState` duy nhất theo khuyến nghị React Docs ("Choosing the State Structure").
 */
export const UpdateOperationsModal: React.FC<UpdateOperationsModalProps> = ({
  visible,
  shop,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState({
    announcement: "",
    wifiPassword: "",
    openTime: "07:30",
    closeTime: "22:30",
    priceMin: "40000",
    priceMax: "75000",
    hasCarParking: false,
    isPetFriendly: false,
    parkingInfo: "",
    sigDrink1Name: "Cold Brew Kem Muối",
    sigDrink2Name: "Matcha Latte Uji",
  });

  // Đồng bộ form khi mở modal với quán được chọn
  useEffect(() => {
    if (shop && visible) {
      const drinks = shop.menuItems || [];
      setForm({
        announcement: shop.ownerAnnouncementMarkdown || "",
        wifiPassword: shop.wifiPassword || "",
        openTime: shop.openTime || "07:30",
        closeTime: shop.closeTime || "22:30",
        priceMin: String(shop.priceMin || 40000),
        priceMax: String(shop.priceMax || 75000),
        hasCarParking: Boolean(shop.hasCarParking),
        isPetFriendly: Boolean(shop.isPetFriendly),
        parkingInfo: shop.parkingInfo || "",
        sigDrink1Name: drinks[0]?.name || "Cold Brew Kem Muối",
        sigDrink2Name: drinks[1]?.name || "Matcha Latte Uji",
      });
    }
  }, [shop, visible]);

  const updateField = <K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleConfirm = () => {
    const signatureDrinks: string[] = [];
    if (form.sigDrink1Name.trim()) {
      signatureDrinks.push(form.sigDrink1Name.trim());
    }
    if (form.sigDrink2Name.trim()) {
      signatureDrinks.push(form.sigDrink2Name.trim());
    }

    const payload: UpdateShopInfoPayload = {
      wifiPassword: form.wifiPassword.trim() || undefined,
      openTime: form.openTime.trim() || "07:30",
      closeTime: form.closeTime.trim() || "22:30",
      priceMin: Number(form.priceMin) || 40000,
      priceMax: Number(form.priceMax) || 75000,
      hasCarParking: form.hasCarParking,
      isPetFriendly: form.isPetFriendly,
      parkingInfo: form.parkingInfo.trim() || undefined,
      ownerAnnouncementMarkdown: form.announcement.trim() || undefined,
      signatureDrinks:
        signatureDrinks.length > 0 ? signatureDrinks : undefined,
    };

    onSubmit(payload);
  };

  return (
    <BottomSheetModal
      visible={visible}
      kicker="CẬP NHẬT VẬN HÀNH QUÁN"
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
      />

      <Text style={styles.fieldLabel}>Mật khẩu Wi-Fi tại quán</Text>
      <TextInput
        style={styles.input}
        value={form.wifiPassword}
        onChangeText={(v) => updateField("wifiPassword", v)}
        placeholder="VD: guhanoi2026"
        placeholderTextColor={COLORS.textMuted}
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
            trackColor={{ false: "#D6CFC7", true: COLORS.accent }}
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
            trackColor={{ false: "#D6CFC7", true: COLORS.accent }}
          />
        </View>
      </View>

      <Text style={styles.fieldLabel}>
        2 Món Signature chủ đạo trên trang quán
      </Text>
      <View style={styles.row2Col}>
        <View style={{ flex: 1 }}>
          <TextInput
            style={styles.input}
            value={form.sigDrink1Name}
            onChangeText={(v) => updateField("sigDrink1Name", v)}
            placeholder="Món Signature #1"
          />
        </View>
        <View style={{ flex: 1 }}>
          <TextInput
            style={styles.input}
            value={form.sigDrink2Name}
            onChangeText={(v) => updateField("sigDrink2Name", v)}
            placeholder="Món Signature #2"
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
            <Ionicons name="paper-plane" size={16} color={COLORS.white} />
            <Text style={styles.submitModalBtnText}>
              Gửi Phiếu Cập Nhật Cho Admin Duyệt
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
    fontWeight: "800",
    fontSize: 14,
  },
});

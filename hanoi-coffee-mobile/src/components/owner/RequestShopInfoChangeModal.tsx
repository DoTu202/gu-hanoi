import React, { useEffect, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Text } from "../ui/Text";
import { HANOI_DISTRICT_PRESETS } from "../../constants/shopPresets";
import { COLORS } from "../../theme/theme";
import { OwnedShopItem, UpdateShopInfoPayload } from "../../types/api.types";
import { LocationField, PickedLocation } from "../map/LocationPickerModal";
import { BottomSheetModal, ChipOption, ChipSelector, FormField, PrimaryButton } from "../ui";

const DISTRICT_OPTIONS: ChipOption<string>[] = HANOI_DISTRICT_PRESETS.map((p) => ({
  value: p.district,
  label: p.district,
  icon: "location-outline",
  activeIcon: "location",
}));

/** Ghim lệch dưới ~1m coi như không đổi (tránh gửi phiếu chỉ vì làm tròn số). */
const SAME_POINT_EPS = 0.00001;

export interface RequestShopInfoChangeModalProps {
  visible: boolean;
  shop?: OwnedShopItem;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: UpdateShopInfoPayload) => void;
}

/**
 * Domain Component: Phiếu đổi tên / địa chỉ / vị trí quán. Các trường này định danh quán
 * trên bản đồ nên cần Admin duyệt; chỉ gửi những trường đã thay đổi.
 */
export const RequestShopInfoChangeModal: React.FC<RequestShopInfoChangeModalProps> = ({
  visible,
  shop,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState<string>("");
  const [addressLine, setAddressLine] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (shop && visible) {
      setName(shop.name);
      setAddressLine(shop.addressLine);
      setDistrict(shop.district);
      setCoords({ lat: shop.latitude, lng: shop.longitude });
    }
  }, [shop, visible]);

  const handlePick = (picked: PickedLocation) => {
    setCoords({ lat: picked.lat, lng: picked.lng });
    if (picked.district) setDistrict(picked.district);
  };

  const moved =
    shop !== undefined &&
    coords !== null &&
    (Math.abs(coords.lat - shop.latitude) > SAME_POINT_EPS ||
      Math.abs(coords.lng - shop.longitude) > SAME_POINT_EPS);

  const handleSubmit = () => {
    if (!shop) return;
    if (!name.trim() || !addressLine.trim()) {
      Alert.alert("Thiếu thông tin", "Tên quán và địa chỉ không được để trống.");
      return;
    }
    const payload: UpdateShopInfoPayload = {};
    if (name.trim() !== shop.name) payload.name = name.trim();
    if (addressLine.trim() !== shop.addressLine) payload.addressLine = addressLine.trim();
    if (district !== shop.district) payload.district = district;
    if (moved && coords) {
      payload.lat = Number(coords.lat.toFixed(6));
      payload.lng = Number(coords.lng.toFixed(6));
    }
    if (Object.keys(payload).length === 0) {
      Alert.alert("Chưa có thay đổi", "Bạn chưa sửa tên, địa chỉ hay vị trí của quán.");
      return;
    }
    onSubmit(payload);
  };

  return (
    <BottomSheetModal
      visible={visible}
      kicker="Đổi tên, địa chỉ · cần Admin duyệt"
      title={shop?.name || "Quán sở hữu"}
      onClose={onClose}
    >
      <FormField label="Tên quán" value={name} onChangeText={setName} maxLength={255} />
      <Text style={styles.label}>Quận</Text>
      <ChipSelector
        options={DISTRICT_OPTIONS}
        value={district}
        onChange={setDistrict}
        tone="primary"
        layout="scroll"
      />
      <FormField
        label="Địa chỉ chi tiết (Số nhà, ngõ, phố)"
        value={addressLine}
        onChangeText={setAddressLine}
      />
      <LocationField
        lat={coords?.lat ?? null}
        lng={coords?.lng ?? null}
        label="Vị trí trên bản đồ"
        hint={
          moved
            ? "Ghim xám là vị trí hiện tại, ghim cam là vị trí mới đề xuất."
            : "Kéo ghim nếu vị trí trên bản đồ chưa đúng cửa quán."
        }
        previous={moved && shop ? { lat: shop.latitude, lng: shop.longitude } : null}
        onPick={handlePick}
      />
      <PrimaryButton
        label="Gửi phiếu cho Admin duyệt"
        icon="paper-plane"
        loading={submitting}
        onPress={handleSubmit}
      />
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
});

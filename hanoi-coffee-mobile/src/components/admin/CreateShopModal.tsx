import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { BottomSheetModal, FormField, PrimaryButton } from "../ui";
import { LocationField } from "../map/LocationPickerModal";
import { buildUniqueShopSlug } from "../../utils/formatters";
import { DEFAULT_HANOI_CENTER } from "../../utils/location";
import { AdminDirectCreateShopPayload } from "../../types/api.types";

const DEFAULT_SUMMARY =
  "Không gian Specialty Coffee tuyển chọn tại trung tâm Hà Nội, hạt rang mới và góc ngồi ngập nắng.";

export interface CreateShopModalProps {
  visible: boolean;
  submitting: boolean;
  onClose: () => void;
  /** Resolve khi tạo thành công (form sẽ được reset); reject để giữ nguyên form. */
  onSubmit: (payload: AdminDirectCreateShopPayload) => Promise<void>;
}

/**
 * Modal Admin xuất bản trực tiếp một quán mới lên bản đồ (không qua hàng đợi kiểm duyệt).
 * Tự quản lý state form; màn hình cha chỉ nhận payload đã chuẩn hóa.
 */
export const CreateShopModal: React.FC<CreateShopModalProps> = ({
  visible,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState<string>("");
  const [district, setDistrict] = useState<string>("Hoàn Kiếm");
  const [addressLine, setAddressLine] = useState<string>("");
  const [lat, setLat] = useState<string>(String(DEFAULT_HANOI_CENTER.lat));
  const [lng, setLng] = useState<string>(String(DEFAULT_HANOI_CENTER.lng));
  const [drinkScore, setDrinkScore] = useState<string>("9.0");
  const [serviceScore, setServiceScore] = useState<string>("8.8");
  const [spaceScore, setSpaceScore] = useState<string>("9.2");
  const [shortSummary, setShortSummary] = useState<string>(DEFAULT_SUMMARY);

  const handleSubmit = async () => {
    if (!name.trim() || !addressLine.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập Tên quán và Địa chỉ.");
      return;
    }

    const payload: AdminDirectCreateShopPayload = {
      name: name.trim(),
      slug: buildUniqueShopSlug(name, district),
      district: district.trim() || "Hoàn Kiếm",
      addressLine: addressLine.trim(),
      lat: Number(lat) || DEFAULT_HANOI_CENTER.lat,
      lng: Number(lng) || DEFAULT_HANOI_CENTER.lng,
      openTime: "07:30",
      closeTime: "22:30",
      priceMin: 40000,
      priceMax: 75000,
      drinkScore: Number(drinkScore) || 9.0,
      serviceScore: Number(serviceScore) || 8.8,
      spaceScore: Number(spaceScore) || 9.0,
      shortSummary:
        shortSummary.trim() || `Quán cà phê tuyển chọn tại Quận ${district}, Hà Nội.`,
      editorialMarkdown: `### Đánh Giá Biên Tập @bemycoffee.hn — ${name.trim()}\n- **Vị trí:** ${addressLine.trim()}, Quận ${district.trim()}\n- **Trải nghiệm:** ${shortSummary.trim()}`,
      tagCodes: ["SPECIALTY", "WORK_STUDY"],
      signatureDrinks: ["Specialty Pour Over V60", "Cold Brew Kem Muối"],
    };

    try {
      await onSubmit(payload);
      setName("");
      setAddressLine("");
    } catch {
      // Màn hình cha đã hiển thị lỗi; giữ nguyên dữ liệu form để sửa lại.
    }
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      kicker="Tạo và đăng ngay"
      title="Xuất bản quán mới lên bản đồ"
    >
      <FormField
        label="Tên quán cà phê *"
        value={name}
        onChangeText={setName}
        placeholder="VD: Blackbird Coffee - Chân Cầm"
      />

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <FormField label="Quận" value={district} onChangeText={setDistrict} />
        </View>
        <View style={{ flex: 2 }}>
          <FormField
            label="Địa chỉ *"
            value={addressLine}
            onChangeText={setAddressLine}
            placeholder="Số 5 Chân Cầm"
          />
        </View>
      </View>

      <LocationField
        lat={Number(lat)}
        lng={Number(lng)}
        onPick={(picked) => {
          setLat(picked.lat.toFixed(6));
          setLng(picked.lng.toFixed(6));
          if (picked.district) setDistrict(picked.district);
          if (picked.addressLine && !addressLine.trim()) setAddressLine(picked.addressLine);
        }}
      />

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <FormField
            label="Đồ uống (45%)"
            value={drinkScore}
            onChangeText={setDrinkScore}
            keyboardType="numeric"
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Dịch vụ (35%)"
            value={serviceScore}
            onChangeText={setServiceScore}
            keyboardType="numeric"
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Không gian (20%)"
            value={spaceScore}
            onChangeText={setSpaceScore}
            keyboardType="numeric"
          />
        </View>
      </View>

      <FormField
        label="Mô tả ngắn (Short Summary)"
        value={shortSummary}
        onChangeText={setShortSummary}
        multiline
        style={{ minHeight: 58 }}
      />

      <PrimaryButton
        label="Đăng quán ngay"
        icon="sparkles"
        loading={submitting}
        onPress={handleSubmit}
        style={{ marginBottom: 8 }}
      />
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
  },
});

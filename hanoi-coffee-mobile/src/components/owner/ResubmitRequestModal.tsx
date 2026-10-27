import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { COLORS } from "../../theme/theme";
import { ModerationRequestItem } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { FormField } from "../ui/FormField";
import { PrimaryButton } from "../ui/PrimaryButton";
import { LocationField } from "../map/LocationPickerModal";

type Coords = { lat: number; lng: number };

/** Toạ độ trong payload (đơn đăng quán mới, hoặc phiếu cập nhật có đổi vị trí). */
function coordsFromPayload(payload: Record<string, unknown>): Coords | null {
  const lat = Number(payload.lat);
  const lng = Number(payload.lng);
  return payload.lat !== undefined && Number.isFinite(lat) && Number.isFinite(lng)
    ? { lat, lng }
    : null;
}

type FieldKey =
  | "proofNote"
  | "name"
  | "addressLine"
  | "openTime"
  | "closeTime"
  | "priceMin"
  | "priceMax"
  | "wifiPassword"
  | "parkingInfo"
  | "shortSummary"
  | "ownerAnnouncementMarkdown";

interface FieldSpec {
  key: FieldKey;
  label: string;
  required?: boolean;
  numeric?: boolean;
  multiline?: boolean;
  hint?: string;
}

const TIME_HINT = "Ví dụ 07:30, 7h30 hoặc 22h";

/** Các trường cho phép sửa lại theo từng loại đơn (khớp DTO backend). */
const FIELDS_BY_TYPE: Record<ModerationRequestItem["requestType"], FieldSpec[]> = {
  CLAIM_EXISTING_SHOP: [
    {
      key: "proofNote",
      label: "Minh chứng chủ quán",
      required: true,
      multiline: true,
      hint: "Link Fanpage/Instagram chính chủ hoặc mô tả giấy tờ kinh doanh.",
    },
  ],
  NEW_SHOP_SUBMISSION: [
    { key: "name", label: "Tên quán", required: true },
    { key: "addressLine", label: "Địa chỉ", required: true },
    { key: "openTime", label: "Giờ mở cửa", required: true, hint: TIME_HINT },
    { key: "closeTime", label: "Giờ đóng cửa", required: true, hint: TIME_HINT },
    { key: "priceMin", label: "Giá thấp nhất (VNĐ)", required: true, numeric: true },
    { key: "priceMax", label: "Giá cao nhất (VNĐ)", required: true, numeric: true },
    { key: "wifiPassword", label: "Mật khẩu Wi-Fi" },
    { key: "shortSummary", label: "Mô tả ngắn", required: true, multiline: true },
  ],
  UPDATE_SHOP_INFO: [
    { key: "name", label: "Tên quán mới" },
    { key: "addressLine", label: "Địa chỉ mới" },
    { key: "openTime", label: "Giờ mở cửa", hint: TIME_HINT },
    { key: "closeTime", label: "Giờ đóng cửa", hint: TIME_HINT },
    { key: "priceMin", label: "Giá thấp nhất (VNĐ)", numeric: true },
    { key: "priceMax", label: "Giá cao nhất (VNĐ)", numeric: true },
    { key: "wifiPassword", label: "Mật khẩu Wi-Fi" },
    { key: "parkingInfo", label: "Thông tin gửi xe" },
    { key: "ownerAnnouncementMarkdown", label: "Thông báo ghim", multiline: true },
  ],
};

export interface ResubmitRequestModalProps {
  /** Đơn đang sửa (trạng thái NEEDS_REVISION); `null` thì đóng modal. */
  request: ModerationRequestItem | null;
  submitting: boolean;
  onClose: () => void;
  /** Reject để giữ nguyên form (màn hình cha đã báo lỗi). */
  onSubmit: (requestId: string, payload: Record<string, unknown>) => Promise<void>;
}

/** Sửa đơn theo góp ý của Admin rồi gửi lại hàng đợi kiểm duyệt. */
export const ResubmitRequestModal: React.FC<ResubmitRequestModalProps> = ({
  request,
  submitting,
  onClose,
  onSubmit,
}) => {
  const fields = request ? FIELDS_BY_TYPE[request.requestType] : [];
  const [values, setValues] = useState<Partial<Record<FieldKey, string>>>({});
  const [coords, setCoords] = useState<Coords | null>(null);
  const [pickedDistrict, setPickedDistrict] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!request) return;
    const payload = request.submittedPayload || {};
    setCoords(coordsFromPayload(payload));
    setPickedDistrict(undefined);
    const initial: Partial<Record<FieldKey, string>> = {};
    for (const field of FIELDS_BY_TYPE[request.requestType]) {
      const value = payload[field.key];
      initial[field.key] = value === undefined || value === null ? "" : String(value);
    }
    setValues(initial);
  }, [request]);

  const handleSubmit = async () => {
    if (!request) return;
    // Giữ nguyên các trường không hiển thị (tag, món signature…), chỉ ghi đè phần đã sửa.
    const payload: Record<string, unknown> = { ...(request.submittedPayload || {}) };
    if (coords) {
      payload.lat = Number(coords.lat.toFixed(6));
      payload.lng = Number(coords.lng.toFixed(6));
    }
    if (pickedDistrict) payload.district = pickedDistrict;

    for (const field of fields) {
      const raw = (values[field.key] ?? "").trim();
      if (!raw) {
        if (field.required) {
          Alert.alert("Thiếu thông tin", `Vui lòng nhập "${field.label}".`);
          return;
        }
        delete payload[field.key];
        continue;
      }
      if (field.numeric) {
        const num = Number(raw.replace(/[.,\s]/g, ""));
        if (!Number.isFinite(num) || num < 0) {
          Alert.alert("Giá trị chưa hợp lệ", `"${field.label}" phải là một số.`);
          return;
        }
        payload[field.key] = num;
      } else {
        payload[field.key] = raw;
      }
    }

    try {
      await onSubmit(request.id, payload);
    } catch {
      // Màn hình cha đã báo lỗi; giữ nguyên dữ liệu để sửa tiếp.
    }
  };

  return (
    <BottomSheetModal
      visible={Boolean(request)}
      onClose={onClose}
      kicker="Bổ sung hồ sơ"
      title="Chỉnh sửa & gửi lại đơn"
    >
      {request?.rejectionOrRevisionReason ? (
        <View style={styles.reasonBox}>
          <Text style={styles.reasonTitle}>Admin yêu cầu:</Text>
          <Text style={styles.reasonText}>{request.rejectionOrRevisionReason}</Text>
        </View>
      ) : null}

      {fields.map((field) => (
        <FormField
          key={field.key}
          label={field.required ? `${field.label} *` : field.label}
          hint={field.hint}
          multiline={field.multiline}
          keyboardType={field.numeric ? "number-pad" : "default"}
          value={values[field.key] ?? ""}
          onChangeText={(text) => setValues((prev) => ({ ...prev, [field.key]: text }))}
        />
      ))}

      {coords ? (
        <LocationField
          lat={coords.lat}
          lng={coords.lng}
          label="Vị trí trên bản đồ"
          hint="Kéo ghim nếu Admin báo vị trí chưa đúng cửa quán."
          onPick={(picked) => {
            setCoords({ lat: picked.lat, lng: picked.lng });
            setPickedDistrict(picked.district);
          }}
        />
      ) : null}

      <PrimaryButton
        label="Gửi lại cho Admin"
        icon="paper-plane"
        loading={submitting}
        onPress={handleSubmit}
      />
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  reasonBox: {
    backgroundColor: COLORS.infoSoft,
    borderRadius: 12,
    padding: 12,
    gap: 3,
  },
  reasonTitle: { fontSize: 11, fontWeight: "700", color: COLORS.info },
  reasonText: { fontSize: 13, color: COLORS.textMain, lineHeight: 18 },
});

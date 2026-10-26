import React, { ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  HANOI_DISTRICT_PRESETS,
  HOURS_PRESETS,
  PRICE_PRESETS,
} from "../../constants/shopPresets";
import { SubmitShopFormState } from "../../hooks/useSubmitShopForm";
import { useImageUpload } from "../../hooks/useImageUpload";
import { COLORS, STYLE_TAGS_META } from "../../theme/theme";
import { slugifyVietnamese } from "../../utils/formatters";
import { ChipOption, ChipSelector, FormField, PrimaryButton } from "../ui";
import { FormStepCard } from "./FormStepCard";

const DISTRICT_OPTIONS: ChipOption<string>[] = HANOI_DISTRICT_PRESETS.map((p) => ({
  value: p.district,
  label: p.district,
  icon: "location-outline",
  activeIcon: "location",
}));
const HOURS_OPTIONS: ChipOption<string>[] = HOURS_PRESETS.map((p) => ({
  value: p.label,
  label: p.label,
}));
const PRICE_OPTIONS: ChipOption<string>[] = PRICE_PRESETS.map((p) => ({
  value: p.label,
  label: p.label,
}));

export interface SubmitShopFormProps {
  form: SubmitShopFormState;
  submitting: boolean;
  onSubmit: () => void;
}

/** Form 3 bước Đề xuất quán mới: định danh & tọa độ, vận hành & tiện ích, gu & món signature. */
export const SubmitShopForm: React.FC<SubmitShopFormProps> = ({
  form,
  submitting,
  onSubmit,
}) => {
  const pickedHours =
    HOURS_PRESETS.find((p) => p.open === form.openTime && p.close === form.closeTime)
      ?.label ?? null;
  const pickedPrice =
    PRICE_PRESETS.find((p) => p.min === form.priceMin && p.max === form.priceMax)
      ?.label ?? null;

  return (
    <>
      <FormStepCard
        step="01"
        title="Định Danh & Tọa Độ Bản Đồ"
        subtitle="Tự động gắn tọa độ PostGIS theo Quận Hà Nội"
      >
        <FormField
          label="Tên quán cà phê *"
          value={form.name}
          onChangeText={form.setName}
          placeholder="VD: The Wiselands Coffee - Quang Trung"
        />
        {form.name.trim().length > 0 ? (
          <View style={styles.slugPreviewBox}>
            <Ionicons name="link-outline" size={13} color={COLORS.accent} />
            <Text style={styles.slugPreviewText} numberOfLines={1}>
              gu-hanoi.vn/shops/{slugifyVietnamese(form.name)}-
              {slugifyVietnamese(form.district)}
            </Text>
          </View>
        ) : null}

        <Text style={styles.label}>Chọn Quận tại Hà Nội (Chạm để gợi ý GPS chuẩn):</Text>
        <ChipSelector
          options={DISTRICT_OPTIONS}
          value={form.district}
          onChange={(district) => {
            const preset = HANOI_DISTRICT_PRESETS.find((p) => p.district === district);
            if (preset) form.selectDistrictPreset(preset);
          }}
          tone="primary"
          layout="scroll"
        />

        <FormField
          label="Địa chỉ chi tiết (Số nhà, Ngõ, Phố) *"
          value={form.addressLine}
          onChangeText={form.setAddressLine}
          placeholder="VD: Số 17 Ngõ 84 Ngọc Khánh, Ba Đình"
        />
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Vĩ độ (Latitude)"
              value={form.lat}
              onChangeText={form.setLat}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Kinh độ (Longitude)"
              value={form.lng}
              onChangeText={form.setLng}
              keyboardType="numeric"
            />
          </View>
        </View>
      </FormStepCard>

      <FormStepCard
        step="02"
        title="Giờ Mở Cửa, Khoảng Giá & Tiện Ích"
        subtitle="Chọn nhanh preset hoặc nhập khung giờ riêng của quán"
      >
        <Text style={styles.label}>Chọn nhanh khung giờ phổ biến:</Text>
        <ChipSelector
          options={HOURS_OPTIONS}
          value={pickedHours}
          onChange={(label) => {
            const preset = HOURS_PRESETS.find((p) => p.label === label);
            if (preset) form.applyHoursPreset(preset.open, preset.close);
          }}
        />
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormField label="Giờ mở cửa" value={form.openTime} onChangeText={form.setOpenTime} />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Giờ đóng cửa"
              value={form.closeTime}
              onChangeText={form.setCloseTime}
            />
          </View>
        </View>

        <Text style={styles.label}>Chọn nhanh mức giá menu:</Text>
        <ChipSelector
          options={PRICE_OPTIONS}
          value={pickedPrice}
          onChange={(label) => {
            const preset = PRICE_PRESETS.find((p) => p.label === label);
            if (preset) form.applyPricePreset(preset.min, preset.max);
          }}
        />
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Giá tối thiểu (VNĐ)"
              value={form.priceMin}
              onChangeText={form.setPriceMin}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Giá tối đa (VNĐ)"
              value={form.priceMax}
              onChangeText={form.setPriceMax}
              keyboardType="numeric"
            />
          </View>
        </View>

        <FormField
          label="Mật khẩu Wi-Fi tại quán"
          value={form.wifiPassword}
          onChangeText={form.setWifiPassword}
          placeholder="VD: coffee2026"
        />
        <FormField
          label="Hướng dẫn chỗ gửi xe"
          value={form.parkingInfo}
          onChangeText={form.setParkingInfo}
          placeholder="VD: Đỗ xe máy trước cửa, ô tô gửi cách 50m"
        />

        <SwitchLine
          icon={<Ionicons name="car-outline" size={18} color={COLORS.primary} />}
          label="Có chỗ đỗ xe Ô tô (Car Parking)"
          value={form.hasCarParking}
          onValueChange={form.setHasCarParking}
        />
        <SwitchLine
          icon={<MaterialCommunityIcons name="paw-outline" size={18} color={COLORS.primary} />}
          label="Cho phép mang thú cưng (Pet-Friendly)"
          value={form.isPetFriendly}
          onValueChange={form.setIsPetFriendly}
        />
      </FormStepCard>

      <FormStepCard
        step="03"
        title="Gu Không Gian & Món Signature"
        subtitle="Giúp AI Concierge gợi ý quán đúng tệp khách hàng"
      >
        <Text style={styles.label}>
          Chọn Thẻ Phong Cách ({form.selectedTags.length} đã chọn):
        </Text>
        <View style={styles.tagWrap}>
          {STYLE_TAGS_META.map((t) => {
            const selected = form.selectedTags.includes(t.code);
            return (
              <TouchableOpacity
                key={t.code}
                style={[
                  styles.tagChip,
                  selected && { backgroundColor: t.color, borderColor: t.color },
                ]}
                onPress={() => form.toggleTag(t.code)}
              >
                <MaterialCommunityIcons
                  name={t.iconName}
                  size={14}
                  color={selected ? COLORS.white : t.color}
                />
                <Text style={[styles.tagChipText, selected && styles.tagChipTextSelected]}>
                  {t.nameVi}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Món Signature #1"
              value={form.drink1Name}
              onChangeText={form.setDrink1Name}
              placeholder="Cold Brew Kem Muối"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Món Signature #2"
              value={form.drink2Name}
              onChangeText={form.setDrink2Name}
              placeholder="Matcha Latte Uji"
            />
          </View>
        </View>

        <CoverImageField
          value={form.coverImageUrl}
          onChange={form.setCoverImageUrl}
        />

        <FormField
          label="Điểm nhấn không gian & câu chuyện quán (Short Summary) *"
          value={form.shortSummary}
          onChangeText={form.setShortSummary}
          multiline
          style={{ minHeight: 78 }}
        />

        <PrimaryButton
          label="Gửi Hồ Sơ Quán Mới Lên Hệ Thống"
          icon="paper-plane"
          loading={submitting}
          onPress={onSubmit}
        />
      </FormStepCard>
    </>
  );
};

const SwitchLine: React.FC<{
  icon: ReactNode;
  label: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}> = ({ icon, label, value, onValueChange }) => (
  <View style={styles.switchLine}>
    <View style={styles.switchLabelWrap}>
      {icon}
      <Text style={styles.switchText}>{label}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: "#D8CEBE", true: COLORS.accent }}
    />
  </View>
);

/** Ảnh bìa quán (16:9) tải lên Cloudinary; tuỳ chọn. */
const CoverImageField: React.FC<{ value: string; onChange: (url: string) => void }> = ({
  value,
  onChange,
}) => {
  const { pickAndUpload, uploading } = useImageUpload("shop-cover", { aspect: [16, 9] });

  const handlePick = async () => {
    const url = await pickAndUpload();
    if (url) onChange(url);
  };

  return (
    <View>
      <Text style={coverStyles.label}>Ảnh bìa quán (không bắt buộc)</Text>
      <TouchableOpacity
        style={coverStyles.box}
        onPress={handlePick}
        disabled={uploading}
        activeOpacity={0.85}
      >
        {uploading ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : value ? (
          <Image source={{ uri: value }} style={coverStyles.image} />
        ) : (
          <View style={coverStyles.placeholder}>
            <Ionicons name="image-outline" size={26} color={COLORS.primary} />
            <Text style={coverStyles.placeholderText}>Chọn ảnh mặt tiền hoặc không gian quán</Text>
          </View>
        )}
      </TouchableOpacity>
      {value ? (
        <TouchableOpacity onPress={() => onChange("")}>
          <Text style={coverStyles.remove}>Bỏ ảnh này</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const coverStyles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  box: {
    aspectRatio: 16 / 9,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  placeholder: { alignItems: "center", gap: 6, paddingHorizontal: 16 },
  placeholderText: { fontSize: 12, color: COLORS.textMuted, textAlign: "center" },
  remove: { fontSize: 12, fontWeight: "700", color: COLORS.danger, marginTop: 6 },
});

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  twoCol: {
    flexDirection: "row",
    gap: 10,
  },
  slugPreviewBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FDF6EE",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 6,
  },
  slugPreviewText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.accent,
    flex: 1,
  },
  switchLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    marginTop: 4,
  },
  switchLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  switchText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  tagWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tagChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  tagChipTextSelected: {
    color: COLORS.white,
  },
});

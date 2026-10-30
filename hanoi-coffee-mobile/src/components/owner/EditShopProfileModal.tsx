import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../ui/Text";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { ChipSelector } from "../ui/ChipSelector";
import { MultiChipSelector } from "../ui/MultiChipSelector";
import { COLORS, STYLE_TAGS_META } from "../../theme/theme";
import {
  BREW_METHOD_META,
  MAX_SHOP_STRENGTHS,
  MAX_STYLE_TAGS,
  NOISE_LEVEL_LABEL,
  POWER_OUTLET_LABEL,
  SEATING_LABEL,
  STRENGTH_META,
  WIFI_QUALITY_LABEL,
} from "../../theme/shopProfile";
import { useImageUpload } from "../../hooks/useImageUpload";
import {
  NoiseLevel,
  OwnedShopItem,
  OwnerQuickUpdatePayload,
  PowerOutletLevel,
  SeatingComfort,
  WifiQualityLevel,
} from "../../types/api.types";

export const MAX_GALLERY_IMAGES = 8;

const STYLE_OPTIONS = STYLE_TAGS_META.filter((t) => t.code !== "ALL").map((t) => ({
  value: t.code,
  label: t.label || t.nameVi,
}));
const toOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
const WIFI_OPTIONS = toOptions<WifiQualityLevel>(WIFI_QUALITY_LABEL);
const OUTLET_OPTIONS = toOptions<PowerOutletLevel>(POWER_OUTLET_LABEL);
const NOISE_OPTIONS = toOptions<NoiseLevel>(NOISE_LEVEL_LABEL);
const SEATING_OPTIONS = toOptions<SeatingComfort>(SEATING_LABEL);
const STRENGTH_OPTIONS = STRENGTH_META.map((o) => ({ value: o.code, label: o.label }));
const BREW_OPTIONS = BREW_METHOD_META.map((o) => ({ value: o.code, label: o.label }));

export function profileFormFromShop(shop?: OwnedShopItem) {
  const tags = [...(shop?.tags ?? [])].sort(
    (a, b) => Number(Boolean(b.isPrimaryStyle)) - Number(Boolean(a.isPrimaryStyle))
  );
  return {
    tagCodes: tags.map((t) => t.tag.code),
    wifiQuality: shop?.wifiQuality ?? null,
    powerOutlets: shop?.powerOutlets ?? null,
    seatingComfort: shop?.seatingComfort ?? null,
    noiseLevel: shop?.noiseLevel ?? null,
    hasAc: Boolean(shop?.hasAc),
    hasPastryOrFood: Boolean(shop?.hasPastryOrFood),
    allowOutdoorSmoking: Boolean(shop?.allowOutdoorSmoking),
    isOpen247: Boolean(shop?.isOpen247),
    brewMethods: shop?.brewMethods ?? [],
    roastsInHouse: Boolean(shop?.roastsInHouse),
    beanOriginNote: shop?.beanOriginNote ?? "",
    strengths: shop?.strengths ?? [],
    coverImageUrl: shop?.coverImageUrl ?? null,
    galleryImages: shop?.galleryImages ?? [],
  };
}
export type ShopProfileForm = ReturnType<typeof profileFormFromShop>;

const sameList = (a: string[], b: string[]) => a.join("|") === b.join("|");
const sameSet = (a: string[], b: string[]) => sameList([...a].sort(), [...b].sort());

/** Chỉ gửi các trường đã đổi. Thứ tự phong cách và điểm mạnh có ý nghĩa; cách pha thì không. */
export function profilePayload(initial: ShopProfileForm, form: ShopProfileForm): OwnerQuickUpdatePayload {
  const payload: OwnerQuickUpdatePayload = {};
  if (!sameList(form.tagCodes, initial.tagCodes)) payload.tagCodes = form.tagCodes;
  if (form.wifiQuality && form.wifiQuality !== initial.wifiQuality) payload.wifiQuality = form.wifiQuality;
  if (form.powerOutlets && form.powerOutlets !== initial.powerOutlets) payload.powerOutlets = form.powerOutlets;
  if (form.seatingComfort && form.seatingComfort !== initial.seatingComfort) {
    payload.seatingComfort = form.seatingComfort;
  }
  if (form.noiseLevel && form.noiseLevel !== initial.noiseLevel) payload.noiseLevel = form.noiseLevel;
  for (const key of ["hasAc", "hasPastryOrFood", "allowOutdoorSmoking", "isOpen247", "roastsInHouse"] as const) {
    if (form[key] !== initial[key]) payload[key] = form[key];
  }
  if (!sameSet(form.brewMethods, initial.brewMethods)) payload.brewMethods = form.brewMethods;
  if (form.beanOriginNote.trim() !== initial.beanOriginNote.trim()) {
    payload.beanOriginNote = form.beanOriginNote.trim() || null;
  }
  if (!sameList(form.strengths, initial.strengths)) payload.strengths = form.strengths;
  if (form.coverImageUrl !== initial.coverImageUrl) payload.coverImageUrl = form.coverImageUrl;
  if (!sameList(form.galleryImages, initial.galleryImages)) payload.galleryImages = form.galleryImages;
  return payload;
}

interface EditShopProfileModalProps {
  visible: boolean;
  shop?: OwnedShopItem;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: OwnerQuickUpdatePayload) => void;
}

/**
 * Domain Component: Hồ sơ quán do chủ quán tự điền, áp dụng ngay (không qua Admin):
 * phong cách, tiện nghi làm việc, cà phê, top 3 điểm mạnh, ảnh bìa và ảnh quán.
 */
export const EditShopProfileModal: React.FC<EditShopProfileModalProps> = ({
  visible,
  shop,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState(() => profileFormFromShop(shop));
  const coverUpload = useImageUpload("shop-cover", { aspect: [16, 9] });
  const galleryUpload = useImageUpload("shop-gallery", { aspect: [4, 3] });

  useEffect(() => {
    if (shop && visible) setForm(profileFormFromShop(shop));
  }, [shop, visible]);

  const update = <K extends keyof ShopProfileForm>(key: K, value: ShopProfileForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const pickCover = async () => {
    const url = await coverUpload.pickAndUpload();
    if (url) update("coverImageUrl", url);
  };
  const addGalleryImage = async () => {
    const url = await galleryUpload.pickAndUpload();
    if (url) setForm((prev) => ({ ...prev, galleryImages: [...prev.galleryImages, url] }));
  };

  const handleConfirm = () => {
    if (!shop) return;
    const initial = profileFormFromShop(shop);
    if (form.tagCodes.length === 0 && initial.tagCodes.length > 0) {
      Alert.alert("Thiếu phong cách", "Chọn ít nhất 1 phong cách để khách tìm thấy quán.");
      return;
    }
    const payload = profilePayload(initial, form);
    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }
    onSubmit(payload);
  };

  const switches: Array<{ key: "hasAc" | "hasPastryOrFood" | "allowOutdoorSmoking" | "isOpen247"; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }> = [
    { key: "hasAc", label: "Có điều hoà", icon: "snow-outline" },
    { key: "hasPastryOrFood", label: "Có bánh, đồ ăn", icon: "restaurant-outline" },
    { key: "allowOutdoorSmoking", label: "Có khu hút thuốc ngoài trời", icon: "cloud-outline" },
    { key: "isOpen247", label: "Mở cửa 24/7", icon: "time-outline" },
  ];

  return (
    <BottomSheetModal
      visible={visible}
      kicker="Hồ sơ quán · áp dụng ngay"
      title={shop?.name || "Quán sở hữu"}
      onClose={onClose}
    >
      <Text style={styles.sectionTitle}>Phong cách quán</Text>
      <Text style={styles.hint}>
        Tối đa {MAX_STYLE_TAGS}. Phong cách chọn đầu tiên là phong cách chính, quyết định màu ghim trên bản đồ.
      </Text>
      <MultiChipSelector
        options={STYLE_OPTIONS}
        values={form.tagCodes}
        onChange={(v) => update("tagCodes", v)}
        max={MAX_STYLE_TAGS}
        onLimit={() => Alert.alert("Đã đủ phong cách", `Chọn tối đa ${MAX_STYLE_TAGS} phong cách.`)}
        ordered
      />

      <Text style={styles.sectionTitle}>Top {MAX_SHOP_STRENGTHS} điểm mạnh</Text>
      <Text style={styles.hint}>Hiện nổi bật trên trang quán theo thứ tự bạn chọn.</Text>
      <MultiChipSelector
        options={STRENGTH_OPTIONS}
        values={form.strengths}
        onChange={(v) => update("strengths", v)}
        max={MAX_SHOP_STRENGTHS}
        onLimit={() =>
          Alert.alert("Đã đủ điểm mạnh", `Chọn tối đa ${MAX_SHOP_STRENGTHS} điểm mạnh nổi bật nhất.`)
        }
        ordered
      />

      <Text style={styles.sectionTitle}>Không gian làm việc</Text>
      <Text style={styles.fieldLabel}>Wi-Fi</Text>
      <ChipSelector options={WIFI_OPTIONS} value={form.wifiQuality} onChange={(v) => update("wifiQuality", v)} />
      <Text style={styles.fieldLabel}>Ổ cắm điện</Text>
      <ChipSelector options={OUTLET_OPTIONS} value={form.powerOutlets} onChange={(v) => update("powerOutlets", v)} />
      <Text style={styles.fieldLabel}>Độ ồn</Text>
      <ChipSelector options={NOISE_OPTIONS} value={form.noiseLevel} onChange={(v) => update("noiseLevel", v)} />
      <Text style={styles.fieldLabel}>Kiểu chỗ ngồi</Text>
      <ChipSelector
        options={SEATING_OPTIONS}
        value={form.seatingComfort}
        onChange={(v) => update("seatingComfort", v)}
      />
      <View style={styles.switchCard}>
        {switches.map((item, idx) => (
          <View key={item.key} style={[styles.switchRow, idx > 0 && styles.switchRowBorder]}>
            <View style={styles.switchLabelGroup}>
              <Ionicons name={item.icon} size={18} color={COLORS.primary} />
              <Text style={styles.switchText}>{item.label}</Text>
            </View>
            <Switch
              value={form[item.key]}
              onValueChange={(v) => update(item.key, v)}
              trackColor={{ false: COLORS.track, true: COLORS.accent }}
              accessibilityLabel={item.label}
            />
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Cà phê</Text>
      <Text style={styles.fieldLabel}>Cách pha</Text>
      <MultiChipSelector options={BREW_OPTIONS} values={form.brewMethods} onChange={(v) => update("brewMethods", v)} />
      <View style={styles.switchCard}>
        <View style={styles.switchRow}>
          <View style={styles.switchLabelGroup}>
            <Ionicons name="flame-outline" size={18} color={COLORS.primary} />
            <Text style={styles.switchText}>Quán tự rang hạt</Text>
          </View>
          <Switch
            value={form.roastsInHouse}
            onValueChange={(v) => update("roastsInHouse", v)}
            trackColor={{ false: COLORS.track, true: COLORS.accent }}
            accessibilityLabel="Quán tự rang hạt"
          />
        </View>
      </View>
      <Text style={styles.fieldLabel}>Nguồn hạt</Text>
      <TextInput
        style={styles.input}
        value={form.beanOriginNote}
        onChangeText={(v) => update("beanOriginNote", v)}
        placeholder="VD: Arabica Cầu Đất, Ethiopia Yirgacheffe"
        placeholderTextColor={COLORS.textMuted}
        maxLength={200}
      />

      <Text style={styles.sectionTitle}>Ảnh quán</Text>
      <Text style={styles.fieldLabel}>Ảnh bìa</Text>
      {form.coverImageUrl ? (
        <View>
          <Image source={{ uri: form.coverImageUrl }} style={styles.cover} />
          <View style={styles.photoActions}>
            <TouchableOpacity onPress={pickCover} disabled={coverUpload.uploading}>
              <Text style={styles.link}>Đổi ảnh bìa</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => update("coverImageUrl", null)}>
              <Text style={styles.linkDanger}>Xoá ảnh bìa</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.addPhoto} onPress={pickCover} disabled={coverUpload.uploading}>
          {coverUpload.uploading ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : (
            <>
              <Ionicons name="image-outline" size={18} color={COLORS.primary} />
              <Text style={styles.link}>Chọn ảnh bìa</Text>
            </>
          )}
        </TouchableOpacity>
      )}

      <Text style={styles.fieldLabel}>
        Ảnh không gian, đồ uống ({form.galleryImages.length}/{MAX_GALLERY_IMAGES})
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryRow}>
        {form.galleryImages.map((url, idx) => (
          <View key={`${url}-${idx}`}>
            <Image source={{ uri: url }} style={styles.thumb} />
            <TouchableOpacity
              style={styles.removeThumb}
              onPress={() => update("galleryImages", form.galleryImages.filter((_, i) => i !== idx))}
              accessibilityLabel={`Xoá ảnh ${idx + 1}`}
            >
              <Ionicons name="close" size={14} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        ))}
        {form.galleryImages.length < MAX_GALLERY_IMAGES ? (
          <TouchableOpacity
            style={[styles.thumb, styles.addThumb]}
            onPress={addGalleryImage}
            disabled={galleryUpload.uploading}
            accessibilityLabel="Thêm ảnh quán"
          >
            {galleryUpload.uploading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <Ionicons name="add" size={22} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      <TouchableOpacity style={styles.submitBtn} onPress={handleConfirm} disabled={submitting}>
        {submitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.white} />
            <Text style={styles.submitBtnText}>Lưu hồ sơ quán</Text>
          </>
        )}
      </TouchableOpacity>
      <Text style={styles.footNote}>Khách thấy thay đổi ngay trên trang quán và khi lọc tìm quán.</Text>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.textMain, marginTop: 18, marginBottom: 4 },
  hint: { fontSize: 12, color: COLORS.textMuted, marginBottom: 8 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: COLORS.textMuted, marginTop: 12, marginBottom: 6 },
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
  switchCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    marginTop: 12,
  },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
  switchRowBorder: { borderTopWidth: 1, borderTopColor: COLORS.border },
  switchLabelGroup: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  switchText: { fontSize: 13, fontWeight: "700", color: COLORS.textMain, flexShrink: 1 },
  cover: { width: "100%", aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: COLORS.subtle },
  photoActions: { flexDirection: "row", gap: 16, marginTop: 8 },
  addPhoto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
  },
  galleryRow: { gap: 10, paddingVertical: 2 },
  thumb: { width: 104, height: 78, borderRadius: 12, backgroundColor: COLORS.subtle },
  addThumb: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  removeThumb: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  link: { fontSize: 13, fontWeight: "700", color: COLORS.accent },
  linkDanger: { fontSize: 13, fontWeight: "700", color: COLORS.danger },
  submitBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  submitBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  footNote: { fontSize: 11.5, color: COLORS.textMuted, textAlign: "center", marginTop: 8 },
});

import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import { useImageUpload } from "../../hooks/useImageUpload";
import { COLORS } from "../../theme/theme";
import {
  MenuCategory,
  MenuItemPayload,
  OwnedShopItem,
  ShopMenuItem,
} from "../../types/api.types";
import { formatCurrencyVnd } from "../../utils/formatters";
import { BottomSheetModal, ChipOption, ChipSelector, FormField, PrimaryButton } from "../ui";

export const MENU_CATEGORY_LABEL: Record<MenuCategory, string> = {
  SIGNATURE: "Signature",
  COFFEE: "Cà phê",
  MATCHA_TEA: "Matcha & Trà",
  PASTRY_BRUNCH: "Bánh & Brunch",
  OTHER: "Khác",
};
const CATEGORY_ORDER = Object.keys(MENU_CATEGORY_LABEL) as MenuCategory[];
const CATEGORY_OPTIONS: ChipOption<MenuCategory>[] = CATEGORY_ORDER.map((value) => ({
  value,
  label: MENU_CATEGORY_LABEL[value],
}));

interface MenuForm {
  name: string;
  category: MenuCategory;
  price: string;
  description: string;
  isMustTry: boolean;
  imageUrl: string;
}

const EMPTY_FORM: MenuForm = {
  name: "",
  category: "COFFEE",
  price: "",
  description: "",
  isMustTry: false,
  imageUrl: "",
};

function formFromItem(item: ShopMenuItem): MenuForm {
  return {
    name: item.name,
    category: (CATEGORY_ORDER as string[]).includes(item.category)
      ? (item.category as MenuCategory)
      : "OTHER",
    price: item.price ? String(item.price) : "",
    description: item.description ?? "",
    isMustTry: item.isMustTry,
    imageUrl: item.imageUrl ?? "",
  };
}

export interface MenuManagerModalProps {
  visible: boolean;
  shop?: OwnedShopItem;
  saving: boolean;
  deleting: boolean;
  onClose: () => void;
  onSave: (args: { itemId?: string; payload: MenuItemPayload }) => Promise<unknown>;
  onDelete: (itemId: string) => Promise<unknown>;
}

/**
 * Domain Component: Quản lý thực đơn của quán (thêm / sửa / xoá món), áp dụng ngay.
 * Một sheet hai chế độ: danh sách theo nhóm món, và form thêm / sửa một món.
 */
export const MenuManagerModal: React.FC<MenuManagerModalProps> = ({
  visible,
  shop,
  saving,
  deleting,
  onClose,
  onSave,
  onDelete,
}) => {
  // `undefined`: đang xem danh sách; `null`: thêm món mới; còn lại: sửa món đó.
  const [editing, setEditing] = useState<ShopMenuItem | null | undefined>(undefined);
  const [form, setForm] = useState<MenuForm>(EMPTY_FORM);
  const { pickAndUpload, uploading } = useImageUpload("menu-item", { aspect: [1, 1] });

  useEffect(() => {
    if (!visible) setEditing(undefined);
  }, [visible]);

  const items = shop?.menuItems ?? [];
  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    items: items.filter((item) =>
      category === "OTHER"
        ? !(CATEGORY_ORDER as string[]).includes(item.category) || item.category === "OTHER"
        : item.category === category
    ),
  })).filter((group) => group.items.length > 0);

  const openForm = (item: ShopMenuItem | null) => {
    setForm(item ? formFromItem(item) : EMPTY_FORM);
    setEditing(item);
  };

  const update = <K extends keyof MenuForm>(key: K, value: MenuForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    const name = form.name.trim();
    if (!name) {
      Alert.alert("Thiếu tên món", "Vui lòng nhập tên món.");
      return;
    }
    const priceText = form.price.replace(/[.,\s]/g, "");
    const price = priceText ? Number(priceText) : null;
    if (price !== null && (!Number.isInteger(price) || price < 0)) {
      Alert.alert("Giá chưa hợp lệ", "Nhập giá bằng số, ví dụ 45000.");
      return;
    }
    const payload: MenuItemPayload = {
      name,
      category: form.category,
      price,
      description: form.description.trim() || null,
      isMustTry: form.isMustTry,
      imageUrl: form.imageUrl || null,
    };
    try {
      await onSave({ itemId: editing?.id, payload });
      setEditing(undefined);
    } catch (error) {
      Alert.alert("Không lưu được món", getApiErrorMessage(error, "Vui lòng thử lại."));
    }
  };

  const confirmDelete = (item: ShopMenuItem) => {
    Alert.alert("Xoá món?", `"${item.name}" sẽ biến mất khỏi trang quán.`, [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await onDelete(item.id);
            setEditing(undefined);
          } catch (error) {
            Alert.alert("Không xoá được món", getApiErrorMessage(error, "Vui lòng thử lại."));
          }
        },
      },
    ]);
  };

  const handlePickImage = async () => {
    const url = await pickAndUpload();
    if (url) update("imageUrl", url);
  };

  const inForm = editing !== undefined;

  return (
    <BottomSheetModal
      visible={visible}
      kicker="Thực đơn · áp dụng ngay"
      title={inForm ? (editing ? "Sửa món" : "Thêm món mới") : shop?.name || "Thực đơn"}
      onClose={inForm ? () => setEditing(undefined) : onClose}
    >
      {inForm ? (
        <>
          <FormField
            label="Tên món *"
            value={form.name}
            onChangeText={(v) => update("name", v)}
            placeholder="VD: Bạc xỉu muối"
            maxLength={200}
          />
          <Text style={styles.label}>Nhóm món</Text>
          <ChipSelector
            options={CATEGORY_OPTIONS}
            value={form.category}
            onChange={(v) => update("category", v)}
          />
          <FormField
            label="Giá (VNĐ)"
            value={form.price}
            onChangeText={(v) => update("price", v)}
            keyboardType="numeric"
            placeholder="Để trống nếu chưa muốn hiện giá"
          />
          <FormField
            label="Mô tả ngắn"
            value={form.description}
            onChangeText={(v) => update("description", v)}
            placeholder="VD: Espresso, sữa đặc, kem muối Hải Hậu"
            multiline
            maxLength={500}
            style={{ minHeight: 64 }}
          />
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchText}>Món khuyên thử (Must-try)</Text>
              <Text style={styles.switchHint}>Hiện nổi bật đầu thực đơn trên trang quán</Text>
            </View>
            <Switch
              value={form.isMustTry}
              onValueChange={(v) => update("isMustTry", v)}
              trackColor={{ false: COLORS.track, true: COLORS.accent }}
            />
          </View>

          <Text style={styles.label}>Ảnh món (không bắt buộc)</Text>
          <View style={styles.imageRow}>
            <TouchableOpacity
              style={styles.imageBox}
              onPress={handlePickImage}
              disabled={uploading}
              accessibilityLabel="Chọn ảnh món"
            >
              {uploading ? (
                <ActivityIndicator color={COLORS.primary} />
              ) : form.imageUrl ? (
                <Image source={{ uri: form.imageUrl }} style={styles.image} />
              ) : (
                <Ionicons name="image-outline" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
            {form.imageUrl ? (
              <TouchableOpacity onPress={() => update("imageUrl", "")}>
                <Text style={styles.removeText}>Bỏ ảnh</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <PrimaryButton
            label={editing ? "Lưu món" : "Thêm vào thực đơn"}
            icon="checkmark-circle"
            loading={saving}
            disabled={uploading}
            onPress={handleSave}
          />
          {editing ? (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => confirmDelete(editing)}
              disabled={deleting}
            >
              <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
              <Text style={styles.deleteText}>Xoá món này</Text>
            </TouchableOpacity>
          ) : null}
        </>
      ) : (
        <>
          {grouped.length === 0 ? (
            <Text style={styles.empty}>
              Thực đơn đang trống. Thêm các món chủ lực để khách biết nên gọi gì khi ghé quán.
            </Text>
          ) : (
            grouped.map((group) => (
              <View key={group.category} style={styles.group}>
                <Text style={styles.groupTitle}>
                  {MENU_CATEGORY_LABEL[group.category]} ({group.items.length})
                </Text>
                {group.items.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.itemRow}
                    onPress={() => openForm(item)}
                    accessibilityLabel={`Sửa ${item.name}`}
                  >
                    {item.imageUrl ? (
                      <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
                    ) : (
                      <View style={[styles.thumb, styles.thumbEmpty]}>
                        <Ionicons name="cafe-outline" size={16} color={COLORS.primary} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {item.name}
                        {item.isMustTry ? "  ★" : ""}
                      </Text>
                      {item.description ? (
                        <Text style={styles.itemDesc} numberOfLines={1}>
                          {item.description}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={styles.itemPrice}>
                      {item.price ? formatCurrencyVnd(item.price) : "—"}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            ))
          )}
          <PrimaryButton label="Thêm món" icon="add-circle" onPress={() => openForm(null)} />
        </>
      )}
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
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
  },
  switchText: { fontSize: 13, fontWeight: "700", color: COLORS.textMain },
  switchHint: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  imageRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  imageBox: {
    width: 76,
    height: 76,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  removeText: { fontSize: 12, fontWeight: "700", color: COLORS.danger },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    marginTop: 6,
  },
  deleteText: { fontSize: 13, fontWeight: "700", color: COLORS.danger },
  empty: { fontSize: 12.5, color: COLORS.textMuted, lineHeight: 18 },
  group: { marginBottom: 10 },
  groupTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  thumb: { width: 38, height: 38, borderRadius: 10 },
  thumbEmpty: {
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  itemName: { fontSize: 13.5, fontWeight: "700", color: COLORS.textMain },
  itemDesc: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
  itemPrice: { fontSize: 12.5, fontWeight: "700", color: COLORS.primary },
});

import React, { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../components/ui/Text";
import { ChipSelector, FormField, PrimaryButton } from "../../components/ui";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { RootStackNavigation } from "../../navigation/types";
import { useAvatarEditor, useResponsive, useTasteProfile } from "../../hooks";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  AccountSettingsCard,
  MultiChoiceChips,
  MultiChoiceOption,
  PreferenceSwitchRow,
  ProfileHeader,
} from "../../components/user";
import { COLORS, HANOI_DISTRICTS, STYLE_TAGS_META } from "../../theme/theme";
import {
  FAVORITE_DRINK_PRESETS,
  MAX_FAVORITE_DRINKS,
  MAX_PRICE_PRESETS,
} from "../../constants/shopPresets";

const PRICE_OPTIONS = MAX_PRICE_PRESETS.map((p) => ({ value: p.value, label: p.label }));

const drinkIcon = (selected: boolean) => (
  <MaterialCommunityIcons
    name="coffee-outline"
    size={14}
    color={selected ? COLORS.white : COLORS.textMuted}
  />
);

const DISTRICT_OPTIONS: MultiChoiceOption[] = HANOI_DISTRICTS.map((dist) => ({
  value: dist,
  label: dist,
  renderIcon: (selected) => (
    <Ionicons
      name={selected ? "location" : "location-outline"}
      size={13}
      color={selected ? COLORS.white : COLORS.textMuted}
    />
  ),
}));

const STYLE_OPTIONS: MultiChoiceOption[] = STYLE_TAGS_META.filter(
  (t) => t.code !== "ALL"
).map((tag) => ({
  value: tag.code,
  label: tag.nameVi,
  renderIcon: (selected) => (
    <MaterialCommunityIcons
      name={tag.iconName}
      size={14}
      color={selected ? COLORS.white : tag.color}
    />
  ),
}));

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const { user, logout } = useAuth();
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();
  const taste = useTasteProfile();
  const avatarEditor = useAvatarEditor();
  const [drinkDraft, setDrinkDraft] = useState<string>("");

  // Gợi ý cố định + các món người dùng tự thêm (để bỏ chọn được).
  const drinkOptions = useMemo<MultiChoiceOption[]>(() => {
    const custom = taste.favoriteDrinks.filter((d) => !FAVORITE_DRINK_PRESETS.includes(d));
    return [...FAVORITE_DRINK_PRESETS, ...custom].map((drink) => ({
      value: drink,
      label: drink,
      renderIcon: drinkIcon,
    }));
  }, [taste.favoriteDrinks]);

  const handleAddDrink = () => {
    const result = taste.addDrink(drinkDraft);
    if (result === "full") {
      Alert.alert("Đã đủ món", `Bạn chỉ chọn được tối đa ${MAX_FAVORITE_DRINKS} món yêu thích.`);
      return;
    }
    setDrinkDraft("");
  };

  const handleToggleDrink = (drink: string) => {
    if (!taste.favoriteDrinks.includes(drink) && taste.favoriteDrinks.length >= MAX_FAVORITE_DRINKS) {
      Alert.alert("Đã đủ món", `Bạn chỉ chọn được tối đa ${MAX_FAVORITE_DRINKS} món yêu thích.`);
      return;
    }
    taste.toggleDrink(drink);
  };

  const handleSaveTaste = async () => {
    try {
      await taste.save();
      Alert.alert(
        "Đã lưu gu của bạn",
        "Trang chủ sẽ ưu tiên những quán hợp gu.",
      );
    } catch (error) {
      Alert.alert(
        "Lỗi",
        getApiErrorMessage(error, "Không thể cập nhật Gu thưởng thức lúc này."),
      );
    }
  };

  return (
    <View style={styles.safeArea}>
      <ProfileHeader
        fullName={user?.fullName}
        email={user?.email}
        avatarUrl={user?.avatarUrl}
        onPressAvatar={avatarEditor.openMenu}
        avatarBusy={avatarEditor.busy}
      />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: 14,
          paddingBottom: 32,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
          <View style={styles.tasteCard}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="options-outline" size={rf(18)} color={COLORS.primary} />
              <Text style={[styles.cardTitle, { fontSize: rf(15) }]}>
                Gu của bạn
              </Text>
            </View>
            <Text style={styles.cardSub}>
              Chọn khu vực, phong cách, món và mức giá bạn thích. Quán hợp gu được cộng điểm
              và đẩy lên đầu Trang chủ (quán khác vẫn hiện).
            </Text>
            <View style={[styles.statusPill, taste.hasSavedProfile && styles.statusPillOn]}>
              <Ionicons
                name={taste.hasSavedProfile ? "sparkles" : "information-circle-outline"}
                size={13}
                color={taste.hasSavedProfile ? COLORS.accent : COLORS.textMuted}
              />
              <Text style={styles.statusText}>
                {taste.hasSavedProfile
                  ? "Trang chủ đang ưu tiên theo Gu đã lưu"
                  : "Chưa lưu Gu: Trang chủ đang xếp theo điểm và khoảng cách"}
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Quận bạn hay lui tới</Text>
            <MultiChoiceChips
              options={DISTRICT_OPTIONS}
              selectedValues={taste.districts}
              onToggle={taste.toggleDistrict}
            />

            <Text style={styles.fieldLabel}>Phong cách quán yêu thích</Text>
            <MultiChoiceChips
              options={STYLE_OPTIONS}
              selectedValues={taste.styleCodes}
              onToggle={taste.toggleStyle}
            />

            <Text style={styles.fieldLabel}>Món bạn hay gọi</Text>
            <MultiChoiceChips
              options={drinkOptions}
              selectedValues={taste.favoriteDrinks}
              onToggle={handleToggleDrink}
            />
            <FormField
              label="Thêm món khác"
              placeholder="VD: Cà phê muối"
              value={drinkDraft}
              onChangeText={setDrinkDraft}
              onSubmitEditing={handleAddDrink}
              returnKeyType="done"
              maxLength={50}
              hint={`Nhấn Xong để thêm · đã chọn ${taste.favoriteDrinks.length}/${MAX_FAVORITE_DRINKS} món`}
            />

            <Text style={styles.fieldLabel}>Mức giá bạn thấy hợp lý (giá thấp nhất của quán)</Text>
            <ChipSelector
              options={PRICE_OPTIONS}
              value={taste.maxPrice}
              onChange={taste.setMaxPrice}
            />

            <Text style={styles.fieldLabel}>Tiện ích cần có</Text>
            <PreferenceSwitchRow
              icon={<MaterialCommunityIcons name="laptop" size={16} color={COLORS.primary} />}
              label="Bàn cao, nhiều ổ điện để làm việc"
              value={taste.needsWorkTable}
              onValueChange={taste.setNeedsWorkTable}
            />
            <PreferenceSwitchRow
              icon={<Ionicons name="car-outline" size={17} color={COLORS.primary} />}
              label="Có chỗ đỗ ô tô"
              value={taste.needsCarParking}
              onValueChange={taste.setNeedsCarParking}
            />
            <PreferenceSwitchRow
              icon={<Ionicons name="paw-outline" size={17} color={COLORS.primary} />}
              label="Thường đi cùng thú cưng"
              value={taste.needsPetFriendly}
              onValueChange={taste.setNeedsPetFriendly}
            />

            <PrimaryButton
              label="Lưu gu của tôi"
              icon="checkmark-circle-outline"
              loading={taste.saving}
              onPress={handleSaveTaste}
            />
          </View>

          <AccountSettingsCard onOpenMyReviews={() => navigation.navigate("MyReviews")} />

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
            <Text style={styles.logoutBtnText}>Đăng xuất</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  tasteCard: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardTitle: { fontWeight: "700", color: COLORS.textMain },
  cardSub: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "stretch",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: COLORS.background,
  },
  statusPillOn: { backgroundColor: COLORS.brandSoft },
  statusText: { flexShrink: 1, flex: 1, fontSize: 12, color: COLORS.textMain },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
    marginTop: 6,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.dangerSoft,
    paddingVertical: 14,
    borderRadius: 14,
  },
  logoutBtnText: { color: COLORS.danger, fontWeight: "700", fontSize: 13 },
});

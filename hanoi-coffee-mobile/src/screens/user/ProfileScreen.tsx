import React from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { RootStackNavigation } from "../../navigation/types";
import { useResponsive, useTasteProfile } from "../../hooks";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  AccountSettingsCard,
  MultiChoiceChips,
  MultiChoiceOption,
  PreferenceSwitchRow,
  ProfileHeader,
} from "../../components/user";
import { COLORS, HANOI_DISTRICTS, STYLE_TAGS_META } from "../../theme/theme";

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

  const handleSaveTaste = async () => {
    try {
      await taste.save();
      Alert.alert(
        "Đã lưu Gu thưởng thức!",
        "Trang chủ sẽ ưu tiên gợi ý những quán hợp Gu của bạn.",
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
                Hồ Sơ Gu Thưởng Thức (10 Giây)
              </Text>
            </View>
            <Text style={styles.cardSub}>
              Chọn khu vực và phong cách bạn yêu thích để hệ thống ưu tiên xếp
              hạng quán phù hợp nhất.
            </Text>

            <Text style={styles.fieldLabel}>1. Quận Hà Nội bạn hay lui tới</Text>
            <MultiChoiceChips
              options={DISTRICT_OPTIONS}
              selectedValues={taste.districts}
              onToggle={taste.toggleDistrict}
            />

            <Text style={styles.fieldLabel}>2. Phong cách quán yêu thích</Text>
            <MultiChoiceChips
              options={STYLE_OPTIONS}
              selectedValues={taste.styleCodes}
              onToggle={taste.toggleStyle}
            />

            <Text style={styles.fieldLabel}>3. Tiện ích ưu tiên hàng đầu</Text>
            <PreferenceSwitchRow
              icon={<MaterialCommunityIcons name="laptop" size={16} color={COLORS.primary} />}
              label="Cần bàn ghế cao & nhiều ổ điện làm việc"
              value={taste.needsWorkTable}
              onValueChange={taste.setNeedsWorkTable}
            />
            <PreferenceSwitchRow
              icon={<Ionicons name="car-outline" size={17} color={COLORS.primary} />}
              label="Cần chỗ đỗ xe ô tô thuận tiện"
              value={taste.needsCarParking}
              onValueChange={taste.setNeedsCarParking}
            />
            <PreferenceSwitchRow
              icon={<Ionicons name="paw-outline" size={17} color={COLORS.primary} />}
              label="Thường đi cùng thú cưng"
              value={taste.needsPetFriendly}
              onValueChange={taste.setNeedsPetFriendly}
            />

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveTaste}
              disabled={taste.saving}
            >
              <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.white} />
              <Text style={styles.saveBtnText}>
                {taste.saving ? "Đang lưu..." : "Lưu Hồ Sơ Gu Thưởng Thức"}
              </Text>
            </TouchableOpacity>
          </View>

          <AccountSettingsCard onOpenMyReviews={() => navigation.navigate("MyReviews")} />

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
            <Text style={styles.logoutBtnText}>Đăng Xuất Tài Khoản</Text>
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
  cardTitle: { fontWeight: "800", color: COLORS.textMain },
  cardSub: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.textMain,
    marginTop: 6,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 6,
  },
  saveBtnText: { color: COLORS.white, fontWeight: "800", fontSize: 13 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FEE2E2",
    paddingVertical: 14,
    borderRadius: 14,
  },
  logoutBtnText: { color: COLORS.danger, fontWeight: "800", fontSize: 13 },
});

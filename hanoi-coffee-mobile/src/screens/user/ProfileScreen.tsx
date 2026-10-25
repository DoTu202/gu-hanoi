import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, HANOI_DISTRICTS, STYLE_TAGS_META } from "../../theme/theme";

export const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user, updateTasteProfile, logout } = useAuth();
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();

  const initialTaste = user?.tasteProfile;
  const [districts, setDistricts] = useState<string[]>(
    initialTaste?.preferredDistricts || ["Ba Đình", "Hoàn Kiếm", "Tây Hồ"],
  );
  const [stylesList, setStylesList] = useState<string[]>(
    initialTaste?.preferredStyles || ["SPECIALTY", "WORK_STUDY"],
  );
  const [needsWorkTable, setNeedsWorkTable] = useState<boolean>(
    initialTaste?.needsWorkTable ?? true,
  );
  const [needsCarParking, setNeedsCarParking] = useState<boolean>(
    initialTaste?.needsCarParking ?? false,
  );
  const [saving, setSaving] = useState<boolean>(false);

  const toggleItem = (
    list: string[],
    item: string,
    setter: (val: string[]) => void,
  ) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleSaveTaste = async () => {
    setSaving(true);
    try {
      await updateTasteProfile({
        preferredDistricts: districts,
        preferredStyles: stylesList,
        needsWorkTable,
        needsCarParking,
      });
      Alert.alert(
        "Đã lưu Gu thưởng thức!",
        "Hệ thống đã cập nhật hồ sơ cá nhân hóa (user_taste_profiles) của bạn.",
      );
    } catch {
      Alert.alert("Lỗi", "Không thể cập nhật Gu thưởng thức lúc này.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* HEADER BANNER ESPRESSO ĐỒNG BỘ THƯƠNG HIỆU */}
      <View
        style={[
          styles.headerBanner,
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.avatarBox}>
            <Ionicons name="person" size={26} color={COLORS.white} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.kickerRow}>
              <MaterialCommunityIcons
                name="shield-check"
                size={13}
                color="#FDE68A"
              />
              <Text style={styles.kickerText}>THÀNH VIÊN GU HÀ NỘI</Text>
            </View>
            <Text style={[styles.headerTitle, { fontSize: rf(19) }]}>
              {user?.fullName || "Khách Hàng Gu Cà Phê"}
            </Text>
            <Text style={styles.headerSubtitle}>{user?.email}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: 14,
          paddingBottom: 32,
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: contentMaxWidth,
            gap: 14,
          }}
        >

          <View style={styles.tasteCard}>
            <View style={styles.cardTitleRow}>
              <Ionicons
                name="options-outline"
                size={rf(18)}
                color={COLORS.primary}
              />
              <Text style={[styles.cardTitle, { fontSize: rf(15) }]}>
                Hồ Sơ Gu Thưởng Thức (10 Giây)
              </Text>
            </View>
            <Text style={styles.cardSub}>
              Chọn khu vực và phong cách bạn yêu thích để hệ thống ưu tiên xếp
              hạng quán phù hợp nhất.
            </Text>

            <Text style={styles.fieldLabel}>
              1. Quận Hà Nội bạn hay lui tới
            </Text>
            <View style={styles.chipWrap}>
              {HANOI_DISTRICTS.map((dist) => {
                const selected = districts.includes(dist);
                return (
                  <TouchableOpacity
                    key={dist}
                    style={[
                      styles.choiceChip,
                      selected && styles.choiceChipActive,
                    ]}
                    onPress={() => toggleItem(districts, dist, setDistricts)}
                  >
                    <Ionicons
                      name={selected ? "location" : "location-outline"}
                      size={13}
                      color={selected ? COLORS.white : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.choiceChipText,
                        selected && styles.choiceChipTextActive,
                      ]}
                    >
                      {dist}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>2. Phong cách quán yêu thích</Text>
            <View style={styles.chipWrap}>
              {STYLE_TAGS_META.filter((t) => t.code !== "ALL").map((tag) => {
                const selected = stylesList.includes(tag.code);
                return (
                  <TouchableOpacity
                    key={tag.code}
                    style={[
                      styles.choiceChip,
                      selected && styles.choiceChipActive,
                    ]}
                    onPress={() =>
                      toggleItem(stylesList, tag.code, setStylesList)
                    }
                  >
                    <MaterialCommunityIcons
                      name={tag.iconName}
                      size={14}
                      color={selected ? COLORS.white : tag.color}
                    />
                    <Text
                      style={[
                        styles.choiceChipText,
                        selected && styles.choiceChipTextActive,
                      ]}
                    >
                      {tag.nameVi}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>3. Tiện ích ưu tiên hàng đầu</Text>
            <View style={styles.switchRow}>
              <View style={styles.switchIconLabel}>
                <MaterialCommunityIcons
                  name="laptop"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.switchLabel}>
                  Cần bàn ghế cao & nhiều ổ điện làm việc
                </Text>
              </View>
              <Switch
                value={needsWorkTable}
                onValueChange={setNeedsWorkTable}
              />
            </View>
            <View style={styles.switchRow}>
              <View style={styles.switchIconLabel}>
                <Ionicons name="car-outline" size={17} color={COLORS.primary} />
                <Text style={styles.switchLabel}>
                  Cần chỗ đỗ xe ô tô thuận tiện
                </Text>
              </View>
              <Switch
                value={needsCarParking}
                onValueChange={setNeedsCarParking}
              />
            </View>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveTaste}
              disabled={saving}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color={COLORS.white}
              />
              <Text style={styles.saveBtnText}>
                {saving ? "Đang lưu..." : "Lưu Hồ Sơ Gu Thưởng Thức"}
              </Text>
            </TouchableOpacity>
          </View>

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
  headerBanner: {
    width: "100%",
    backgroundColor: COLORS.textMain,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.accent,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  kickerText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontWeight: "800",
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#D4C7BC",
    marginTop: 1,
  },
  userName: { fontWeight: "800", color: COLORS.textMain },
  userEmail: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  roleTagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  roleTag: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.success,
  },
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
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choiceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  choiceChipActive: { backgroundColor: COLORS.primary },
  choiceChipText: { fontSize: 12, fontWeight: "600", color: COLORS.textMain },
  choiceChipTextActive: { color: COLORS.white, fontWeight: "700" },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  switchIconLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMain,
    flex: 1,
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

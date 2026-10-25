import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { apiClient } from "../../api/client";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, STYLE_TAGS_META } from "../../theme/theme";
import {
  ModerationRequestItem,
  ModerationRequestType,
  ModerationStatus,
  SubmitNewShopPayload,
} from "../../types/api.types";

const HANOI_DISTRICT_PRESETS: Array<{
  district: string;
  lat: number;
  lng: number;
}> = [
    { district: "Hoàn Kiếm", lat: 21.0285, lng: 105.8542 },
    { district: "Ba Đình", lat: 21.0341, lng: 105.8372 },
    { district: "Tây Hồ", lat: 21.0682, lng: 105.8239 },
    { district: "Đống Đa", lat: 21.0146, lng: 105.8295 },
    { district: "Hai Bà Trưng", lat: 21.0122, lng: 105.8478 },
    { district: "Cầu Giấy", lat: 21.0362, lng: 105.7906 },
    { district: "Long Biên", lat: 21.0445, lng: 105.8752 },
    { district: "Hà Đông", lat: 20.9714, lng: 105.7788 },
  ];

const PRICE_PRESETS = [
  { label: "35k – 65k", min: "35000", max: "65000" },
  { label: "45k – 75k", min: "45000", max: "75000" },
  { label: "55k – 95k", min: "55000", max: "95000" },
];

const HOURS_PRESETS = [
  { label: "07:00 – 22:00", open: "07:00", close: "22:00" },
  { label: "07:30 – 22:30", open: "07:30", close: "22:30" },
  { label: "08:00 – 23:00", open: "08:00", close: "23:00" },
];

const slugifyVietnamese = (input: string): string => {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

function getRequestTypeMeta(type: ModerationRequestType) {
  switch (type) {
    case "NEW_SHOP_SUBMISSION":
      return {
        labelVi: "Đăng Ký Quán Mới",
        icon: "storefront-outline" as const,
        color: COLORS.accent,
      };
    case "CLAIM_EXISTING_SHOP":
      return {
        labelVi: "Xác Thực Quyền Sở Hữu",
        icon: "key-outline" as const,
        color: COLORS.primary,
      };
    default:
      return {
        labelVi: "Cập Nhật Vận Hành",
        icon: "options-outline" as const,
        color: "#0284C7",
      };
  }
}

export const OwnerSubmitShopScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { rf, horizontalPadding, contentMaxWidth } = useResponsive();
  const [activeSubTab, setActiveSubTab] = useState<"FORM" | "HISTORY">("FORM");

  // State Form Đề Xuất Quán Mới
  const [name, setName] = useState<string>("");
  const [district, setDistrict] = useState<string>("Ba Đình");
  const [addressLine, setAddressLine] = useState<string>("");
  const [lat, setLat] = useState<string>("21.0341");
  const [lng, setLng] = useState<string>("105.8372");
  const [openTime, setOpenTime] = useState<string>("07:30");
  const [closeTime, setCloseTime] = useState<string>("22:30");
  const [priceMin, setPriceMin] = useState<string>("45000");
  const [priceMax, setPriceMax] = useState<string>("75000");
  const [wifiPassword, setWifiPassword] = useState<string>("hellocoffee");
  const [hasCarParking, setHasCarParking] = useState<boolean>(false);
  const [isPetFriendly, setIsPetFriendly] = useState<boolean>(true);
  const [parkingInfo, setParkingInfo] = useState<string>(
    "Đỗ xe máy miễn phí trước cửa quán"
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "SPECIALTY",
    "WORK_STUDY",
  ]);
  const [drink1Name, setDrink1Name] = useState<string>("Cold Brew Kem Muối");
  const [drink2Name, setDrink2Name] = useState<string>("Matcha Latte Uji");
  const [shortSummary, setShortSummary] = useState<string>(
    "Không gian Specialty Coffee & Workdate ngập tràn ánh sáng tự nhiên, ổ cắm tại mọi bàn và hạt rang thủ công."
  );
  const [submitting, setSubmitting] = useState<boolean>(false);

  // State Lịch sử Phiếu kiểm duyệt
  const [myRequests, setMyRequests] = useState<ModerationRequestItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchMyRequests = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await apiClient.get("/merchant/my-requests");
      const list: ModerationRequestItem[] = res.data?.data || res.data || [];
      setMyRequests(Array.isArray(list) ? list : []);
    } catch (error) {
      console.warn("Lỗi tải lịch sử phiếu đề xuất:", error);
    } finally {
      setLoadingHistory(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMyRequests();
  }, [fetchMyRequests]);

  const handleSelectDistrictPreset = (preset: {
    district: string;
    lat: number;
    lng: number;
  }) => {
    setDistrict(preset.district);
    const jitterLat = (preset.lat + (Math.random() - 0.5) * 0.004).toFixed(5);
    const jitterLng = (preset.lng + (Math.random() - 0.5) * 0.004).toFixed(5);
    setLat(jitterLat);
    setLng(jitterLng);
  };

  const toggleTag = (code: string) => {
    setSelectedTags((prev) =>
      prev.includes(code)
        ? prev.filter((item) => item !== code)
        : [...prev, code]
    );
  };

  const handleSubmitNewShop = async () => {
    if (!name.trim() || !addressLine.trim()) {
      Alert.alert(
        "Thiếu thông tin bắt buộc",
        "Vui lòng nhập đầy đủ Tên quán cà phê và Địa chỉ chi tiết tại Hà Nội."
      );
      return;
    }

    setSubmitting(true);
    try {
      const signatureDrinks: string[] = [];
      if (drink1Name.trim()) signatureDrinks.push(drink1Name.trim());
      if (drink2Name.trim()) signatureDrinks.push(drink2Name.trim());

      const generatedSlug = `${slugifyVietnamese(name)}-${slugifyVietnamese(
        district
      )}-${Date.now().toString().slice(-4)}`;

      const payload: SubmitNewShopPayload = {
        name: name.trim(),
        slug: generatedSlug,
        district,
        addressLine: addressLine.trim(),
        lat: Number(lat) || 21.0285,
        lng: Number(lng) || 105.8542,
        openTime: openTime.trim() || "07:30",
        closeTime: closeTime.trim() || "22:30",
        priceMin: Number(priceMin) || 40000,
        priceMax: Number(priceMax) || 75000,
        wifiPassword: wifiPassword.trim() || undefined,
        hasCarParking,
        isPetFriendly,
        parkingInfo: parkingInfo.trim() || undefined,
        tagCodes: selectedTags,
        signatureDrinks,
        shortSummary:
          shortSummary.trim() ||
          `Không gian cà phê tuyển chọn tại Quận ${district}, Hà Nội.`,
      };

      const res = await apiClient.post("/merchant/submissions", payload);

      Alert.alert(
        "Đã gửi hồ sơ quán mới!",
        res.data?.message ||
        `Hồ sơ quán "${name}" đã được đưa vào hàng đợi kiểm duyệt của Admin @bemycoffee.hn.`
      );

      setName("");
      setAddressLine("");
      await fetchMyRequests();
      setActiveSubTab("HISTORY");
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message ||
        "Không thể gửi hồ sơ quán mới. Vui lòng kiểm tra lại dữ liệu.";
      Alert.alert(
        "Lỗi gửi hồ sơ",
        Array.isArray(errMsg) ? errMsg.join("\n") : errMsg
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderStatusBadge = (status: ModerationStatus) => {
    switch (status) {
      case "APPROVED":
        return (
          <View style={[styles.statusBadge, { backgroundColor: "#E7F6EC" }]}>
            <Ionicons name="checkmark-circle" size={13} color="#1E7A4C" />
            <Text style={[styles.statusBadgeText, { color: "#1E7A4C" }]}>
              ĐÃ PHÊ DUYỆT
            </Text>
          </View>
        );
      case "REJECTED":
        return (
          <View style={[styles.statusBadge, { backgroundColor: "#FEE2E2" }]}>
            <Ionicons name="close-circle" size={13} color="#B91C1C" />
            <Text style={[styles.statusBadgeText, { color: "#B91C1C" }]}>
              TỪ CHỐI
            </Text>
          </View>
        );
      default:
        return (
          <View style={[styles.statusBadge, { backgroundColor: "#FEF3C7" }]}>
            <Ionicons name="time" size={13} color="#B45309" />
            <Text style={[styles.statusBadgeText, { color: "#B45309" }]}>
              ĐANG CHỜ DUYỆT
            </Text>
          </View>
        );
    }
  };

  const pendingCount = myRequests.filter((r) => r.status === "PENDING").length;
  const approvedCount = myRequests.filter(
    (r) => r.status === "APPROVED"
  ).length;

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* HEADER + SUB-TABS */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.kicker}>MERCHANT SUBMISSIONS · POSTGIS</Text>
            <Text style={[styles.title, { fontSize: rf(19) }]}>
              Đề Xuất Quán & Tiến Độ Duyệt
            </Text>
          </View>
          {pendingCount > 0 && (
            <View style={styles.pendingCountPill}>
              <View style={styles.pendingDot} />
              <Text style={styles.pendingCountText}>
                {pendingCount} chờ duyệt
              </Text>
            </View>
          )}
        </View>

        <View style={styles.segmentedBar}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeSubTab === "FORM" && styles.segmentBtnActive,
            ]}
            onPress={() => setActiveSubTab("FORM")}
          >
            <Ionicons
              name={
                activeSubTab === "FORM"
                  ? "add-circle"
                  : "add-circle-outline"
              }
              size={16}
              color={activeSubTab === "FORM" ? COLORS.white : "#E5DCD3"}
            />
            <Text
              style={[
                styles.segmentText,
                activeSubTab === "FORM" && styles.segmentTextActive,
              ]}
            >
              Đề Xuất Quán Mới
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeSubTab === "HISTORY" && styles.segmentBtnActive,
            ]}
            onPress={() => setActiveSubTab("HISTORY")}
          >
            <Ionicons
              name={
                activeSubTab === "HISTORY"
                  ? "document-text"
                  : "document-text-outline"
              }
              size={15}
              color={activeSubTab === "HISTORY" ? COLORS.white : "#E5DCD3"}
            />
            <Text
              style={[
                styles.segmentText,
                activeSubTab === "HISTORY" && styles.segmentTextActive,
              ]}
            >
              Lịch Sử Phiếu ({myRequests.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeSubTab === "FORM" ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: 14,
            paddingBottom: 44,
            alignItems: "center",
          }}
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
            {/* BƯỚC 1: ĐỊNH DANH & TỌA ĐỘ POSTGIS */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>01</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    Định Danh & Tọa Độ Bản Đồ
                  </Text>
                  <Text style={styles.cardSub}>
                    Tự động gắn tọa độ PostGIS theo Quận Hà Nội
                  </Text>
                </View>
              </View>

              <Text style={styles.label}>Tên quán cà phê *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="VD: The Wiselands Coffee - Quang Trung"
                placeholderTextColor={COLORS.textMuted}
              />

              {name.trim().length > 0 && (
                <View style={styles.slugPreviewBox}>
                  <Ionicons
                    name="link-outline"
                    size={13}
                    color={COLORS.accent}
                  />
                  <Text style={styles.slugPreviewText} numberOfLines={1}>
                    gu-hanoi.vn/shops/{slugifyVietnamese(name)}-
                    {slugifyVietnamese(district)}
                  </Text>
                </View>
              )}

              <Text style={styles.label}>
                Chọn Quận tại Hà Nội (Chạm để gợi ý GPS chuẩn):
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.districtRow}
              >
                {HANOI_DISTRICT_PRESETS.map((preset) => {
                  const active = district === preset.district;
                  return (
                    <TouchableOpacity
                      key={preset.district}
                      style={[
                        styles.districtChip,
                        active && styles.districtChipActive,
                      ]}
                      onPress={() => handleSelectDistrictPreset(preset)}
                    >
                      <Ionicons
                        name={active ? "location" : "location-outline"}
                        size={13}
                        color={active ? COLORS.white : COLORS.primary}
                      />
                      <Text
                        style={[
                          styles.districtChipText,
                          active && styles.districtChipTextActive,
                        ]}
                      >
                        {preset.district}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>
                Địa chỉ chi tiết (Số nhà, Ngõ, Phố) *
              </Text>
              <TextInput
                style={styles.input}
                value={addressLine}
                onChangeText={setAddressLine}
                placeholder="VD: Số 17 Ngõ 84 Ngọc Khánh, Ba Đình"
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Vĩ độ (Latitude)</Text>
                  <TextInput
                    style={styles.input}
                    value={lat}
                    onChangeText={setLat}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Kinh độ (Longitude)</Text>
                  <TextInput
                    style={styles.input}
                    value={lng}
                    onChangeText={setLng}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            {/* BƯỚC 2: VẬN HÀNH & TIỆN ÍCH THỰC TẾ */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>02</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    Giờ Mở Cửa, Khoảng Giá & Tiện Ích
                  </Text>
                  <Text style={styles.cardSub}>
                    Chọn nhanh preset hoặc nhập khung giờ riêng của quán
                  </Text>
                </View>
              </View>

              <Text style={styles.label}>Chọn nhanh khung giờ phổ biến:</Text>
              <View style={styles.presetRow}>
                {HOURS_PRESETS.map((hp) => {
                  const isPicked =
                    openTime === hp.open && closeTime === hp.close;
                  return (
                    <TouchableOpacity
                      key={hp.label}
                      style={[
                        styles.presetChip,
                        isPicked && styles.presetChipActive,
                      ]}
                      onPress={() => {
                        setOpenTime(hp.open);
                        setCloseTime(hp.close);
                      }}
                    >
                      <Text
                        style={[
                          styles.presetChipText,
                          isPicked && styles.presetChipTextActive,
                        ]}
                      >
                        {hp.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Giờ mở cửa</Text>
                  <TextInput
                    style={styles.input}
                    value={openTime}
                    onChangeText={setOpenTime}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Giờ đóng cửa</Text>
                  <TextInput
                    style={styles.input}
                    value={closeTime}
                    onChangeText={setCloseTime}
                  />
                </View>
              </View>

              <Text style={styles.label}>Chọn nhanh mức giá menu:</Text>
              <View style={styles.presetRow}>
                {PRICE_PRESETS.map((pp) => {
                  const isPicked =
                    priceMin === pp.min && priceMax === pp.max;
                  return (
                    <TouchableOpacity
                      key={pp.label}
                      style={[
                        styles.presetChip,
                        isPicked && styles.presetChipActive,
                      ]}
                      onPress={() => {
                        setPriceMin(pp.min);
                        setPriceMax(pp.max);
                      }}
                    >
                      <Text
                        style={[
                          styles.presetChipText,
                          isPicked && styles.presetChipTextActive,
                        ]}
                      >
                        {pp.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Giá tối thiểu (VNĐ)</Text>
                  <TextInput
                    style={styles.input}
                    value={priceMin}
                    onChangeText={setPriceMin}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Giá tối đa (VNĐ)</Text>
                  <TextInput
                    style={styles.input}
                    value={priceMax}
                    onChangeText={setPriceMax}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.label}>Mật khẩu Wi-Fi tại quán</Text>
              <TextInput
                style={styles.input}
                value={wifiPassword}
                onChangeText={setWifiPassword}
                placeholder="VD: coffee2026"
              />

              <Text style={styles.label}>Hướng dẫn chỗ gửi xe</Text>
              <TextInput
                style={styles.input}
                value={parkingInfo}
                onChangeText={setParkingInfo}
                placeholder="VD: Đỗ xe máy trước cửa, ô tô gửi cách 50m"
              />

              <View style={styles.switchLine}>
                <View style={styles.switchLabelWrap}>
                  <Ionicons
                    name="car-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.switchText}>
                    Có chỗ đỗ xe Ô tô (Car Parking)
                  </Text>
                </View>
                <Switch
                  value={hasCarParking}
                  onValueChange={setHasCarParking}
                  trackColor={{ false: "#D8CEBE", true: COLORS.accent }}
                />
              </View>

              <View style={styles.switchLine}>
                <View style={styles.switchLabelWrap}>
                  <MaterialCommunityIcons
                    name="paw-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.switchText}>
                    Cho phép mang thú cưng (Pet-Friendly)
                  </Text>
                </View>
                <Switch
                  value={isPetFriendly}
                  onValueChange={setIsPetFriendly}
                  trackColor={{ false: "#D8CEBE", true: COLORS.accent }}
                />
              </View>
            </View>

            {/* BƯỚC 3: GU KHÔNG GIAN & SIGNATURE DRINKS */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>03</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    Gu Không Gian & Món Signature
                  </Text>
                  <Text style={styles.cardSub}>
                    Giúp AI Concierge gợi ý quán đúng tệp khách hàng
                  </Text>
                </View>
              </View>

              <Text style={styles.label}>
                Chọn Thẻ Phong Cách ({selectedTags.length} đã chọn):
              </Text>
              <View style={styles.tagWrap}>
                {STYLE_TAGS_META.map((t) => {
                  const selected = selectedTags.includes(t.code);
                  return (
                    <TouchableOpacity
                      key={t.code}
                      style={[
                        styles.tagChip,
                        selected && {
                          backgroundColor: t.color,
                          borderColor: t.color,
                        },
                      ]}
                      onPress={() => toggleTag(t.code)}
                    >
                      <MaterialCommunityIcons
                        name={t.iconName}
                        size={14}
                        color={selected ? COLORS.white : t.color}
                      />
                      <Text
                        style={[
                          styles.tagChipText,
                          selected && styles.tagChipTextSelected,
                        ]}
                      >
                        {t.nameVi}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Món Signature #1</Text>
                  <TextInput
                    style={styles.input}
                    value={drink1Name}
                    onChangeText={setDrink1Name}
                    placeholder="Cold Brew Kem Muối"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Món Signature #2</Text>
                  <TextInput
                    style={styles.input}
                    value={drink2Name}
                    onChangeText={setDrink2Name}
                    placeholder="Matcha Latte Uji"
                  />
                </View>
              </View>

              <Text style={styles.label}>
                Điểm nhấn không gian & câu chuyện quán (Short Summary) *
              </Text>
              <TextInput
                style={[styles.input, { height: 78, textAlignVertical: "top" }]}
                value={shortSummary}
                onChangeText={setShortSummary}
                multiline
              />

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmitNewShop}
                disabled={submitting}
                activeOpacity={0.88}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons
                      name="paper-plane"
                      size={16}
                      color={COLORS.white}
                    />
                    <Text style={styles.submitBtnText}>
                      Gửi Hồ Sơ Quán Mới Lên Hệ Thống
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      ) : (
        /* TAB LỊCH SỬ PHIẾU KIỂM DUYỆT CỦA CHỦ QUÁN */
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: 14,
            paddingBottom: 40,
            alignItems: "center",
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchMyRequests();
              }}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 12 }}>
            {/* DẢI THỐNG KÊ NHANH LỊCH SỬ PHIẾU */}
            <View style={styles.historyStatsBar}>
              <View style={styles.historyStatItem}>
                <Text style={styles.historyStatVal}>{myRequests.length}</Text>
                <Text style={styles.historyStatLbl}>Tổng số phiếu</Text>
              </View>
              <View style={styles.historyStatDivider} />
              <View style={styles.historyStatItem}>
                <Text
                  style={[styles.historyStatVal, { color: COLORS.warning }]}
                >
                  {pendingCount}
                </Text>
                <Text style={styles.historyStatLbl}>Đang chờ duyệt</Text>
              </View>
              <View style={styles.historyStatDivider} />
              <View style={styles.historyStatItem}>
                <Text
                  style={[styles.historyStatVal, { color: COLORS.success }]}
                >
                  {approvedCount}
                </Text>
                <Text style={styles.historyStatLbl}>Đã phê duyệt</Text>
              </View>
            </View>

            {loadingHistory ? (
              <ActivityIndicator
                color={COLORS.primary}
                style={{ marginTop: 32 }}
              />
            ) : myRequests.length === 0 ? (
              <View style={styles.emptyHistoryBox}>
                <Ionicons
                  name="sparkles-outline"
                  size={34}
                  color={COLORS.accent}
                />
                <Text style={styles.emptyHistoryTitle}>
                  Chưa có phiếu kiểm duyệt nào
                </Text>
                <Text style={styles.emptyHistorySub}>
                  Các yêu cầu Đề xuất quán mới, Claim quán hoặc Cập nhật thông
                  tin vận hành của bạn sẽ hiển thị tại đây.
                </Text>
              </View>
            ) : (
              myRequests.map((req) => {
                const payload = req.submittedPayload || {};
                const shopTitle =
                  req.targetShop?.name || payload.name || "Hồ sơ quán cà phê";
                const meta = getRequestTypeMeta(req.requestType);

                return (
                  <View key={req.id} style={styles.historyCard}>
                    <View style={styles.historyTopRow}>
                      <View style={styles.reqTypePill}>
                        <Ionicons
                          name={meta.icon}
                          size={13}
                          color={meta.color}
                        />
                        <Text
                          style={[styles.reqTypeTag, { color: meta.color }]}
                        >
                          {meta.labelVi}
                        </Text>
                      </View>
                      {renderStatusBadge(req.status)}
                    </View>

                    <Text style={styles.historyShopName}>{shopTitle}</Text>
                    <Text style={styles.historyDate}>
                      Gửi lúc:{" "}
                      {new Date(req.createdAt).toLocaleString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </Text>

                    {/* Tóm tắt dữ liệu gửi kèm */}
                    <View style={styles.historyChipsWrap}>
                      {payload.district && (
                        <View style={styles.infoChip}>
                          <Ionicons
                            name="location-outline"
                            size={12}
                            color={COLORS.primary}
                          />
                          <Text style={styles.infoChipText}>
                            Quận {payload.district}
                          </Text>
                        </View>
                      )}
                      {payload.openTime && payload.closeTime && (
                        <View style={styles.infoChip}>
                          <Ionicons
                            name="time-outline"
                            size={12}
                            color={COLORS.primary}
                          />
                          <Text style={styles.infoChipText}>
                            {payload.openTime} – {payload.closeTime}
                          </Text>
                        </View>
                      )}
                      {payload.wifiPassword && (
                        <View style={styles.infoChip}>
                          <Ionicons
                            name="wifi-outline"
                            size={12}
                            color={COLORS.primary}
                          />
                          <Text style={styles.infoChipText}>
                            Wi-Fi: {payload.wifiPassword}
                          </Text>
                        </View>
                      )}
                    </View>

                    {req.adminQualityNotes ? (
                      <View style={styles.feedbackBox}>
                        <Text style={styles.feedbackLabel}>
                          Ghi chú từ Admin kiểm duyệt:
                        </Text>
                        <Text style={styles.feedbackText}>
                          {req.adminQualityNotes}
                        </Text>
                      </View>
                    ) : null}

                    {req.rejectionOrRevisionReason ? (
                      <View
                        style={[
                          styles.feedbackBox,
                          {
                            backgroundColor: "#FEF2F2",
                            borderColor: "#FECACA",
                          },
                        ]}
                      >
                        <Text
                          style={[styles.feedbackLabel, { color: "#B91C1C" }]}
                        >
                          Lý do từ chối / Yêu cầu bổ sung:
                        </Text>
                        <Text style={styles.feedbackText}>
                          {req.rejectionOrRevisionReason}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.textMain,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  kicker: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  title: {
    fontWeight: "800",
    color: COLORS.white,
    marginTop: 2,
  },
  pendingCountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(253, 230, 138, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(253, 230, 138, 0.4)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pendingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#FDE68A",
  },
  pendingCountText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FDE68A",
  },
  segmentedBar: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.accent,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#E5DCD3",
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  stepBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.white,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  cardSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textMain,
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
  districtRow: {
    gap: 8,
    paddingVertical: 4,
  },
  districtChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  districtChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  districtChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  districtChipTextActive: {
    color: COLORS.white,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetChipActive: {
    backgroundColor: "#FDF3EE",
    borderColor: COLORS.accent,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
  },
  presetChipTextActive: {
    color: COLORS.accent,
    fontWeight: "800",
  },
  twoCol: {
    flexDirection: "row",
    gap: 10,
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
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 14,
    gap: 8,
    marginTop: 18,
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
  },
  historyStatsBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 18,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  historyStatItem: {
    flex: 1,
    alignItems: "center",
  },
  historyStatDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  historyStatVal: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  historyStatLbl: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
    fontWeight: "600",
  },
  emptyHistoryBox: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyHistoryTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.textMain,
    marginTop: 10,
    marginBottom: 6,
  },
  emptyHistorySub: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  historyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  historyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  reqTypePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  reqTypeTag: {
    fontSize: 11,
    fontWeight: "800",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  historyShopName: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.textMain,
    marginBottom: 3,
  },
  historyDate: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  historyChipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  infoChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.background,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  feedbackBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: "#F5EFE6",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  feedbackLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.primary,
    marginBottom: 2,
  },
  feedbackText: {
    fontSize: 13,
    color: COLORS.textMain,
    lineHeight: 18,
  },
});

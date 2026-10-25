import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS, getStyleMeta } from "../../theme/theme";
import {
  AdminCatalogShopItem,
  OwnedShopItem,
  UpdateShopInfoPayload,
} from "../../types/api.types";

const APP_LOGO = require("../../../assets/icon.png");

export const OwnerDashboardScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { rf, horizontalPadding, contentMaxWidth } = useResponsive();

  const [ownedShops, setOwnedShops] = useState<OwnedShopItem[]>([]);
  const [selectedShopIndex, setSelectedShopIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Modal Cập nhật vận hành quán (UpdateShopInfoPayload)
  const [editModalVisible, setEditModalVisible] = useState<boolean>(false);
  const [wifiPassword, setWifiPassword] = useState<string>("");
  const [openTime, setOpenTime] = useState<string>("07:30");
  const [closeTime, setCloseTime] = useState<string>("22:30");
  const [priceMin, setPriceMin] = useState<string>("40000");
  const [priceMax, setPriceMax] = useState<string>("75000");
  const [hasCarParking, setHasCarParking] = useState<boolean>(false);
  const [isPetFriendly, setIsPetFriendly] = useState<boolean>(false);
  const [parkingInfo, setParkingInfo] = useState<string>("");
  const [announcement, setAnnouncement] = useState<string>("");
  const [sigDrink1Name, setSigDrink1Name] = useState<string>("");
  const [sigDrink2Name, setSigDrink2Name] = useState<string>("");
  const [submittingUpdate, setSubmittingUpdate] = useState<boolean>(false);

  // Modal Claim quán có sẵn trong danh sách 95 quán Hà Nội
  const [claimModalVisible, setClaimModalVisible] = useState<boolean>(false);
  const [claimSearchQuery, setClaimSearchQuery] = useState<string>("");
  const [catalogShops, setCatalogShops] = useState<AdminCatalogShopItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(false);
  const [selectedClaimShop, setSelectedClaimShop] =
    useState<AdminCatalogShopItem | null>(null);
  const [claimProofNote, setClaimProofNote] = useState<string>(
    "Tôi là chủ vận hành trực tiếp tại quán. Đính kèm fanpage/Instagram chính thức và số hotline quản lý để Admin đối chiếu."
  );
  const [submittingClaim, setSubmittingClaim] = useState<boolean>(false);

  const activeShop: OwnedShopItem | undefined = ownedShops[selectedShopIndex];

  const fetchMyOwnedShops = useCallback(async () => {
    try {
      const response = await apiClient.get("/merchant/my-shops");
      const list: OwnedShopItem[] = response.data?.data || response.data || [];
      setOwnedShops(Array.isArray(list) ? list : []);
      if (selectedShopIndex >= list.length) {
        setSelectedShopIndex(0);
      }
    } catch (error) {
      console.warn("Không thể tải danh sách quán sở hữu:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedShopIndex]);

  useEffect(() => {
    fetchMyOwnedShops();
  }, [fetchMyOwnedShops]);

  const handleOpenEditModal = (shop: OwnedShopItem) => {
    setWifiPassword(shop.wifiPassword || "");
    setOpenTime(shop.openTime || "07:30");
    setCloseTime(shop.closeTime || "22:30");
    setPriceMin(String(shop.priceMin || 40000));
    setPriceMax(String(shop.priceMax || 75000));
    setHasCarParking(Boolean(shop.hasCarParking));
    setIsPetFriendly(Boolean(shop.isPetFriendly));
    setParkingInfo(shop.parkingInfo || "");
    setAnnouncement(shop.ownerAnnouncementMarkdown || "");

    const drinks = shop.menuItems || [];
    setSigDrink1Name(drinks[0]?.name || "Cold Brew Kem Muối");
    setSigDrink2Name(drinks[1]?.name || "Matcha Latte Uji");
    setEditModalVisible(true);
  };

  const handleSubmitShopUpdate = async () => {
    if (!activeShop) return;
    setSubmittingUpdate(true);
    try {
      const signatureDrinks: string[] = [];
      if (sigDrink1Name.trim()) signatureDrinks.push(sigDrink1Name.trim());
      if (sigDrink2Name.trim()) signatureDrinks.push(sigDrink2Name.trim());

      const payload: UpdateShopInfoPayload = {
        wifiPassword: wifiPassword.trim() || undefined,
        openTime: openTime.trim() || "07:30",
        closeTime: closeTime.trim() || "22:30",
        priceMin: Number(priceMin) || 40000,
        priceMax: Number(priceMax) || 75000,
        hasCarParking,
        isPetFriendly,
        parkingInfo: parkingInfo.trim() || undefined,
        ownerAnnouncementMarkdown: announcement.trim() || undefined,
        signatureDrinks:
          signatureDrinks.length > 0 ? signatureDrinks : undefined,
      };

      const res = await apiClient.patch(
        `/merchant/shops/${activeShop.id}/update-request`,
        payload
      );

      setEditModalVisible(false);
      Alert.alert(
        "Đã gửi phiếu cập nhật!",
        res.data?.message ||
        "Thông tin vận hành mới (Wi-Fi, Giờ mở cửa, Menu, Thông báo) đã được chuyển vào hàng đợi Kiểm duyệt của Admin."
      );
      fetchMyOwnedShops();
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message ||
        "Không thể gửi yêu cầu cập nhật. Vui lòng kiểm tra lại kết nối.";
      Alert.alert(
        "Lỗi gửi phiếu",
        Array.isArray(errMsg) ? errMsg.join("\n") : errMsg
      );
    } finally {
      setSubmittingUpdate(false);
    }
  };

  const searchCatalogForClaim = useCallback(async (keyword: string) => {
    setLoadingCatalog(true);
    try {
      const res = await apiClient.get("/admin/shops", {
        params: {
          q: keyword.trim() || undefined,
        },
      });
      const items: AdminCatalogShopItem[] = res.data?.data || res.data || [];
      setCatalogShops(Array.isArray(items) ? items : []);
    } catch (error) {
      console.warn("Lỗi tìm quán để claim:", error);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const handleOpenClaimModal = () => {
    setClaimModalVisible(true);
    searchCatalogForClaim("");
  };

  const handleSubmitClaimShop = async () => {
    if (!selectedClaimShop) {
      Alert.alert("Chọn quán", "Vui lòng chọn 1 quán trong danh sách để Claim.");
      return;
    }
    if (!claimProofNote.trim()) {
      Alert.alert(
        "Thiếu thông tin xác minh",
        "Vui lòng nhập ghi chú xác minh chủ quán (Fanpage, Instagram, SĐT quản lý)."
      );
      return;
    }

    setSubmittingClaim(true);
    try {
      const res = await apiClient.post(
        `/merchant/shops/${selectedClaimShop.id}/claim`,
        {
          proofNote: claimProofNote.trim(),
        }
      );
      setClaimModalVisible(false);
      setSelectedClaimShop(null);
      Alert.alert(
        "Đã gửi yêu cầu Claim quán!",
        res.data?.message ||
        `Yêu cầu nhận quyền quản trị quán "${selectedClaimShop.name}" đã được gửi tới Admin. Bạn có thể theo dõi tiến độ tại tab "Đề Xuất Quán".`
      );
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message ||
        "Không thể gửi yêu cầu Claim quán lúc này.";
      Alert.alert(
        "Thông báo",
        Array.isArray(errMsg) ? errMsg.join("\n") : errMsg
      );
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>
          Đang tải không gian quản trị Chủ Quán...
        </Text>
      </View>
    );
  }

  const primaryStyleCode =
    activeShop?.tags?.[0]?.tag?.code || "SPECIALTY";
  const styleMeta = getStyleMeta(primaryStyleCode);

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* TOP BAR ĐỒNG BỘ PHONG CÁCH GU HÀ NỘI */}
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
          <View style={styles.brandBadgeRow}>
            <Image source={APP_LOGO} style={styles.brandLogoImg} />
            <View>
              <View style={styles.rolePill}>
                <MaterialCommunityIcons
                  name="storefront-outline"
                  size={12}
                  color="#FDE68A"
                />
                <Text style={styles.roleKicker}>MERCHANT STUDIO</Text>
              </View>
              <Text style={[styles.headerTitle, { fontSize: rf(18) }]}>
                {user?.fullName || "Chủ Quán Gu Hà Nội"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.claimTopBtn}
            onPress={handleOpenClaimModal}
            activeOpacity={0.85}
          >
            <Ionicons name="key-outline" size={14} color={COLORS.white} />
            <Text style={styles.claimTopBtnText}>Claim Quán</Text>
          </TouchableOpacity>
        </View>

        {/* Thanh chuyển đổi cơ sở sở hữu */}
        {ownedShops.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.shopSelectorRow}
          >
            {ownedShops.map((shop, idx) => {
              const isSelected = idx === selectedShopIndex;
              const thumbUri = getShopCoverImage(
                shop.slug,
                shop.coverImageUrl,
                shop.tags?.[0]?.tag?.code || "SPECIALTY"
              );
              return (
                <TouchableOpacity
                  key={shop.id}
                  style={[
                    styles.shopTabChip,
                    isSelected && styles.shopTabChipActive,
                  ]}
                  onPress={() => setSelectedShopIndex(idx)}
                  activeOpacity={0.85}
                >
                  <Image
                    source={{ uri: thumbUri }}
                    style={styles.shopTabThumb}
                  />
                  <Text
                    style={[
                      styles.shopTabChipText,
                      isSelected && styles.shopTabChipTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {shop.name}
                  </Text>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color={COLORS.white}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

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
              fetchMyOwnedShops();
            }}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
          {!activeShop ? (
            /* EMPTY STATE SANG TRỌNG KHI CHƯA CÓ QUÁN */
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons
                  name="store-search-outline"
                  size={34}
                  color={COLORS.accent}
                />
              </View>
              <Text style={styles.emptyTitle}>
                Liên kết quán cà phê của bạn
              </Text>
              <Text style={styles.emptyDesc}>
                Hệ thống hiện có sẵn{" "}
                <Text style={{ fontWeight: "800", color: COLORS.textMain }}>
                  95+ quán cà phê tuyển chọn
                </Text>{" "}
                từ @bemycoffee.hn & @70percentcaffeine. Bạn có thể nhận quyền
                quản lý (Claim) quán có sẵn hoặc gửi hồ sơ quán mới lên bản đồ.
              </Text>

              <View style={styles.emptyStepsBox}>
                <View style={styles.emptyStepItem}>
                  <View style={styles.emptyStepNum}>
                    <Text style={styles.emptyStepNumText}>1</Text>
                  </View>
                  <Text style={styles.emptyStepText}>
                    Tìm tên quán của bạn trong danh mục 95 quán Hà Nội
                  </Text>
                </View>
                <View style={styles.emptyStepItem}>
                  <View style={styles.emptyStepNum}>
                    <Text style={styles.emptyStepNumText}>2</Text>
                  </View>
                  <Text style={styles.emptyStepText}>
                    Đính kèm link Instagram/Fanpage chính thức để xác thực
                  </Text>
                </View>
                <View style={styles.emptyStepItem}>
                  <View style={styles.emptyStepNum}>
                    <Text style={styles.emptyStepNumText}>3</Text>
                  </View>
                  <Text style={styles.emptyStepText}>
                    Cập nhật Wi-Fi, giờ mở cửa, ưu đãi & trả lời khách hàng
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.primaryActionBtn}
                onPress={handleOpenClaimModal}
                activeOpacity={0.88}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={COLORS.white}
                />
                <Text style={styles.primaryActionBtnText}>
                  Tìm & Claim Quán Trong 95+ Quán
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* HERO SHOWCASE CARD CỦA QUÁN */}
              <View style={styles.heroCard}>
                <View style={styles.heroImageContainer}>
                  <Image
                    source={{
                      uri: getShopCoverImage(
                        activeShop.slug,
                        activeShop.coverImageUrl,
                        primaryStyleCode
                      ),
                    }}
                    style={styles.heroBannerImg}
                    resizeMode="cover"
                  />
                  <View style={styles.heroOverlayTop}>
                    <View style={styles.verifiedBadge}>
                      <Ionicons
                        name="shield-checkmark"
                        size={12}
                        color="#6EE7B7"
                      />
                      <Text style={styles.verifiedBadgeText}>
                        CHỦ QUÁN XÁC THỰC
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        activeShop.status === "PUBLISHED"
                          ? styles.statusPillLive
                          : styles.statusPillPaused,
                      ]}
                    >
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor:
                              activeShop.status === "PUBLISHED"
                                ? "#10B981"
                                : "#F59E0B",
                          },
                        ]}
                      />
                      <Text style={styles.statusPillText}>
                        {activeShop.status === "PUBLISHED"
                          ? "ĐANG HIỂN THỊ"
                          : "TẠM ĐÓNG"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.heroOverlayBottom}>
                    <View
                      style={[
                        styles.styleTagPill,
                        { backgroundColor: styleMeta.color },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={styleMeta.iconName}
                        size={12}
                        color={COLORS.white}
                      />
                      <Text style={styles.styleTagPillText}>
                        {styleMeta.nameVi}
                      </Text>
                    </View>
                    <Text style={styles.heroShopTitle} numberOfLines={1}>
                      {activeShop.name}
                    </Text>
                    <View style={styles.heroLocationRow}>
                      <Ionicons
                        name="location"
                        size={13}
                        color="#FDE68A"
                      />
                      <Text style={styles.heroLocationText} numberOfLines={1}>
                        {activeShop.addressLine} · Quận {activeShop.district}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* DẢI CHỈ SỐ 3 TRỤ CỘT & LƯỢT TƯƠNG TÁC */}
                <View style={styles.metricsStrip}>
                  <View style={styles.metricCell}>
                    <Text style={styles.metricCellLabel}>TỔNG ĐIỂM</Text>
                    <View style={styles.metricMainRow}>
                      <Ionicons name="star" size={14} color="#D97706" />
                      <Text style={styles.metricCellValue}>
                        {Number(
                          activeShop.overallExperienceScore || 8.9
                        ).toFixed(1)}
                      </Text>
                    </View>
                    <Text style={styles.metricCellSub}>Chuẩn Gu HN</Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricCell}>
                    <Text style={styles.metricCellLabel}>3 TRỤ CỘT</Text>
                    <Text style={styles.metricPillarValue}>
                      {Number(activeShop.editorialDrinkScore || 9.0).toFixed(1)}{" "}
                      ·{" "}
                      {Number(activeShop.editorialServiceScore || 8.8).toFixed(
                        1
                      )}{" "}
                      ·{" "}
                      {Number(activeShop.editorialSpaceScore || 9.1).toFixed(1)}
                    </Text>
                    <Text style={styles.metricCellSub}>
                      Vị · Dịch vụ · Không gian
                    </Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricCell}>
                    <Text style={styles.metricCellLabel}>TƯƠNG TÁC</Text>
                    <Text style={styles.metricCellValue}>
                      {activeShop._count?.interactions ?? 148}
                    </Text>
                    <Text style={styles.metricCellSub}>
                      {activeShop._count?.reviews ??
                        activeShop.totalReviewsCount ??
                        12}{" "}
                      bài đánh giá
                    </Text>
                  </View>
                </View>

                {/* NÚT HÀNH ĐỘNG CHÍNH */}
                <View style={styles.heroBtnRow}>
                  <TouchableOpacity
                    style={styles.updateMainBtn}
                    onPress={() => handleOpenEditModal(activeShop)}
                    activeOpacity={0.88}
                  >
                    <Ionicons
                      name="options-outline"
                      size={17}
                      color={COLORS.white}
                    />
                    <Text style={styles.updateMainBtnText}>
                      Cập Nhật Vận Hành
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.previewOutlineBtn}
                    onPress={() =>
                      navigation.navigate("ShopDetail", {
                        slug: activeShop.slug,
                      })
                    }
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="eye-outline"
                      size={17}
                      color={COLORS.primary}
                    />
                    <Text style={styles.previewOutlineBtnText}>
                      Xem Trang Quán
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* THÔNG BÁO GHIM TỪ CHỦ QUÁN */}
              <TouchableOpacity
                style={styles.announcementCard}
                onPress={() => handleOpenEditModal(activeShop)}
                activeOpacity={0.9}
              >
                <View style={styles.announcementTop}>
                  <View style={styles.announcementBadge}>
                    <Ionicons
                      name="megaphone-outline"
                      size={14}
                      color={COLORS.accent}
                    />
                    <Text style={styles.announcementBadgeText}>
                      THÔNG BÁO GHIM TRÊN TRANG QUÁN
                    </Text>
                  </View>
                  <Text style={styles.announcementEditLink}>Chỉnh sửa</Text>
                </View>
                <Text style={styles.announcementContent}>
                  {activeShop.ownerAnnouncementMarkdown ||
                    "Chưa có thông báo ghim. Chạm vào đây để đăng lịch nhạc Acoustic, mẻ hạt Specialty mới rang hoặc ưu đãi giờ vàng cho khách!"}
                </Text>
              </TouchableOpacity>

              {/* BENTO GRID 2x2: THÔNG TIN VẬN HÀNH TRỰC TIẾP */}
              <View style={styles.sectionBlock}>
                <View style={styles.sectionTitleRow}>
                  <View>
                    <Text style={styles.sectionKicker}>LIVE OPERATIONS</Text>
                    <Text style={styles.sectionTitle}>
                      Tiện Ích & Vận Hành Tại Quán
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.miniEditPill}
                    onPress={() => handleOpenEditModal(activeShop)}
                  >
                    <Ionicons
                      name="create-outline"
                      size={14}
                      color={COLORS.primary}
                    />
                    <Text style={styles.miniEditPillText}>Sửa nhanh</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.bentoGrid}>
                  <View style={styles.bentoCard}>
                    <View
                      style={[
                        styles.bentoIconBox,
                        { backgroundColor: "#FDF3EE" },
                      ]}
                    >
                      <Ionicons
                        name="wifi-outline"
                        size={18}
                        color={COLORS.accent}
                      />
                    </View>
                    <Text style={styles.bentoLabel}>Mật khẩu Wi-Fi</Text>
                    <Text style={styles.bentoValue} numberOfLines={1}>
                      {activeShop.wifiPassword || "Hỏi tại quầy"}
                    </Text>
                    <Text style={styles.bentoSub}>
                      Hiển thị cho khách tại quán
                    </Text>
                  </View>

                  <View style={styles.bentoCard}>
                    <View
                      style={[
                        styles.bentoIconBox,
                        { backgroundColor: "#F5EFE6" },
                      ]}
                    >
                      <Ionicons
                        name="time-outline"
                        size={18}
                        color={COLORS.primary}
                      />
                    </View>
                    <Text style={styles.bentoLabel}>Khung giờ & Giá</Text>
                    <Text style={styles.bentoValue} numberOfLines={1}>
                      {activeShop.openTime || "07:30"} –{" "}
                      {activeShop.closeTime || "22:30"}
                    </Text>
                    <Text style={styles.bentoSub}>
                      {((activeShop.priceMin || 40000) / 1000).toFixed(0)}k –{" "}
                      {((activeShop.priceMax || 75000) / 1000).toFixed(0)}k VNĐ
                    </Text>
                  </View>

                  <View style={styles.bentoCard}>
                    <View
                      style={[
                        styles.bentoIconBox,
                        {
                          backgroundColor: activeShop.hasCarParking
                            ? "#E7F6EC"
                            : "#F5EFE6",
                        },
                      ]}
                    >
                      <Ionicons
                        name="car-outline"
                        size={18}
                        color={
                          activeShop.hasCarParking
                            ? COLORS.success
                            : COLORS.textMuted
                        }
                      />
                    </View>
                    <Text style={styles.bentoLabel}>Đỗ xe Ô tô</Text>
                    <Text
                      style={[
                        styles.bentoValue,
                        {
                          color: activeShop.hasCarParking
                            ? COLORS.success
                            : COLORS.textMain,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {activeShop.hasCarParking
                        ? "Có bãi đỗ Ô tô"
                        : "Chỉ đỗ xe máy"}
                    </Text>
                    <Text style={styles.bentoSub} numberOfLines={1}>
                      {activeShop.parkingInfo ||
                        "Cập nhật chỉ dẫn gửi xe"}
                    </Text>
                  </View>

                  <View style={styles.bentoCard}>
                    <View
                      style={[
                        styles.bentoIconBox,
                        {
                          backgroundColor: activeShop.isPetFriendly
                            ? "#FEF3C7"
                            : "#F5EFE6",
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="paw-outline"
                        size={18}
                        color={
                          activeShop.isPetFriendly
                            ? COLORS.warning
                            : COLORS.textMuted
                        }
                      />
                    </View>
                    <Text style={styles.bentoLabel}>Thú cưng (Pet)</Text>
                    <Text style={styles.bentoValue} numberOfLines={1}>
                      {activeShop.isPetFriendly
                        ? "Pet-Friendly"
                        : "Hạn chế trong nhà"}
                    </Text>
                    <Text style={styles.bentoSub}>
                      Bộ lọc tìm kiếm bản đồ
                    </Text>
                  </View>
                </View>
              </View>

              {/* DANH SÁCH MÓN SIGNATURE ĐINH CỦA QUÁN */}
              <View style={styles.sectionBlock}>
                <View style={styles.sectionTitleRow}>
                  <View>
                    <Text style={styles.sectionKicker}>SIGNATURE MENU</Text>
                    <Text style={styles.sectionTitle}>
                      Đồ Uống & Bánh Best-Seller
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.miniEditPill}
                    onPress={() => handleOpenEditModal(activeShop)}
                  >
                    <Ionicons
                      name="add-circle-outline"
                      size={14}
                      color={COLORS.primary}
                    />
                    <Text style={styles.miniEditPillText}>Cập nhật món</Text>
                  </TouchableOpacity>
                </View>

                {activeShop.menuItems && activeShop.menuItems.length > 0 ? (
                  <View style={styles.menuList}>
                    {activeShop.menuItems.map((drink, idx) => (
                      <View key={drink.id || idx} style={styles.menuItemCard}>
                        <View style={styles.menuRankCircle}>
                          <Text style={styles.menuRankText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.menuDrinkName}>{drink.name}</Text>
                          <Text style={styles.menuDrinkCat}>
                            Must-Try Signature · Đề xuất trên trang quán
                          </Text>
                        </View>
                        <View style={styles.menuPriceBadge}>
                          <Text style={styles.menuPriceText}>
                            {drink.price
                              ? `${Number(drink.price).toLocaleString("vi-VN")}đ`
                              : "Best-seller"}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.emptySubText}>
                    Chưa có món Signature. Chạm "Cập nhật món" để giới thiệu đồ
                    uống đặc trưng nhất của quán.
                  </Text>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* ===================================================================== */}
      {/* MODAL 1: CẬP NHẬT THÔNG TIN VẬN HÀNH QUÁN                             */}
      {/* ===================================================================== */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalKicker}>CẬP NHẬT VẬN HÀNH</Text>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {activeShop?.name}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setEditModalVisible(false)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.noticeStrip}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={COLORS.accent}
                />
                <Text style={styles.noticeStripText}>
                  Phiếu cập nhật sẽ được chuyển tới Admin kiểm duyệt trước khi
                  đồng bộ trực tiếp lên bản đồ.
                </Text>
              </View>

              <Text style={styles.inputLabel}>Mật khẩu Wi-Fi tại quán</Text>
              <TextInput
                style={styles.textInput}
                value={wifiPassword}
                onChangeText={setWifiPassword}
                placeholder="VD: refined2026 hoặc hoitaiquay"
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.twoColRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Giờ mở cửa</Text>
                  <TextInput
                    style={styles.textInput}
                    value={openTime}
                    onChangeText={setOpenTime}
                    placeholder="07:30"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Giờ đóng cửa</Text>
                  <TextInput
                    style={styles.textInput}
                    value={closeTime}
                    onChangeText={setCloseTime}
                    placeholder="22:30"
                  />
                </View>
              </View>

              <View style={styles.twoColRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Giá thấp nhất (VNĐ)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={priceMin}
                    onChangeText={setPriceMin}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Giá cao nhất (VNĐ)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={priceMax}
                    onChangeText={setPriceMax}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Có chỗ đỗ xe Ô tô</Text>
                  <Text style={styles.switchSub}>
                    Hiển thị bộ lọc Car Parking trên bản đồ
                  </Text>
                </View>
                <Switch
                  value={hasCarParking}
                  onValueChange={setHasCarParking}
                  trackColor={{ false: "#D8CEBE", true: COLORS.accent }}
                />
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>
                    Thân thiện thú cưng (Pet-Friendly)
                  </Text>
                  <Text style={styles.switchSub}>
                    Cho phép khách mang cún/mèo vào quán
                  </Text>
                </View>
                <Switch
                  value={isPetFriendly}
                  onValueChange={setIsPetFriendly}
                  trackColor={{ false: "#D8CEBE", true: COLORS.accent }}
                />
              </View>

              <Text style={styles.inputLabel}>
                Hướng dẫn gửi xe chi tiết (Parking Info)
              </Text>
              <TextInput
                style={styles.textInput}
                value={parkingInfo}
                onChangeText={setParkingInfo}
                placeholder="VD: Đỗ xe máy trước cửa, ô tô gửi bãi đối diện 30m"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.inputLabel}>
                Thông báo từ Chủ quán (Ghim đầu trang quán)
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  { height: 76, textAlignVertical: "top" },
                ]}
                value={announcement}
                onChangeText={setAnnouncement}
                multiline
                placeholder="VD: Tuần này quán mới về hạt Ethiopia Gesha. Giảm 15% khung giờ 8h-10h sáng!"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.inputLabel}>
                Món Signature #1 (Tên đồ uống)
              </Text>
              <TextInput
                style={styles.textInput}
                value={sigDrink1Name}
                onChangeText={setSigDrink1Name}
                placeholder="Tên món 1 (VD: Cold Brew Mơ Má Đào)"
              />

              <Text style={styles.inputLabel}>
                Món Signature #2 (Tên đồ uống)
              </Text>
              <TextInput
                style={styles.textInput}
                value={sigDrink2Name}
                onChangeText={setSigDrink2Name}
                placeholder="Tên món 2 (VD: Matcha Kem Muối Biển)"
              />

              <TouchableOpacity
                style={styles.submitModalBtn}
                onPress={handleSubmitShopUpdate}
                disabled={submittingUpdate}
              >
                {submittingUpdate ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons
                      name="paper-plane-outline"
                      size={16}
                      color={COLORS.white}
                    />
                    <Text style={styles.submitModalBtnText}>
                      Gửi Phiếu Cập Nhật Cho Admin
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL 2: CLAIM QUÁN CÓ SẴN TRONG DANH MỤC 95 QUÁN HÀ NỘI              */}
      {/* ===================================================================== */}
      <Modal
        visible={claimModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setClaimModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalKicker}>XÁC THỰC CHỦ SỞ HỮU</Text>
                <Text style={styles.modalTitle}>
                  Claim Quán Trong 95+ Quán Hà Nội
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setClaimModalVisible(false)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBarWrap}>
              <Ionicons name="search" size={16} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchBarInput}
                value={claimSearchQuery}
                onChangeText={(txt) => {
                  setClaimSearchQuery(txt);
                  searchCatalogForClaim(txt);
                }}
                placeholder="Tìm theo tên quán hoặc quận (Refined, Ba Đình...)"
                placeholderTextColor={COLORS.textMuted}
              />
              {claimSearchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setClaimSearchQuery("");
                    searchCatalogForClaim("");
                  }}
                >
                  <Ionicons
                    name="close-circle"
                    size={16}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.inputLabel}>
              Chọn cơ sở bạn đang vận hành ({catalogShops.length} quán):
            </Text>

            {loadingCatalog ? (
              <ActivityIndicator
                color={COLORS.primary}
                style={{ marginVertical: 24 }}
              />
            ) : (
              <ScrollView style={{ maxHeight: 230, marginBottom: 10 }}>
                {catalogShops.map((item) => {
                  const isPicked = selectedClaimShop?.id === item.id;
                  const thumb = getShopCoverImage(
                    item.slug,
                    item.coverImageUrl,
                    item.tags?.[0]?.tag?.code || "SPECIALTY"
                  );
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.claimShopRow,
                        isPicked && styles.claimShopRowSelected,
                      ]}
                      onPress={() => setSelectedClaimShop(item)}
                      activeOpacity={0.85}
                    >
                      <Image
                        source={{ uri: thumb }}
                        style={styles.claimShopThumb}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.claimShopTitleRow}>
                          <Text
                            style={styles.claimShopName}
                            numberOfLines={1}
                          >
                            {item.name}
                          </Text>
                          <View style={styles.claimScorePill}>
                            <Ionicons name="star" size={10} color="#D97706" />
                            <Text style={styles.claimScoreText}>
                              {Number(
                                item.overallExperienceScore || 8.8
                              ).toFixed(1)}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.claimShopMeta} numberOfLines={1}>
                          Quận {item.district} · {item.addressLine}
                        </Text>
                      </View>
                      <Ionicons
                        name={
                          isPicked
                            ? "checkmark-circle"
                            : "radio-button-off-outline"
                        }
                        size={20}
                        color={isPicked ? COLORS.accent : COLORS.border}
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <Text style={styles.inputLabel}>
              Minh chứng chủ sở hữu (Link Instagram/Fanpage/Hotline):
            </Text>
            <TextInput
              style={[
                styles.textInput,
                { height: 66, textAlignVertical: "top" },
              ]}
              value={claimProofNote}
              onChangeText={setClaimProofNote}
              multiline
            />

            <TouchableOpacity
              style={styles.submitModalBtn}
              onPress={handleSubmitClaimShop}
              disabled={submittingClaim}
            >
              {submittingClaim ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={17}
                    color={COLORS.white}
                  />
                  <Text style={styles.submitModalBtnText}>
                    Gửi Yêu Cầu Claim Tới Admin
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: "600",
  },
  header: {
    backgroundColor: COLORS.textMain,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  brandLogoImg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  roleKicker: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontWeight: "800",
    color: COLORS.white,
    marginTop: 1,
  },
  claimTopBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.accent,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    gap: 5,
  },
  claimTopBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },
  shopSelectorRow: {
    paddingTop: 14,
    gap: 8,
  },
  shopTabChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 7,
  },
  shopTabChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  shopTabThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.subtle,
  },
  shopTabChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#E5DCD3",
    maxWidth: 150,
  },
  shopTabChipTextActive: {
    color: COLORS.white,
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FDF3EE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textMain,
    textAlign: "center",
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 16,
  },
  emptyStepsBox: {
    width: "100%",
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyStepItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  emptyStepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStepNumText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.white,
  },
  emptyStepText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMain,
  },
  primaryActionBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  primaryActionBtnText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 14,
  },
  heroCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroImageContainer: {
    width: "100%",
    height: 195,
    position: "relative",
    backgroundColor: COLORS.textMain,
  },
  heroBannerImg: {
    width: "100%",
    height: "100%",
  },
  heroOverlayTop: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(35, 24, 16, 0.82)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  verifiedBadgeText: {
    color: "#6EE7B7",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusPillLive: {
    backgroundColor: "rgba(255, 255, 255, 0.92)",
  },
  statusPillPaused: {
    backgroundColor: "rgba(254, 243, 199, 0.95)",
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  heroOverlayBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingTop: 22,
    paddingBottom: 12,
    backgroundColor: "rgba(35, 24, 16, 0.68)",
  },
  styleTagPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 4,
  },
  styleTagPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.white,
  },
  heroShopTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.white,
  },
  heroLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  heroLocationText: {
    fontSize: 12,
    color: "#F2ECE1",
    fontWeight: "600",
    flex: 1,
  },
  metricsStrip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: "#FCF9F5",
  },
  metricCell: {
    flex: 1,
    alignItems: "center",
  },
  metricDivider: {
    width: 1,
    height: 34,
    backgroundColor: COLORS.border,
  },
  metricCellLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: COLORS.textMuted,
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  metricMainRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metricCellValue: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  metricPillarValue: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.primary,
    marginVertical: 1,
  },
  metricCellSub: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  heroBtnRow: {
    flexDirection: "row",
    padding: 14,
    gap: 10,
  },
  updateMainBtn: {
    flex: 1.4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 7,
  },
  updateMainBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },
  previewOutlineBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 6,
  },
  previewOutlineBtnText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  announcementCard: {
    backgroundColor: "#FDF6EE",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#F2D4BE",
  },
  announcementTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  announcementBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  announcementBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
    letterSpacing: 0.5,
  },
  announcementEditLink: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.primary,
  },
  announcementContent: {
    fontSize: 13,
    color: COLORS.textMain,
    lineHeight: 19,
  },
  sectionBlock: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionKicker: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
    letterSpacing: 0.7,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.textMain,
    marginTop: 1,
  },
  miniEditPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  miniEditPillText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.primary,
  },
  bentoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  bentoCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bentoIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  bentoLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMuted,
  },
  bentoValue: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textMain,
    marginTop: 2,
  },
  bentoSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  menuList: {
    gap: 8,
  },
  menuItemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  menuRankCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  menuRankText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.white,
  },
  menuDrinkName: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  menuDrinkCat: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  menuPriceBadge: {
    backgroundColor: "#FDF3EE",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  menuPriceText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.accent,
  },
  emptySubText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontStyle: "italic",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(35, 24, 16, 0.58)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 32 : 20,
    maxHeight: "90%",
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: "center",
    marginBottom: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalKicker: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
    letterSpacing: 0.8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  noticeStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FDF6EE",
    padding: 11,
    borderRadius: 12,
    gap: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#F2D4BE",
  },
  noticeStripText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textMain,
    lineHeight: 17,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
    marginBottom: 6,
    marginTop: 8,
  },
  textInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textMain,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 10,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  switchSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  submitModalBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 16,
    marginBottom: 10,
  },
  submitModalBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
  },
  searchBarWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  searchBarInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.textMain,
  },
  claimShopRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 7,
    backgroundColor: COLORS.background,
    gap: 10,
  },
  claimShopRowSelected: {
    borderColor: COLORS.accent,
    backgroundColor: "#FDF6EE",
  },
  claimShopThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.subtle,
  },
  claimShopTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  claimShopName: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textMain,
    flex: 1,
  },
  claimScorePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: COLORS.card,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  claimScoreText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  claimShopMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

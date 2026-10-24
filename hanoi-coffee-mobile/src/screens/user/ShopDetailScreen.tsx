import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import Markdown from "react-native-markdown-display";
import * as Clipboard from "expo-clipboard";
import * as Location from "expo-location";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { apiClient } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import {
  getShopCoverImage,
  getShopGalleryImages,
} from "../../theme/shopImages";
import { ShopDetailData } from "../../types/api.types";

export const ShopDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { slug } = route.params || {};

  const { bookmarkedShopIds, toggleBookmark } = useAuth();
  const { rf, rs, contentMaxWidth, horizontalPadding } = useResponsive();

  const [shop, setShop] = useState<ShopDetailData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [reviewModalVisible, setReviewModalVisible] = useState<boolean>(false);
  const [drinkRating, setDrinkRating] = useState<string>("9.5");
  const [serviceRating, setServiceRating] = useState<string>("9.5");
  const [spaceRating, setSpaceRating] = useState<string>("9.0");
  const [reviewText, setReviewText] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  const fetchDetail = useCallback(async () => {
    try {
      const res = await apiClient.get<ShopDetailData>(`/shops/${slug}`);
      setShop(res.data);

      if (res.data?.id) {
        apiClient
          .post(`/shops/${res.data.id}/interactions`, {
            interactionType: "READ_MARKDOWN",
            dwellTimeSec: 30,
          })
          .catch(() => {});
      }
    } catch {
      Alert.alert("Lỗi", "Không tìm thấy thông tin chi tiết quán.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleCopyWifi = async () => {
    if (!shop) return;
    const pass = shop.wifiPassword || "Free Wifi";
    await Clipboard.setStringAsync(pass);
    Alert.alert(
      "Đã sao chép Pass Wifi",
      `Mật khẩu "${pass}" đã được lưu vào bộ nhớ tạm.`,
    );
  };

  const handleOpenDirections = () => {
    if (!shop) return;
    apiClient
      .post(`/shops/${shop.id}/interactions`, {
        interactionType: "GET_DIRECTIONS",
      })
      .catch(() => {});

    const dest = `${shop.latitude},${shop.longitude}`;
    const googleAppUrl =
      Platform.OS === "ios"
        ? `comgooglemaps://?daddr=${dest}&directionsmode=driving`
        : `google.navigation:q=${dest}`;
    const googleWebUrl = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
    const encodedName = encodeURIComponent(
      `${shop.name}, ${shop.addressLine}, ${shop.district}, Hà Nội`,
    );
    const appleMapsUrl = `http://maps.apple.com/?daddr=${dest}&q=${encodedName}&dirflg=d`;

    const launchGoogleMaps = async () => {
      try {
        const canOpen = await Linking.canOpenURL(googleAppUrl);
        await Linking.openURL(canOpen ? googleAppUrl : googleWebUrl);
      } catch {
        await Linking.openURL(googleWebUrl).catch(() => {});
      }
    };

    if (Platform.OS === "ios") {
      Alert.alert(
        `Chỉ đường tới ${shop.name}`,
        `${shop.addressLine}, Quận ${shop.district}`,
        [
          { text: "Mở bằng Google Maps", onPress: launchGoogleMaps },
          {
            text: "Mở bằng Apple Maps",
            onPress: () =>
              Linking.openURL(appleMapsUrl).catch(launchGoogleMaps),
          },
          { text: "Huỷ", style: "cancel" },
        ],
      );
    } else {
      launchGoogleMaps();
    }
  };

  const handleSubmitGpsReview = async () => {
    if (!shop) return;
    if (!reviewText.trim()) {
      Alert.alert(
        "Thiếu nội dung",
        "Vui lòng chia sẻ cảm nhận về đồ uống và dịch vụ tại quán.",
      );
      return;
    }

    setSubmittingReview(true);
    try {
      let userLat: number | undefined;
      let userLng: number | undefined;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const pos = await Location.getCurrentPositionAsync({});
        userLat = pos.coords.latitude;
        userLng = pos.coords.longitude;
      }

      const res = await apiClient.post(`/shops/${shop.id}/reviews`, {
        drinkRating: Number(drinkRating) || 9.0,
        serviceRating: Number(serviceRating) || 9.0,
        spaceRating: Number(spaceRating) || 9.0,
        reviewMarkdown: reviewText.trim(),
        visitPurpose: "WORK_STUDY",
        userLat,
        userLng,
      });

      const verified = res.data?.updatedShopMetrics?.isVerifiedVisit;
      setReviewModalVisible(false);
      setReviewText("");
      await fetchDetail();

      Alert.alert(
        "Cảm ơn đánh giá của bạn!",
        verified
          ? "Đánh giá của bạn đã được gắn huy hiệu Xác thực tại quán (GPS <= 150m)!"
          : "Đánh giá đã được đăng lên trang chi tiết quán.",
      );
    } catch (err: any) {
      Alert.alert(
        "Lỗi gửi đánh giá",
        err?.response?.data?.message || "Vui lòng thử lại.",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading || !shop) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingCenter}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const isBookmarked = bookmarkedShopIds.includes(shop.id);
  const primaryColor = shop.tags?.[0]?.tag?.markerColor || COLORS.primary;
  const primaryStyleCode = shop.tags?.[0]?.tag?.code || "SPECIALTY";
  const coverUri = getShopCoverImage(
    shop.slug,
    shop.coverImageUrl,
    primaryStyleCode,
  );
  const galleryList = getShopGalleryImages(
    shop.slug,
    shop.galleryImages,
    shop.coverImageUrl,
    primaryStyleCode,
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={rf(15)} color={COLORS.textMain} />
          <Text style={styles.backBtnText}>Quay lại</Text>
        </TouchableOpacity>

        <View style={styles.topRightActions}>
          <TouchableOpacity
            style={styles.chatShopBtn}
            onPress={() =>
              navigation.navigate("UserTabs", {
                screen: "UserChat",
                params: {
                  initialSubTab: "DIRECT",
                  targetShopId: shop.id,
                  targetShopSlug: shop.slug,
                  targetShopName: shop.name,
                },
              })
            }
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={rf(15)}
              color={COLORS.textMain}
            />
            <Text style={styles.chatShopBtnText}>Nhắn quán</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rateBtn}
            onPress={() => setReviewModalVisible(true)}
          >
            <Ionicons
              name="create-outline"
              size={rf(15)}
              color={COLORS.white}
            />
            <Text style={styles.rateBtnText}>Chấm điểm GPS</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => toggleBookmark(shop.id)}
          >
            <Ionicons
              name={isBookmarked ? "heart" : "heart-outline"}
              size={rf(19)}
              color={isBookmarked ? COLORS.danger : COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: 36,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
          <ImageBackground
            source={{ uri: coverUri }}
            style={[styles.heroCard, { backgroundColor: primaryColor }]}
            imageStyle={styles.heroBgImage}
            resizeMode="cover"
          >
            <View style={[styles.heroOverlay, { padding: rs(18) }]}>
              <View style={styles.heroTopRow}>
                <Text style={styles.heroTagBadge}>
                  {shop.tags?.[0]?.tag?.nameVi || "Specialty"} • Quận{" "}
                  {shop.district}
                </Text>
                <View style={styles.heroScoreBadge}>
                  <Ionicons name="star" size={12} color="#1C1917" />
                  <Text style={styles.heroScoreText}>
                    {shop.overallExperienceScore} / 10
                  </Text>
                </View>
              </View>

              <View style={{ marginTop: 48, gap: 4 }}>
                <Text style={[styles.heroTitle, { fontSize: rf(22) }]}>
                  {shop.name}
                </Text>
                <View style={styles.heroAddrRow}>
                  <Ionicons
                    name="location-outline"
                    size={rf(15)}
                    color="#F3F4F6"
                  />
                  <Text style={[styles.heroAddr, { fontSize: rf(13) }]}>
                    {shop.addressLine}, Quận {shop.district}, Hà Nội
                  </Text>
                </View>

                <View style={styles.heroMetaRow}>
                  <View style={styles.heroMetaPill}>
                    <Ionicons
                      name="time-outline"
                      size={13}
                      color={COLORS.white}
                    />
                    <Text style={styles.heroMetaText}>{shop.openingHours}</Text>
                  </View>
                  <View style={styles.heroMetaPill}>
                    <Ionicons
                      name="cash-outline"
                      size={13}
                      color={COLORS.white}
                    />
                    <Text style={styles.heroMetaText}>
                      {(shop.priceMin / 1000).toFixed(0)}k -{" "}
                      {(shop.priceMax / 1000).toFixed(0)}k
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.heroMetaPill,
                      { backgroundColor: COLORS.accent },
                    ]}
                    onPress={handleOpenDirections}
                  >
                    <Ionicons
                      name="navigate-outline"
                      size={13}
                      color={COLORS.white}
                    />
                    <Text style={styles.heroMetaText}>Chỉ đường</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ImageBackground>

          {galleryList.length > 0 && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionTitleIconRow}>
                <Ionicons
                  name="images-outline"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.sectionHeader}>
                  HÌNH ẢNH KHÔNG GIAN & ĐỒ UỐNG ({galleryList.length})
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryScrollRow}
              >
                {galleryList.map((imgUrl, idx) => (
                  <Image
                    key={`${shop.id}-img-${idx}`}
                    source={{ uri: imgUrl }}
                    style={styles.galleryThumb}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
            </View>
          )}

          {shop.ownerAnnouncementMarkdown ? (
            <View style={styles.announcementCard}>
              <View style={styles.announcementHeaderRow}>
                <Ionicons
                  name="megaphone-outline"
                  size={rf(15)}
                  color="#B45309"
                />
                <Text style={styles.announcementTitle}>
                  THÔNG BÁO ƯU ĐÃI TỪ CHỦ QUÁN
                </Text>
              </View>
              <Text style={styles.announcementBody}>
                {shop.ownerAnnouncementMarkdown}
              </Text>
            </View>
          ) : null}

          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeader}>
              ĐIỂM TRẢI NGHIỆM 3 TRỤ CỘT (45% ĐỒ UỐNG • 35% PHỤC VỤ • 20% KHÔNG
              GIAN)
            </Text>

            <View style={{ gap: 4 }}>
              <View style={styles.barLabelRow}>
                <View style={styles.barIconLabel}>
                  <MaterialCommunityIcons
                    name="coffee-outline"
                    size={15}
                    color="#B45309"
                  />
                  <Text style={styles.barLabelText}>
                    Chất lượng Đồ uống & Hạt
                  </Text>
                </View>
                <Text style={styles.barValueText}>
                  {shop.editorialDrinkScore} / 10
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.min(shop.editorialDrinkScore * 10, 100)}%`,
                      backgroundColor: "#B45309",
                    },
                  ]}
                />
              </View>
            </View>

            <View style={{ gap: 4 }}>
              <View style={styles.barLabelRow}>
                <View style={styles.barIconLabel}>
                  <Ionicons name="happy-outline" size={15} color="#059669" />
                  <Text style={styles.barLabelText}>
                    Thái độ Phục vụ & Barista
                  </Text>
                </View>
                <Text style={styles.barValueText}>
                  {shop.editorialServiceScore} / 10
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.min(shop.editorialServiceScore * 10, 100)}%`,
                      backgroundColor: "#059669",
                    },
                  ]}
                />
              </View>
            </View>

            <View style={{ gap: 4 }}>
              <View style={styles.barLabelRow}>
                <View style={styles.barIconLabel}>
                  <Ionicons name="leaf-outline" size={15} color="#2563EB" />
                  <Text style={styles.barLabelText}>
                    Không gian & Công thái học
                  </Text>
                </View>
                <Text style={styles.barValueText}>
                  {shop.editorialSpaceScore} / 10
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.min(shop.editorialSpaceScore * 10, 100)}%`,
                      backgroundColor: "#2563EB",
                    },
                  ]}
                />
              </View>
            </View>
          </View>

          <View style={styles.ergonomicGrid}>
            <TouchableOpacity style={styles.ergoBox} onPress={handleCopyWifi}>
              <View style={styles.ergoLabelRow}>
                <Ionicons name="wifi" size={14} color={COLORS.primary} />
                <Text style={styles.ergoLabel}>Pass Wifi (Chạm để chép)</Text>
              </View>
              <View style={styles.ergoValueRow}>
                <Text style={styles.ergoValue}>
                  {shop.wifiPassword || "Free Wifi"}
                </Text>
                <Ionicons
                  name="copy-outline"
                  size={14}
                  color={COLORS.textMuted}
                />
              </View>
            </TouchableOpacity>

            <View style={styles.ergoBox}>
              <View style={styles.ergoLabelRow}>
                <MaterialCommunityIcons
                  name="table-chair"
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.ergoLabel}>Chỗ ngồi & Ổ cắm</Text>
              </View>
              <Text style={styles.ergoValue} numberOfLines={1}>
                {shop.seatingComfort} • {shop.powerOutlets}
              </Text>
            </View>
          </View>

          {shop.menuItems && shop.menuItems.length > 0 && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionTitleIconRow}>
                <MaterialCommunityIcons
                  name="coffee-to-go-outline"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.sectionHeader}>
                  MÓN KHUYÊN THỬ (SIGNATURE MENU)
                </Text>
              </View>
              <View style={styles.drinkWrap}>
                {shop.menuItems.map((item) => (
                  <View key={item.id} style={styles.drinkChip}>
                    <Ionicons
                      name="sparkles-outline"
                      size={12}
                      color={COLORS.accent}
                    />
                    <Text style={styles.drinkChipText}>
                      {item.name} ({Math.round(item.price / 1000)}k)
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleIconRow}>
              <Ionicons
                name="document-text-outline"
                size={16}
                color={COLORS.primary}
              />
              <Text style={styles.sectionHeader}>
                BÀI ĐÁNH GIÁ
              </Text>
            </View>
            <Markdown
              style={{
                body: {
                  color: COLORS.textMain,
                  fontSize: rf(13.5),
                  lineHeight: 21,
                },
                heading3: {
                  color: COLORS.primary,
                  fontWeight: "800",
                  marginBottom: 6,
                },
              }}
            >
              {shop.editorialMarkdown}
            </Markdown>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleIconRow}>
              <Ionicons
                name="chatbubbles-outline"
                size={16}
                color={COLORS.primary}
              />
              <Text style={styles.sectionHeader}>
                ĐÁNH GIÁ THỰC TẾ TỪ CỘNG ĐỒNG ({shop.reviews?.length || 0})
              </Text>
            </View>
            {shop.reviews && shop.reviews.length > 0 ? (
              shop.reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewItem}>
                  <View style={styles.reviewHeaderRow}>
                    <Text style={styles.reviewerName}>
                      {rev.user?.fullName || "Coffee Lover"}
                    </Text>
                    {rev.isVerifiedVisit && (
                      <View style={styles.verifiedBadge}>
                        <Ionicons
                          name="checkmark-circle"
                          size={12}
                          color={COLORS.success}
                        />
                        <Text style={styles.verifiedBadgeText}>
                          Đã xác thực GPS (&lt;=150m)
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.reviewScores}>
                    Đồ uống: {rev.drinkRating} • Phục vụ: {rev.serviceRating} •
                    Không gian: {rev.spaceRating}
                  </Text>
                  <Text style={styles.reviewContent}>{rev.reviewMarkdown}</Text>
                </View>
              ))
            ) : (
              <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
                Chưa có đánh giá cộng đồng. Hãy là người đầu tiên chấm điểm GPS
                tại quán!
              </Text>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal visible={reviewModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Ionicons
                name="navigate-circle-outline"
                size={22}
                color={COLORS.primary}
              />
              <Text style={styles.modalTitle}>
                Đánh Giá Trải Nghiệm Thực Tế (GPS Check-in)
              </Text>
            </View>
            <Text style={styles.modalSub}>
              Nếu bạn đang đứng trong bán kính 150m quanh quán, PostGIS sẽ tự
              động gắn huy hiệu Verified Visit!
            </Text>

            <View style={styles.ratingInputsRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.smallLabel}>Đồ uống (1-10)</Text>
                <TextInput
                  style={styles.scoreInput}
                  keyboardType="decimal-pad"
                  value={drinkRating}
                  onChangeText={setDrinkRating}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.smallLabel}>Phục vụ (1-10)</Text>
                <TextInput
                  style={styles.scoreInput}
                  keyboardType="decimal-pad"
                  value={serviceRating}
                  onChangeText={setServiceRating}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.smallLabel}>Không gian (1-10)</Text>
                <TextInput
                  style={styles.scoreInput}
                  keyboardType="decimal-pad"
                  value={spaceRating}
                  onChangeText={setSpaceRating}
                />
              </View>
            </View>

            <TextInput
              style={styles.reviewTextArea}
              multiline
              numberOfLines={3}
              placeholder="Chia sẻ món bạn đã gọi và cảm nhận về barista/không gian..."
              placeholderTextColor={COLORS.textMuted}
              value={reviewText}
              onChangeText={setReviewText}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setReviewModalVisible(false)}
              >
                <Text style={{ fontWeight: "700", color: COLORS.textMain }}>
                  Đóng
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleSubmitGpsReview}
                disabled={submittingReview}
              >
                <Text style={{ fontWeight: "700", color: COLORS.white }}>
                  {submittingReview ? "Đang gửi..." : "Gửi Đánh Giá"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  loadingCenter: { flex: 1, alignItems: "center", justifyContent: "center" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backBtnText: { fontWeight: "700", color: COLORS.textMain, fontSize: 12 },
  topRightActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  chatShopBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  chatShopBtnText: { fontWeight: "700", color: COLORS.textMain, fontSize: 12 },
  rateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  rateBtnText: { fontWeight: "700", color: COLORS.white, fontSize: 12 },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroCard: {
    borderRadius: 22,
    overflow: "hidden",
  },
  heroBgImage: {
    borderRadius: 22,
  },
  heroOverlay: {
    backgroundColor: "rgba(28, 18, 12, 0.54)",
    justifyContent: "space-between",
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroTagBadge: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
    backgroundColor: "rgba(0,0,0,0.42)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  heroScoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FBBF24",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  heroScoreText: { fontWeight: "800", color: "#1C1917", fontSize: 12 },
  heroTitle: { color: COLORS.white, fontWeight: "800", marginTop: 4 },
  heroAddrRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  heroAddr: { color: "#F3F4F6", flex: 1 },
  heroMetaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  heroMetaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.42)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  galleryScrollRow: {
    gap: 10,
    paddingVertical: 2,
  },
  galleryThumb: {
    width: 210,
    height: 140,
    borderRadius: 14,
    backgroundColor: COLORS.subtle,
  },
  heroMetaText: { color: COLORS.white, fontSize: 11, fontWeight: "600" },
  announcementCard: {
    backgroundColor: "#FFFBEB",
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    padding: 12,
    borderRadius: 14,
    gap: 4,
  },
  announcementHeaderRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  announcementTitle: { fontSize: 11, fontWeight: "800", color: "#B45309" },
  announcementBody: { fontSize: 13, color: COLORS.textMain, lineHeight: 18 },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  sectionTitleIconRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  sectionHeader: { fontSize: 11, fontWeight: "800", color: COLORS.textMuted },
  barLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  barIconLabel: { flexDirection: "row", alignItems: "center", gap: 6 },
  barLabelText: { fontSize: 12, fontWeight: "600", color: COLORS.textMain },
  barValueText: { fontSize: 12, fontWeight: "800", color: COLORS.textMain },
  barTrack: {
    height: 8,
    backgroundColor: COLORS.subtle,
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 4 },
  ergonomicGrid: { flexDirection: "row", gap: 10 },
  ergoBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  ergoLabelRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  ergoLabel: { fontSize: 11, color: COLORS.textMuted },
  ergoValueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ergoValue: { fontSize: 13, fontWeight: "800", color: COLORS.textMain },
  drinkWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  drinkChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  drinkChipText: { fontSize: 12, fontWeight: "700", color: COLORS.textMain },
  reviewItem: {
    backgroundColor: COLORS.subtle,
    padding: 12,
    borderRadius: 12,
    gap: 4,
  },
  reviewHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reviewerName: { fontWeight: "700", fontSize: 12, color: COLORS.textMain },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  verifiedBadgeText: { fontSize: 10, fontWeight: "700", color: COLORS.success },
  reviewScores: { fontSize: 11, fontWeight: "600", color: COLORS.primary },
  reviewContent: { fontSize: 12.5, color: COLORS.textMain, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    padding: 18,
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 18,
    gap: 12,
  },
  modalHeaderRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  modalTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.textMain,
    flex: 1,
  },
  modalSub: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  ratingInputsRow: { flexDirection: "row", gap: 8 },
  smallLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
    marginBottom: 4,
  },
  scoreInput: {
    backgroundColor: COLORS.subtle,
    borderRadius: 10,
    padding: 10,
    textAlign: "center",
    fontWeight: "800",
    color: COLORS.textMain,
  },
  reviewTextArea: {
    backgroundColor: COLORS.subtle,
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    textAlignVertical: "top",
    color: COLORS.textMain,
  },
  modalBtnRow: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
  },
  modalSubmitBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
});

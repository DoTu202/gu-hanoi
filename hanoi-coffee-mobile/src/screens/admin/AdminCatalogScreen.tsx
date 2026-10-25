import { Ionicons } from "@expo/vector-icons";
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
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { apiClient } from "../../api/client";
import { useResponsive } from "../../hooks/useResponsive";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS, getStyleMeta, HANOI_DISTRICTS } from "../../theme/theme";
import {
  AdminCatalogShopItem,
  AdminDirectCreateShopPayload,
  ShopStatus,
} from "../../types/api.types";

const slugifyVietnamese = (input: string): string => {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

export const AdminCatalogScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { rf, horizontalPadding, contentMaxWidth } = useResponsive();

  const [shops, setShops] = useState<AdminCatalogShopItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PUBLISHED" | "TEMPORARILY_CLOSED"
  >("ALL");
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Modal Direct Create Shop
  const [createModalVisible, setCreateModalVisible] = useState<boolean>(false);
  const [name, setName] = useState<string>("");
  const [district, setDistrict] = useState<string>("Hoàn Kiếm");
  const [addressLine, setAddressLine] = useState<string>("");
  const [lat, setLat] = useState<string>("21.0285");
  const [lng, setLng] = useState<string>("105.8542");
  const [drinkScore, setDrinkScore] = useState<string>("9.0");
  const [serviceScore, setServiceScore] = useState<string>("8.8");
  const [spaceScore, setSpaceScore] = useState<string>("9.2");
  const [shortSummary, setShortSummary] = useState<string>(
    "Không gian Specialty Coffee tuyển chọn tại trung tâm Hà Nội, hạt rang mới và góc ngồi ngập nắng."
  );
  const [creating, setCreating] = useState<boolean>(false);

  const fetchCatalog = useCallback(
    async (keyword: string = searchQuery) => {
      try {
        const res = await apiClient.get("/admin/shops", {
          params: {
            q: keyword.trim() || undefined,
          },
        });
        const list: AdminCatalogShopItem[] =
          res.data?.data || res.data || [];
        setShops(Array.isArray(list) ? list : []);
      } catch (error) {
        console.warn("Lỗi tải danh mục quán cho Admin:", error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [searchQuery]
  );

  useEffect(() => {
    fetchCatalog("");
  }, [fetchCatalog]);

  const handleToggleStatus = async (shop: AdminCatalogShopItem) => {
    const currentStatus = shop.status || "PUBLISHED";
    const nextStatus: ShopStatus =
      currentStatus === "PUBLISHED" ? "TEMPORARILY_CLOSED" : "PUBLISHED";

    setTogglingId(shop.id);
    try {
      const res = await apiClient.patch(`/admin/shops/${shop.id}/status`, {
        status: nextStatus,
      });
      setShops((prev) =>
        prev.map((item) =>
          item.id === shop.id ? { ...item, status: nextStatus } : item
        )
      );
      Alert.alert(
        "Đã cập nhật trạng thái",
        res.data?.message ||
        `Quán "${shop.name}" đã chuyển sang trạng thái ${nextStatus}.`
      );
    } catch {
      Alert.alert("Lỗi", "Không thể cập nhật trạng thái quán.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDirectCreateShop = async () => {
    if (!name.trim() || !addressLine.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập Tên quán và Địa chỉ.");
      return;
    }

    setCreating(true);
    try {
      const generatedSlug = `${slugifyVietnamese(name)}-${slugifyVietnamese(
        district
      )}-${Date.now().toString().slice(-4)}`;

      const payload: AdminDirectCreateShopPayload = {
        name: name.trim(),
        slug: generatedSlug,
        district: district.trim() || "Hoàn Kiếm",
        addressLine: addressLine.trim(),
        lat: Number(lat) || 21.0285,
        lng: Number(lng) || 105.8542,
        openTime: "07:30",
        closeTime: "22:30",
        priceMin: 40000,
        priceMax: 75000,
        drinkScore: Number(drinkScore) || 9.0,
        serviceScore: Number(serviceScore) || 8.8,
        spaceScore: Number(spaceScore) || 9.0,
        shortSummary:
          shortSummary.trim() ||
          `Quán cà phê tuyển chọn tại Quận ${district}, Hà Nội.`,
        editorialMarkdown: `### Đánh Giá Biên Tập @bemycoffee.hn — ${name.trim()}\n- **Vị trí:** ${addressLine.trim()}, Quận ${district.trim()}\n- **Trải nghiệm:** ${shortSummary.trim()}`,
        tagCodes: ["SPECIALTY", "WORK_STUDY"],
        signatureDrinks: ["Specialty Pour Over V60", "Cold Brew Kem Muối"],
      };

      const res = await apiClient.post("/admin/shops", payload);
      setCreateModalVisible(false);
      setName("");
      setAddressLine("");
      Alert.alert(
        "Đã xuất bản quán mới!",
        res.data?.message ||
        `Quán "${payload.name}" đã được ghim trực tiếp lên bản đồ PostGIS.`
      );
      fetchCatalog(searchQuery);
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message || "Không thể tạo quán mới.";
      Alert.alert("Lỗi", Array.isArray(errMsg) ? errMsg.join("\n") : errMsg);
    } finally {
      setCreating(false);
    }
  };

  const publishedCount = shops.filter(
    (s) => (s.status || "PUBLISHED") === "PUBLISHED"
  ).length;
  const closedCount = shops.filter(
    (s) => s.status === "TEMPORARILY_CLOSED"
  ).length;
  const verifiedOwnersCount = shops.filter((s) => Boolean(s.ownerId)).length;

  const filteredShops = shops.filter((s) => {
    if (selectedDistrict !== "ALL" && s.district !== selectedDistrict) {
      return false;
    }
    const st = s.status || "PUBLISHED";
    if (statusFilter !== "ALL" && st !== statusFilter) {
      return false;
    }
    return true;
  });

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* HEADER QUẢN TRỊ DANH MỤC 95+ QUÁN */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.kicker}>POSTGIS MASTER CATALOG</Text>
            <Text style={[styles.title, { fontSize: rf(19) }]}>
              Quản Trị {shops.length || 95} Quán Hà Nội
            </Text>
          </View>
          <TouchableOpacity
            style={styles.directCreateBtn}
            onPress={() => setCreateModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="add-circle" size={16} color={COLORS.textMain} />
            <Text style={styles.directCreateBtnText}>Tạo Trực Tiếp</Text>
          </TouchableOpacity>
        </View>

        {/* DẢI KPI TỔNG QUAN DANH MỤC */}
        <View style={styles.kpiRow}>
          <TouchableOpacity
            style={[
              styles.kpiPill,
              statusFilter === "ALL" && styles.kpiPillActive,
            ]}
            onPress={() => setStatusFilter("ALL")}
          >
            <Text style={styles.kpiPillVal}>{shops.length}</Text>
            <Text style={styles.kpiPillLbl}>Tổng số quán</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.kpiPill,
              statusFilter === "PUBLISHED" && styles.kpiPillActive,
            ]}
            onPress={() => setStatusFilter("PUBLISHED")}
          >
            <Text style={[styles.kpiPillVal, { color: "#6EE7B7" }]}>
              {publishedCount}
            </Text>
            <Text style={styles.kpiPillLbl}>Đang hiển thị</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.kpiPill,
              statusFilter === "TEMPORARILY_CLOSED" && styles.kpiPillActive,
            ]}
            onPress={() => setStatusFilter("TEMPORARILY_CLOSED")}
          >
            <Text style={[styles.kpiPillVal, { color: "#FDE68A" }]}>
              {closedCount}
            </Text>
            <Text style={styles.kpiPillLbl}>Tạm đóng</Text>
          </TouchableOpacity>

          <View style={styles.kpiPill}>
            <Text style={[styles.kpiPillVal, { color: "#FDBA74" }]}>
              {verifiedOwnersCount}
            </Text>
            <Text style={styles.kpiPillLbl}>Có chủ quán</Text>
          </View>
        </View>

        {/* THANH TÌM KIẾM */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color="#D8C8B8" />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={(txt) => {
              setSearchQuery(txt);
              fetchCatalog(txt);
            }}
            placeholder="Tìm theo tên quán, đường phố hoặc quận..."
            placeholderTextColor="#B09E8C"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery("");
                fetchCatalog("");
              }}
            >
              <Ionicons name="close-circle" size={16} color="#D8C8B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* BỘ LỌC THEO QUẬN HÀ NỘI */}
      <View
        style={[
          styles.districtFilterWrap,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {["ALL", ...HANOI_DISTRICTS].map((dist) => {
            const active = selectedDistrict === dist;
            return (
              <TouchableOpacity
                key={dist}
                style={[
                  styles.districtChip,
                  active && styles.districtChipActive,
                ]}
                onPress={() => setSelectedDistrict(dist)}
              >
                <Text
                  style={[
                    styles.districtChipText,
                    active && styles.districtChipTextActive,
                  ]}
                >
                  {dist === "ALL" ? "Tất cả Quận" : dist}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
          style={{ marginTop: 40 }}
        />
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: 8,
            paddingBottom: 40,
            alignItems: "center",
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchCatalog(searchQuery);
              }}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 10 }}>
            {filteredShops.map((shop) => {
              const isPublished = (shop.status || "PUBLISHED") === "PUBLISHED";
              const styleCode = shop.tags?.[0]?.tag?.code || "SPECIALTY";
              const styleMeta = getStyleMeta(styleCode);
              const coverUri = getShopCoverImage(
                shop.slug,
                shop.coverImageUrl,
                styleCode
              );

              return (
                <View key={shop.id} style={styles.shopCard}>
                  <TouchableOpacity
                    style={styles.shopInfoTapArea}
                    activeOpacity={0.85}
                    onPress={() =>
                      navigation.navigate("ShopDetail", { slug: shop.slug })
                    }
                  >
                    <View style={styles.thumbWrapper}>
                      <Image
                        source={{ uri: coverUri }}
                        style={styles.shopThumb}
                        resizeMode="cover"
                      />
                      <View style={styles.thumbScoreBadge}>
                        <Ionicons name="star" size={9} color="#FDE68A" />
                        <Text style={styles.thumbScoreText}>
                          {shop.overallExperienceScore
                            ? Number(shop.overallExperienceScore).toFixed(1)
                            : "8.8"}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.metaRow}>
                        <Text style={styles.districtTag}>
                          {shop.district.toUpperCase()}
                        </Text>
                        <View
                          style={[
                            styles.styleMiniPill,
                            { backgroundColor: styleMeta.color + "18" },
                          ]}
                        >
                          <Text
                            style={[
                              styles.styleMiniText,
                              { color: styleMeta.color },
                            ]}
                          >
                            {styleMeta.nameVi}
                          </Text>
                        </View>
                        {shop.ownerId && (
                          <View style={styles.ownerBadge}>
                            <Ionicons
                              name="shield-checkmark"
                              size={10}
                              color="#1E7A4C"
                            />
                            <Text style={styles.ownerBadgeText}>Owned</Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.shopName} numberOfLines={1}>
                        {shop.name}
                      </Text>

                      <View style={styles.addrRow}>
                        <Ionicons
                          name="location-outline"
                          size={12}
                          color={COLORS.textMuted}
                        />
                        <Text style={styles.addrText} numberOfLines={1}>
                          {shop.addressLine}
                        </Text>
                      </View>

                      <Text style={styles.pillarScoreSub}>
                        Vị{" "}
                        {Number(shop.editorialDrinkScore || 9.0).toFixed(1)} ·
                        DV{" "}
                        {Number(shop.editorialServiceScore || 8.8).toFixed(1)}{" "}
                        · KG{" "}
                        {Number(shop.editorialSpaceScore || 9.0).toFixed(1)}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.statusToggleBtn,
                      isPublished ? styles.btnPublished : styles.btnClosed,
                    ]}
                    onPress={() => handleToggleStatus(shop)}
                    disabled={togglingId === shop.id}
                  >
                    {togglingId === shop.id ? (
                      <ActivityIndicator
                        size="small"
                        color={COLORS.textMain}
                      />
                    ) : isPublished ? (
                      <>
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color="#1E7A4C"
                        />
                        <Text
                          style={[styles.toggleText, { color: "#1E7A4C" }]}
                        >
                          ĐANG MỞ
                        </Text>
                      </>
                    ) : (
                      <>
                        <Ionicons
                          name="pause-circle"
                          size={14}
                          color="#B45309"
                        />
                        <Text
                          style={[styles.toggleText, { color: "#B45309" }]}
                        >
                          TẠM ĐÓNG
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* Modal Tạo Quán Trực Tiếp */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalKicker}>ADMIN DIRECT PUBLISH</Text>
                <Text style={styles.modalTitle}>
                  Xuất Bản Quán Mới Lên Bản Đồ
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setCreateModalVisible(false)}
              >
                <Ionicons name="close" size={20} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Tên quán cà phê *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="VD: Blackbird Coffee - Chân Cầm"
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Quận</Text>
                  <TextInput
                    style={styles.input}
                    value={district}
                    onChangeText={setDistrict}
                  />
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.label}>Địa chỉ *</Text>
                  <TextInput
                    style={styles.input}
                    value={addressLine}
                    onChangeText={setAddressLine}
                    placeholder="Số 5 Chân Cầm"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Latitude</Text>
                  <TextInput
                    style={styles.input}
                    value={lat}
                    onChangeText={setLat}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Longitude</Text>
                  <TextInput
                    style={styles.input}
                    value={lng}
                    onChangeText={setLng}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Đồ uống (45%)</Text>
                  <TextInput
                    style={styles.input}
                    value={drinkScore}
                    onChangeText={setDrinkScore}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Dịch vụ (35%)</Text>
                  <TextInput
                    style={styles.input}
                    value={serviceScore}
                    onChangeText={setServiceScore}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Không gian (20%)</Text>
                  <TextInput
                    style={styles.input}
                    value={spaceScore}
                    onChangeText={setSpaceScore}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.label}>Mô tả ngắn (Short Summary)</Text>
              <TextInput
                style={[
                  styles.input,
                  { height: 58, textAlignVertical: "top" },
                ]}
                value={shortSummary}
                onChangeText={setShortSummary}
                multiline
              />

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleDirectCreateShop}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons
                      name="sparkles"
                      size={16}
                      color={COLORS.white}
                    />
                    <Text style={styles.submitBtnText}>
                      Xuất Bản Ngay Lên PostGIS
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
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
  header: {
    backgroundColor: COLORS.textMain,
    paddingBottom: 14,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  kicker: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.9,
  },
  title: {
    fontWeight: "800",
    color: COLORS.white,
    marginTop: 1,
  },
  directCreateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FDE68A",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  directCreateBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  kpiPill: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  kpiPillActive: {
    borderColor: "#FDE68A",
    backgroundColor: "rgba(253, 230, 138, 0.14)",
  },
  kpiPillVal: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.white,
  },
  kpiPillLbl: {
    fontSize: 10,
    color: "#D8C8B8",
    marginTop: 1,
    fontWeight: "600",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.white,
  },
  districtFilterWrap: {
    paddingTop: 12,
    paddingBottom: 6,
  },
  districtChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.card,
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
    color: COLORS.textMain,
  },
  districtChipTextActive: {
    color: COLORS.white,
    fontWeight: "800",
  },
  shopCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  shopInfoTapArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumbWrapper: {
    width: 66,
    height: 66,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    backgroundColor: COLORS.subtle,
  },
  shopThumb: {
    width: "100%",
    height: "100%",
  },
  thumbScoreBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "rgba(35, 24, 16, 0.85)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  thumbScoreText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.white,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 2,
  },
  districtTag: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
  },
  styleMiniPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  styleMiniText: {
    fontSize: 9.5,
    fontWeight: "800",
  },
  ownerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "#E7F6EC",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ownerBadgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#1E7A4C",
  },
  shopName: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.textMain,
    marginBottom: 2,
  },
  addrRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  addrText: {
    fontSize: 12,
    color: COLORS.textMuted,
    flex: 1,
  },
  pillarScoreSub: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 3,
  },
  statusToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
  },
  btnPublished: {
    backgroundColor: "#E7F6EC",
  },
  btnClosed: {
    backgroundColor: "#FEF3C7",
  },
  toggleText: {
    fontSize: 10.5,
    fontWeight: "800",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(35, 24, 16, 0.6)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 34 : 22,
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
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
    marginTop: 8,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textMain,
  },
  row2: {
    flexDirection: "row",
    gap: 8,
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 16,
    marginBottom: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.white,
  },
});

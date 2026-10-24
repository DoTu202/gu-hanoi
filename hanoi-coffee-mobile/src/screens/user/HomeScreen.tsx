import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { apiClient } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, getStyleMeta, STYLE_TAGS_META } from "../../theme/theme";
import { getShopCoverImage } from "../../theme/shopImages";
import { NearbyShopItem, NearbyShopsResponse } from "../../types/api.types";

const DEFAULT_HANOI_CENTER = { lat: 21.0285, lng: 105.8542 };

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, bookmarkedShopIds, toggleBookmark } = useAuth();
  const { rf, rs, numColumns, horizontalPadding, isTablet } = useResponsive();

  const [shops, setShops] = useState<NearbyShopItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [keyword, setKeyword] = useState<string>("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [onlyWorkTable, setOnlyWorkTable] = useState<boolean>(false);

  const fetchHomeRecommendations = useCallback(async () => {
    try {
      const params: Record<string, any> = {
        lat: DEFAULT_HANOI_CENTER.lat,
        lng: DEFAULT_HANOI_CENTER.lng,
        radiusMeters: 12000,
      };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (activeStyle !== "ALL") params.styleCode = activeStyle;
      if (onlyWorkTable) params.needsWorkTable = true;

      const res = await apiClient.get<NearbyShopsResponse>("/shops/nearby", {
        params,
      });
      setShops(res.data.items || []);
    } catch {
      // Keep the current list if the network request fails.
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [keyword, activeStyle, onlyWorkTable]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHomeRecommendations();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchHomeRecommendations]);

  const applyCollectionPreset = (styleCode: string, workTableFlag: boolean) => {
    setActiveStyle(styleCode);
    setOnlyWorkTable(workTableFlag);
  };

  const renderShopCard = ({ item }: { item: NearbyShopItem }) => {
    const isSaved = bookmarkedShopIds.includes(item.id);
    const styleMeta = getStyleMeta(item.primaryStyleCode);
    const distKm = (item.distanceMeters / 1000).toFixed(1);
    const coverUri = getShopCoverImage(
      item.slug,
      item.coverImageUrl,
      item.primaryStyleCode,
    );

    return (
      <View
        style={[
          styles.shopCard,
          {
            flex: isTablet ? 0.5 : 1,
            marginHorizontal: isTablet ? 6 : 0,
            padding: rs(12),
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.cardCoverWrapper}
          onPress={() =>
            navigation.navigate("ShopDetail", {
              slug: item.slug,
              shopId: item.id,
            })
          }
        >
          <Image
            source={{ uri: coverUri }}
            style={styles.cardCoverImg}
            resizeMode="cover"
          />
          <View style={styles.cardCoverOverlayTop}>
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.scoreBadge,
                  { backgroundColor: item.markerColor || styleMeta.color },
                ]}
              >
                <MaterialCommunityIcons
                  name={styleMeta.iconName}
                  size={rf(11)}
                  color={COLORS.white}
                />
                <Text style={styles.scoreBadgeText}>
                  {item.experienceScore.toFixed(1)}
                </Text>
                <Ionicons name="star" size={rf(10)} color="#FDE68A" />
              </View>
              <View
                style={[
                  styles.openBadge,
                  {
                    backgroundColor: item.isOpenNow
                      ? "rgba(209, 250, 229, 0.95)"
                      : "rgba(254, 226, 226, 0.95)",
                  },
                ]}
              >
                <Ionicons
                  name={
                    item.isOpenNow ? "time-outline" : "close-circle-outline"
                  }
                  size={rf(11)}
                  color={item.isOpenNow ? COLORS.success : COLORS.danger}
                />
                <Text
                  style={{
                    fontSize: rf(10),
                    fontWeight: "700",
                    color: item.isOpenNow ? COLORS.success : COLORS.danger,
                  }}
                >
                  {item.isOpenNow ? "Đang mở cửa" : "Đã đóng cửa"}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.heartBtn}
              onPress={() => toggleBookmark(item.id)}
            >
              <Ionicons
                name={isSaved ? "heart" : "heart-outline"}
                size={rf(19)}
                color={isSaved ? COLORS.danger : COLORS.textMain}
              />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.shopName, { fontSize: rf(16) }]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            <View style={styles.addressLineRow}>
              <Ionicons
                name="location-outline"
                size={rf(13)}
                color={COLORS.textMuted}
              />
              <Text
                style={[styles.shopAddress, { fontSize: rf(12) }]}
                numberOfLines={1}
              >
                {item.addressLine}, {item.district} • Cách {distKm} km
              </Text>
            </View>
          </View>
        </View>

        <Text
          style={[styles.summaryText, { fontSize: rf(13) }]}
          numberOfLines={2}
        >
          {item.shortSummary}
        </Text>

        <View style={styles.pillarRow}>
          <View style={styles.pillarPill}>
            <MaterialCommunityIcons
              name="coffee-outline"
              size={rf(13)}
              color={COLORS.primary}
            />
            <Text style={[styles.pillarText, { fontSize: rf(11) }]}>
              Đồ uống: <Text style={styles.pillarBold}>{item.drinkScore}</Text>
            </Text>
          </View>
          <View style={styles.pillarPill}>
            <Ionicons
              name="happy-outline"
              size={rf(13)}
              color={COLORS.success}
            />
            <Text style={[styles.pillarText, { fontSize: rf(11) }]}>
              Phục vụ:{" "}
              <Text style={styles.pillarBold}>{item.serviceScore}</Text>
            </Text>
          </View>
          <View style={styles.pillarPill}>
            <Ionicons name="leaf-outline" size={rf(13)} color="#2563EB" />
            <Text style={[styles.pillarText, { fontSize: rf(11) }]}>
              Không gian:{" "}
              <Text style={styles.pillarBold}>{item.spaceScore}</Text>
            </Text>
          </View>
        </View>

        <View style={styles.cardActionRow}>
          <TouchableOpacity
            style={styles.mapJumpBtn}
            onPress={() =>
              navigation.navigate("UserMap", {
                focusShopId: item.id,
                focusLat: item.latitude,
                focusLng: item.longitude,
              })
            }
          >
            <Ionicons
              name="navigate-outline"
              size={rf(14)}
              color={COLORS.textMain}
            />
            <Text style={[styles.mapJumpBtnText, { fontSize: rf(12) }]}>
              Định vị Map
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.detailJumpBtn}
            onPress={() =>
              navigation.navigate("ShopDetail", {
                slug: item.slug,
                shopId: item.id,
              })
            }
          >
            <Text style={[styles.detailJumpBtnText, { fontSize: rf(12) }]}>
              Đọc Review & Menu
            </Text>
            <Ionicons name="arrow-forward" size={rf(14)} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        key={`home-grid-${numColumns}`}
        data={shops}
        numColumns={numColumns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: 28,
          gap: 12,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchHomeRecommendations();
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <View style={styles.greetingRow}>
              <View style={{ flex: 1 }}>
                <View style={styles.greetingSubRow}>
                  <Ionicons
                    name="sparkles-outline"
                    size={rf(13)}
                    color={COLORS.accent}
                  />
                  <Text style={[styles.greetingSub, { fontSize: rf(12) }]}>
                    Gu Hà Nội • Xin chào {user?.fullName || "bạn"}
                  </Text>
                </View>
                <Text style={[styles.greetingTitle, { fontSize: rf(20) }]}>
                  Hôm nay bạn muốn thưởng thức gì?
                </Text>
              </View>
              <TouchableOpacity
                style={styles.avatarCircle}
                onPress={() => navigation.navigate("UserProfile")}
              >
                <Ionicons name="person" size={rf(20)} color={COLORS.white} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchCard}>
              <View style={styles.searchInputRow}>
                <Ionicons
                  name="search-outline"
                  size={rf(17)}
                  color={COLORS.textMuted}
                />
                <TextInput
                  style={[styles.searchInput, { fontSize: rf(13) }]}
                  placeholder="Tìm tên quán, con phố, Matcha, Pour Over..."
                  placeholderTextColor={COLORS.textMuted}
                  value={keyword}
                  onChangeText={setKeyword}
                />
                {keyword.length > 0 && (
                  <TouchableOpacity onPress={() => setKeyword("")}>
                    <Ionicons
                      name="close-circle"
                      size={rf(18)}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.quickActionRow}>
                <TouchableOpacity
                  style={styles.quickMapShortcut}
                  onPress={() => navigation.navigate("UserMap")}
                >
                  <Ionicons
                    name="map-outline"
                    size={rf(15)}
                    color={COLORS.textMain}
                  />
                  <Text
                    style={[styles.quickShortcutText, { fontSize: rf(12) }]}
                  >
                    Mở Bản Đồ Quanh Tôi
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickAiShortcut}
                  onPress={() => navigation.navigate("UserChat")}
                >
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={rf(15)}
                    color={COLORS.white}
                  />
                  <Text
                    style={[styles.quickAiShortcutText, { fontSize: rf(12) }]}
                  >
                    Hỏi Trợ Lý Gu Cà Phê
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View>
              <Text style={[styles.sectionTitle, { fontSize: rf(13) }]}>
                7 PHONG CÁCH ĐẶC TRƯNG
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingVertical: 6 }}
              >
                {STYLE_TAGS_META.map((tag) => {
                  const isSelected = activeStyle === tag.code && !onlyWorkTable;
                  return (
                    <TouchableOpacity
                      key={tag.code}
                      style={[
                        styles.styleChip,
                        isSelected && {
                          backgroundColor: tag.color,
                          borderColor: tag.color,
                        },
                      ]}
                      onPress={() => {
                        setOnlyWorkTable(false);
                        setActiveStyle(tag.code);
                      }}
                    >
                      <MaterialCommunityIcons
                        name={tag.iconName}
                        size={rf(15)}
                        color={isSelected ? COLORS.white : tag.color}
                      />
                      <Text
                        style={[
                          styles.styleChipText,
                          isSelected && { color: COLORS.white },
                          { fontSize: rf(12) },
                        ]}
                      >
                        {tag.nameVi}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View>
              <Text style={[styles.sectionTitle, { fontSize: rf(13) }]}>
                BỘ SƯU TẬP THEO NHU CẦU THỰC TẾ
              </Text>
              <View style={styles.collectionRow}>
                <TouchableOpacity
                  style={[
                    styles.collectionCard,
                    { backgroundColor: "#1E3A8A" },
                    onlyWorkTable && styles.collectionCardActive,
                  ]}
                  onPress={() =>
                    applyCollectionPreset("WORK_STUDY", !onlyWorkTable)
                  }
                >
                  <MaterialCommunityIcons
                    name="laptop"
                    size={rf(22)}
                    color={COLORS.white}
                  />
                  <Text style={[styles.collectionTitle, { fontSize: rf(13) }]}>
                    Chạy Deadline Yên Tĩnh
                  </Text>
                  <Text style={styles.collectionSub}>
                    Bàn cao • Nhiều ổ điện
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.collectionCard,
                    { backgroundColor: "#14532D" },
                    activeStyle === "MATCHA_TEA" && styles.collectionCardActive,
                  ]}
                  onPress={() => applyCollectionPreset("MATCHA_TEA", false)}
                >
                  <MaterialCommunityIcons
                    name="tea"
                    size={rf(22)}
                    color={COLORS.white}
                  />
                  <Text style={[styles.collectionTitle, { fontSize: rf(13) }]}>
                    Matcha Kyoto Đậm Vị
                  </Text>
                  <Text style={styles.collectionSub}>
                    Coldwhisk • Umami mượt
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.feedHeaderRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  { fontSize: rf(13), marginBottom: 0 },
                ]}
              >
                GỢI Ý HỢP GU CỦA BẠN ({shops.length} QUÁN)
              </Text>
              {(activeStyle !== "ALL" ||
                onlyWorkTable ||
                keyword.trim() !== "") && (
                <TouchableOpacity
                  onPress={() => {
                    setActiveStyle("ALL");
                    setOnlyWorkTable(false);
                    setKeyword("");
                  }}
                >
                  <Text
                    style={{
                      fontSize: rf(12),
                      color: COLORS.accent,
                      fontWeight: "700",
                    }}
                  >
                    Đặt lại bộ lọc
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.emptyText}>
                Đang tải danh sách 75 quán cà phê Hà Nội...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons
                name="search-outline"
                size={32}
                color={COLORS.textMuted}
              />
              <Text style={styles.emptyText}>
                Không tìm thấy quán nào khớp bộ lọc hiện tại.
              </Text>
            </View>
          )
        }
        renderItem={renderShopCard}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerContainer: {
    gap: 14,
    paddingTop: 8,
    paddingBottom: 6,
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  greetingSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  greetingSub: {
    color: COLORS.textMuted,
    fontWeight: "600",
  },
  greetingTitle: {
    fontWeight: "800",
    color: COLORS.textMain,
    marginTop: 2,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  searchInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.subtle,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textMain,
    paddingVertical: 0,
  },
  quickActionRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickMapShortcut: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: COLORS.subtle,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickShortcutText: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  quickAiShortcut: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickAiShortcutText: {
    fontWeight: "700",
    color: COLORS.white,
  },
  sectionTitle: {
    fontWeight: "800",
    color: COLORS.textMuted,
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  styleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
  },
  styleChipText: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  collectionRow: {
    flexDirection: "row",
    gap: 10,
  },
  collectionCard: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    gap: 4,
  },
  collectionCardActive: {
    borderWidth: 3,
    borderColor: "#F59E0B",
  },
  collectionTitle: {
    color: COLORS.white,
    fontWeight: "800",
    marginTop: 2,
  },
  collectionSub: {
    color: "#E5E7EB",
    fontSize: 11,
  },
  feedHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  shopCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardCoverWrapper: {
    width: "100%",
    height: 158,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: COLORS.subtle,
    position: "relative",
  },
  cardCoverImg: {
    width: "100%",
    height: "100%",
  },
  cardCoverOverlayTop: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  scoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  scoreBadgeText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 11,
  },
  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  shopName: {
    fontWeight: "800",
    color: COLORS.textMain,
  },
  addressLineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  shopAddress: {
    color: COLORS.textMuted,
    flex: 1,
  },
  heartBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryText: {
    color: COLORS.textMain,
    lineHeight: 19,
  },
  pillarRow: {
    flexDirection: "row",
    gap: 6,
  },
  pillarPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingVertical: 6,
    borderRadius: 10,
  },
  pillarText: {
    color: COLORS.textMain,
  },
  pillarBold: {
    fontWeight: "800",
  },
  cardActionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  mapJumpBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingVertical: 10,
    borderRadius: 12,
  },
  mapJumpBtnText: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  detailJumpBtn: {
    flex: 1.35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 12,
  },
  detailJumpBtnText: {
    fontWeight: "700",
    color: COLORS.white,
  },
  emptyBox: {
    padding: 32,
    alignItems: "center",
    gap: 10,
  },
  emptyText: {
    color: COLORS.textMuted,
    textAlign: "center",
  },
});

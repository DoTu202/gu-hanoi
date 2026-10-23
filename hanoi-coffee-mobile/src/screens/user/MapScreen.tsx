import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import * as Location from "expo-location";
import * as Clipboard from "expo-clipboard";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { apiClient } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, getStyleMeta, STYLE_TAGS_META } from "../../theme/theme";
import { NearbyShopItem, NearbyShopsResponse } from "../../types/api.types";

const INITIAL_HANOI_REGION: Region = {
  latitude: 21.0285,
  longitude: 105.8542,
  latitudeDelta: 0.055,
  longitudeDelta: 0.055,
};

export const MapScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { rf, contentMaxWidth } = useResponsive();
  const { bookmarkedShopIds, toggleBookmark } = useAuth();

  const mapRef = useRef<MapView | null>(null);

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({
    lat: 21.0285,
    lng: 105.8542,
  });
  const [shops, setShops] = useState<NearbyShopItem[]>([]);
  const [selectedShop, setSelectedShop] = useState<NearbyShopItem | null>(null);

  const [keyword, setKeyword] = useState<string>("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [openNow, setOpenNow] = useState<boolean>(false);
  const [needsWorkTable, setNeedsWorkTable] = useState<boolean>(false);
  const [hasCarParking, setHasCarParking] = useState<boolean>(false);
  const [isPetFriendly, setIsPetFriendly] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          setUserCoords({
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
          });
        }
      } catch {
        // Keep the Hanoi fallback when location is unavailable.
      }
    })();
  }, []);

  const fetchMapShops = useCallback(async () => {
    try {
      const params: Record<string, any> = {
        lat: userCoords.lat,
        lng: userCoords.lng,
        radiusMeters: 15000,
      };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (activeStyle !== "ALL") params.styleCode = activeStyle;
      if (openNow) params.openNow = true;
      if (needsWorkTable) params.needsWorkTable = true;
      if (hasCarParking) params.hasCarParking = true;
      if (isPetFriendly) params.isPetFriendly = true;

      const res = await apiClient.get<NearbyShopsResponse>("/shops/nearby", {
        params,
      });
      const list = res.data.items || [];
      setShops(list);

      if (list.length > 0) {
        const focusId = route.params?.focusShopId;
        const found = focusId ? list.find((s) => s.id === focusId) : null;
        setSelectedShop(
          (prev) =>
            found || (prev && list.find((s) => s.id === prev.id)) || list[0],
        );
      } else {
        setSelectedShop(null);
      }
    } catch {
      // Keep the current results if the request fails.
    }
  }, [
    userCoords.lat,
    userCoords.lng,
    keyword,
    activeStyle,
    openNow,
    needsWorkTable,
    hasCarParking,
    isPetFriendly,
    route.params?.focusShopId,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMapShops();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchMapShops]);

  useEffect(() => {
    if (route.params?.focusLat && route.params?.focusLng && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: route.params.focusLat,
          longitude: route.params.focusLng,
          latitudeDelta: 0.018,
          longitudeDelta: 0.018,
        },
        450,
      );
    }
  }, [route.params?.focusLat, route.params?.focusLng]);

  const handleSelectMarker = (shop: NearbyShopItem) => {
    setSelectedShop(shop);
    apiClient
      .post(`/shops/${shop.id}/interactions`, {
        interactionType: "VIEW_MARKER",
        userLat: userCoords.lat,
        userLng: userCoords.lng,
      })
      .catch(() => {});
  };

  const handleCopyWifi = async (wifiPass: string | null) => {
    const textToCopy = wifiPass || "freewifi";
    await Clipboard.setStringAsync(textToCopy);
    Alert.alert(
      "Đã sao chép Pass Wifi",
      `Mật khẩu "${textToCopy}" đã được lưu vào bộ nhớ tạm!`,
    );
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={INITIAL_HANOI_REGION}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {shops.map((shop) => {
          const isSelected = selectedShop?.id === shop.id;
          const styleMeta = getStyleMeta(shop.primaryStyleCode);
          return (
            <Marker
              key={shop.id}
              coordinate={{
                latitude: shop.latitude,
                longitude: shop.longitude,
              }}
              onPress={() => handleSelectMarker(shop)}
              tracksViewChanges={false}
            >
              <View style={styles.markerWrapper}>
                <View
                  style={[
                    styles.markerPill,
                    { backgroundColor: shop.markerColor || styleMeta.color },
                    isSelected && styles.markerPillSelected,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={styleMeta.iconName}
                    size={12}
                    color={COLORS.white}
                  />
                  <Text style={styles.markerPillText}>
                    {shop.experienceScore.toFixed(1)}
                  </Text>
                  <Ionicons name="star" size={10} color="#FDE68A" />
                </View>
                <View style={styles.markerLabelBox}>
                  <Text style={styles.markerLabelText} numberOfLines={1}>
                    {shop.name}
                  </Text>
                </View>
              </View>
            </Marker>
          );
        })}
      </MapView>

      <View style={[styles.topOverlay, { paddingTop: insets.top + 8 }]}>
        <View style={[styles.searchBox, { maxWidth: contentMaxWidth }]}>
          <Ionicons
            name="search-outline"
            size={rf(17)}
            color={COLORS.textMuted}
          />
          <TextInput
            style={[styles.searchInput, { fontSize: rf(13) }]}
            placeholder="Tìm quán, phố, Matcha, Cold Brew..."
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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollRow}
        >
          <TouchableOpacity
            style={[styles.filterChip, openNow && styles.filterChipActive]}
            onPress={() => setOpenNow(!openNow)}
          >
            <Ionicons
              name="time-outline"
              size={rf(13)}
              color={openNow ? COLORS.white : COLORS.success}
            />
            <Text
              style={[
                styles.filterChipText,
                openNow && styles.filterChipTextActive,
              ]}
            >
              Đang mở cửa
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              needsWorkTable && styles.filterChipActive,
            ]}
            onPress={() => setNeedsWorkTable(!needsWorkTable)}
          >
            <MaterialCommunityIcons
              name="laptop"
              size={rf(13)}
              color={needsWorkTable ? COLORS.white : COLORS.primary}
            />
            <Text
              style={[
                styles.filterChipText,
                needsWorkTable && styles.filterChipTextActive,
              ]}
            >
              Bàn cao & Nhiều ổ điện
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              hasCarParking && styles.filterChipActive,
            ]}
            onPress={() => setHasCarParking(!hasCarParking)}
          >
            <Ionicons
              name="car-outline"
              size={rf(14)}
              color={hasCarParking ? COLORS.white : COLORS.primary}
            />
            <Text
              style={[
                styles.filterChipText,
                hasCarParking && styles.filterChipTextActive,
              ]}
            >
              Đỗ ô tô
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              isPetFriendly && styles.filterChipActive,
            ]}
            onPress={() => setIsPetFriendly(!isPetFriendly)}
          >
            <Ionicons
              name="paw-outline"
              size={rf(13)}
              color={isPetFriendly ? COLORS.white : COLORS.primary}
            />
            <Text
              style={[
                styles.filterChipText,
                isPetFriendly && styles.filterChipTextActive,
              ]}
            >
              Pet-friendly
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollRow}
        >
          {STYLE_TAGS_META.map((tag) => {
            const active = activeStyle === tag.code;
            return (
              <TouchableOpacity
                key={tag.code}
                style={[
                  styles.styleMiniChip,
                  active && {
                    backgroundColor: tag.color,
                    borderColor: tag.color,
                  },
                ]}
                onPress={() => setActiveStyle(tag.code)}
              >
                <MaterialCommunityIcons
                  name={tag.iconName}
                  size={rf(13)}
                  color={active ? COLORS.white : tag.color}
                />
                <Text
                  style={[
                    styles.styleMiniChipText,
                    active && { color: COLORS.white },
                  ]}
                >
                  {tag.nameVi}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {selectedShop && (
        <View style={styles.bottomCardWrapper}>
          <View style={[styles.bottomCard, { maxWidth: contentMaxWidth }]}>
            <View style={styles.bottomCardHeader}>
              <View style={{ flex: 1 }}>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <Text
                    style={[styles.bottomShopName, { fontSize: rf(16) }]}
                    numberOfLines={1}
                  >
                    {selectedShop.name}
                  </Text>
                  <View style={styles.statusInlineRow}>
                    <Ionicons
                      name={
                        selectedShop.isOpenNow
                          ? "checkmark-circle"
                          : "close-circle"
                      }
                      size={rf(12)}
                      color={
                        selectedShop.isOpenNow ? COLORS.success : COLORS.danger
                      }
                    />
                    <Text
                      style={{
                        fontSize: rf(11),
                        fontWeight: "700",
                        color: selectedShop.isOpenNow
                          ? COLORS.success
                          : COLORS.danger,
                      }}
                    >
                      {selectedShop.isOpenNow ? "Mở cửa" : "Đóng cửa"}
                    </Text>
                  </View>
                </View>
                <View style={styles.addrInlineRow}>
                  <Ionicons
                    name="location-outline"
                    size={rf(13)}
                    color={COLORS.textMuted}
                  />
                  <Text
                    style={[styles.bottomShopAddr, { fontSize: rf(12) }]}
                    numberOfLines={1}
                  >
                    {selectedShop.addressLine}, {selectedShop.district} • Cách{" "}
                    {(selectedShop.distanceMeters / 1000).toFixed(1)} km
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.bookmarkIconBtn}
                onPress={() => toggleBookmark(selectedShop.id)}
              >
                <Ionicons
                  name={
                    bookmarkedShopIds.includes(selectedShop.id)
                      ? "heart"
                      : "heart-outline"
                  }
                  size={rf(19)}
                  color={
                    bookmarkedShopIds.includes(selectedShop.id)
                      ? COLORS.danger
                      : COLORS.textMuted
                  }
                />
              </TouchableOpacity>
            </View>

            <View style={styles.pillarStrip}>
              <View style={styles.pillarBox}>
                <MaterialCommunityIcons
                  name="coffee-outline"
                  size={rf(13)}
                  color={COLORS.primary}
                />
                <Text style={styles.pillarBoxText}>
                  Đồ uống: {selectedShop.drinkScore}
                </Text>
              </View>
              <View style={styles.pillarBox}>
                <Ionicons
                  name="happy-outline"
                  size={rf(13)}
                  color={COLORS.success}
                />
                <Text style={styles.pillarBoxText}>
                  Phục vụ: {selectedShop.serviceScore}
                </Text>
              </View>
              <View style={styles.pillarBox}>
                <Ionicons name="leaf-outline" size={rf(13)} color="#2563EB" />
                <Text style={styles.pillarBoxText}>
                  Không gian: {selectedShop.spaceScore}
                </Text>
              </View>
            </View>

            <Text
              style={[styles.bottomSummary, { fontSize: rf(12) }]}
              numberOfLines={2}
            >
              {selectedShop.shortSummary}
            </Text>

            <View style={styles.bottomButtonsRow}>
              <TouchableOpacity
                style={styles.wifiCopyBtn}
                onPress={() => handleCopyWifi(selectedShop.wifiPassword)}
              >
                <Ionicons name="wifi" size={rf(14)} color={COLORS.primary} />
                <Text
                  style={[styles.wifiCopyText, { fontSize: rf(11) }]}
                  numberOfLines={1}
                >
                  Wifi: {selectedShop.wifiPassword || "Free"}
                </Text>
                <Ionicons
                  name="copy-outline"
                  size={rf(13)}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.openDetailBtn}
                onPress={() =>
                  navigation.navigate("ShopDetail", {
                    slug: selectedShop.slug,
                    shopId: selectedShop.id,
                  })
                }
              >
                <Text style={[styles.openDetailBtnText, { fontSize: rf(12) }]}>
                  Đọc Markdown & Menu
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={rf(14)}
                  color={COLORS.white}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 8,
  },
  searchBox: {
    width: "92%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textMain,
    paddingVertical: 0,
  },
  filterScrollRow: {
    paddingHorizontal: 16,
    gap: 6,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  filterChipTextActive: {
    color: COLORS.white,
  },
  styleMiniChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.94)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  styleMiniChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  markerWrapper: {
    alignItems: "center",
  },
  markerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  markerPillSelected: {
    borderColor: "#FBBF24",
    transform: [{ scale: 1.12 }],
  },
  markerPillText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 11,
  },
  markerLabelBox: {
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
    maxWidth: 115,
  },
  markerLabelText: {
    fontSize: 9,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  bottomCardWrapper: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    alignItems: "center",
  },
  bottomCard: {
    width: "100%",
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  bottomCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  bottomShopName: {
    fontWeight: "800",
    color: COLORS.textMain,
  },
  statusInlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  addrInlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  bottomShopAddr: {
    color: COLORS.textMuted,
    flex: 1,
  },
  bookmarkIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  pillarStrip: {
    flexDirection: "row",
    gap: 6,
  },
  pillarBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingVertical: 5,
    borderRadius: 8,
  },
  pillarBoxText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  bottomSummary: {
    color: COLORS.textMain,
    lineHeight: 17,
  },
  bottomButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  wifiCopyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  wifiCopyText: {
    fontWeight: "700",
    color: COLORS.textMain,
    flexShrink: 1,
  },
  openDetailBtn: {
    flex: 1.25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  openDetailBtnText: {
    fontWeight: "700",
    color: COLORS.white,
  },
});

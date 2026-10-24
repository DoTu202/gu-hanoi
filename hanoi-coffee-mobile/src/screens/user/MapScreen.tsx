import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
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
import { getShopCoverImage } from "../../theme/shopImages";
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
  const [searchCenter, setSearchCenter] = useState<{
    lat: number;
    lng: number;
  }>({
    lat: 21.0285,
    lng: 105.8542,
  });
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: 21.0285,
    lng: 105.8542,
  });
  const [currentDelta, setCurrentDelta] = useState<number>(
    INITIAL_HANOI_REGION.latitudeDelta,
  );
  const [showSearchAreaBtn, setShowSearchAreaBtn] = useState<boolean>(false);
  const [loadingMap, setLoadingMap] = useState<boolean>(false);

  const [shops, setShops] = useState<NearbyShopItem[]>([]);
  const [selectedShop, setSelectedShop] = useState<NearbyShopItem | null>(null);

  const [keyword, setKeyword] = useState<string>("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [openNow, setOpenNow] = useState<boolean>(false);
  const [needsWorkTable, setNeedsWorkTable] = useState<boolean>(false);
  const [hasCarParking, setHasCarParking] = useState<boolean>(false);
  const [isPetFriendly, setIsPetFriendly] = useState<boolean>(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (openNow) count += 1;
    if (needsWorkTable) count += 1;
    if (hasCarParking) count += 1;
    if (isPetFriendly) count += 1;
    return count;
  }, [openNow, needsWorkTable, hasCarParking, isPetFriendly]);

  const selectedShopIndex = useMemo(() => {
    if (!selectedShop) return -1;
    return shops.findIndex((s) => s.id === selectedShop.id);
  }, [shops, selectedShop]);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          const coords = {
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
          };
          setUserCoords(coords);
          setSearchCenter(coords);
        }
      } catch {
        // Keep the Hanoi fallback when location is unavailable.
      }
    })();
  }, []);

  const animateCameraToShop = useCallback(
    (shop: NearbyShopItem, delta?: number) => {
      if (!mapRef.current) return;
      const targetDelta = delta ?? Math.min(currentDelta, 0.022);
      mapRef.current.animateToRegion(
        {
          latitude: shop.latitude,
          longitude: shop.longitude,
          latitudeDelta: targetDelta,
          longitudeDelta: targetDelta,
        },
        380,
      );
    },
    [currentDelta],
  );

  const fetchMapShops = useCallback(async () => {
    setLoadingMap(true);
    try {
      const params: Record<string, any> = {
        lat: searchCenter.lat,
        lng: searchCenter.lng,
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
      setShowSearchAreaBtn(false);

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
    } finally {
      setLoadingMap(false);
    }
  }, [
    searchCenter.lat,
    searchCenter.lng,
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

  const handleRegionChangeComplete = (region: Region) => {
    setCurrentDelta(region.latitudeDelta);
    setMapCenter({ lat: region.latitude, lng: region.longitude });

    const distDeg = Math.hypot(
      region.latitude - searchCenter.lat,
      region.longitude - searchCenter.lng,
    );
    if (distDeg > 0.012) {
      setShowSearchAreaBtn(true);
    }
  };

  const handleSearchThisArea = () => {
    setSearchCenter(mapCenter);
    setShowSearchAreaBtn(false);
  };

  const handleSelectMarker = (shop: NearbyShopItem) => {
    setSelectedShop(shop);
    animateCameraToShop(shop);
    apiClient
      .post(`/shops/${shop.id}/interactions`, {
        interactionType: "VIEW_MARKER",
        userLat: userCoords.lat,
        userLng: userCoords.lng,
      })
      .catch(() => {});
  };

  const handleStepShop = (direction: -1 | 1) => {
    if (shops.length === 0) return;
    const currentIndex = selectedShopIndex >= 0 ? selectedShopIndex : 0;
    const nextIndex = (currentIndex + direction + shops.length) % shops.length;
    const nextShop = shops[nextIndex];
    if (nextShop) {
      handleSelectMarker(nextShop);
    }
  };

  const handleCenterMyLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const coords = {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
        };
        setUserCoords(coords);
        setSearchCenter(coords);
        mapRef.current?.animateToRegion(
          {
            latitude: coords.lat,
            longitude: coords.lng,
            latitudeDelta: 0.024,
            longitudeDelta: 0.024,
          },
          400,
        );
        return;
      }
    } catch {
      // Fallback to stored userCoords
    }
    mapRef.current?.animateToRegion(
      {
        latitude: userCoords.lat,
        longitude: userCoords.lng,
        latitudeDelta: 0.028,
        longitudeDelta: 0.028,
      },
      400,
    );
  };

  const handleResetHanoiOverview = () => {
    setSearchCenter({
      lat: INITIAL_HANOI_REGION.latitude,
      lng: INITIAL_HANOI_REGION.longitude,
    });
    mapRef.current?.animateToRegion(INITIAL_HANOI_REGION, 450);
  };

  const handleClearAllFilters = () => {
    setOpenNow(false);
    setNeedsWorkTable(false);
    setHasCarParking(false);
    setIsPetFriendly(false);
    setActiveStyle("ALL");
    setKeyword("");
  };

  const handleCopyWifi = async (wifiPass: string | null) => {
    const textToCopy = wifiPass || "freewifi";
    await Clipboard.setStringAsync(textToCopy);
    Alert.alert(
      "Đã sao chép Pass Wifi",
      `Mật khẩu "${textToCopy}" đã được lưu vào bộ nhớ tạm!`,
    );
  };

  const openGoogleMapsDirections = async (shop: NearbyShopItem) => {
    const dest = `${shop.latitude},${shop.longitude}`;
    const googleAppUrl =
      Platform.OS === "ios"
        ? `comgooglemaps://?daddr=${dest}&directionsmode=driving`
        : `google.navigation:q=${dest}`;
    const googleWebUrl = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;

    try {
      const canOpenApp = await Linking.canOpenURL(googleAppUrl);
      if (canOpenApp) {
        await Linking.openURL(googleAppUrl);
      } else {
        await Linking.openURL(googleWebUrl);
      }
    } catch {
      await Linking.openURL(googleWebUrl).catch(() => {});
    }
  };

  const openAppleMapsDirections = async (shop: NearbyShopItem) => {
    const encodedName = encodeURIComponent(
      `${shop.name}, ${shop.addressLine}, ${shop.district}, Hà Nội`,
    );
    const appleMapsUrl = `http://maps.apple.com/?daddr=${shop.latitude},${shop.longitude}&q=${encodedName}&dirflg=d`;
    try {
      await Linking.openURL(appleMapsUrl);
    } catch {
      await openGoogleMapsDirections(shop);
    }
  };

  const handleOpenDirections = (shop: NearbyShopItem) => {
    apiClient
      .post(`/shops/${shop.id}/interactions`, {
        interactionType: "GET_DIRECTIONS",
        userLat: userCoords.lat,
        userLng: userCoords.lng,
      })
      .catch(() => {});

    if (Platform.OS === "ios") {
      Alert.alert(
        `Chỉ đường tới ${shop.name}`,
        `${shop.addressLine}, Quận ${shop.district} • Cách ${(shop.distanceMeters / 1000).toFixed(1)} km`,
        [
          {
            text: "Mở bằng Google Maps",
            onPress: () => openGoogleMapsDirections(shop),
          },
          {
            text: "Mở bằng Apple Maps",
            onPress: () => openAppleMapsDirections(shop),
          },
          {
            text: "Huỷ",
            style: "cancel",
          },
        ],
      );
    } else {
      openGoogleMapsDirections(shop);
    }
  };

  const isZoomedIn = currentDelta <= 0.026;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={INITIAL_HANOI_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        onRegionChangeComplete={handleRegionChangeComplete}
      >
        {shops.map((shop) => {
          const isSelected = selectedShop?.id === shop.id;
          const styleMeta = getStyleMeta(shop.primaryStyleCode);
          const markerTint = isSelected
            ? COLORS.accent
            : shop.markerColor || styleMeta.color;
          const showLabel = isSelected || isZoomedIn;

          return (
            <Marker
              key={shop.id}
              coordinate={{
                latitude: shop.latitude,
                longitude: shop.longitude,
              }}
              pinColor={markerTint}
              zIndex={isSelected ? 99 : 1}
              onPress={() => handleSelectMarker(shop)}
            >
              <View collapsable={false} style={styles.markerWrapper}>
                <View
                  style={[
                    styles.markerPill,
                    { backgroundColor: markerTint },
                    isSelected && styles.markerPillSelected,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={styleMeta.iconName}
                    size={isSelected ? 13 : 11}
                    color={COLORS.white}
                  />
                  <Text style={styles.markerPillText}>
                    {shop.experienceScore.toFixed(1)}
                  </Text>
                  <Ionicons name="star" size={9} color="#FDE68A" />
                </View>
                {showLabel && (
                  <View
                    style={[
                      styles.markerLabelBox,
                      isSelected && styles.markerLabelBoxSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.markerLabelText,
                        isSelected && { color: COLORS.white },
                      ]}
                      numberOfLines={1}
                    >
                      {shop.name}
                    </Text>
                  </View>
                )}
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* Top Search & Compact Filter Overlay */}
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
          <View style={styles.shopCountBadge}>
            {loadingMap ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Text style={styles.shopCountBadgeText}>{shops.length} quán</Text>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterToggleBtn,
              (showFilters || activeFilterCount > 0) &&
                styles.filterToggleBtnActive,
            ]}
            onPress={() => setShowFilters((prev) => !prev)}
          >
            <Ionicons
              name="options-outline"
              size={rf(16)}
              color={
                showFilters || activeFilterCount > 0
                  ? COLORS.white
                  : COLORS.primary
              }
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterCountDot}>
                <Text style={styles.filterCountDotText}>
                  {activeFilterCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Single Compact Style Tag Strip */}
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

        {/* Collapsible Amenity Filter Row */}
        {showFilters && (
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

            {(activeFilterCount > 0 || activeStyle !== "ALL" || keyword) && (
              <TouchableOpacity
                style={styles.resetFilterChip}
                onPress={handleClearAllFilters}
              >
                <Ionicons
                  name="refresh-outline"
                  size={rf(13)}
                  color={COLORS.danger}
                />
                <Text style={styles.resetFilterChipText}>Xóa lọc</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        )}

        {/* Search This Area Button when map is panned */}
        {showSearchAreaBtn && (
          <TouchableOpacity
            style={styles.searchAreaBtn}
            onPress={handleSearchThisArea}
            activeOpacity={0.9}
          >
            <Ionicons name="compass-outline" size={15} color={COLORS.white} />
            <Text style={styles.searchAreaBtnText}>
              Tìm quán tại khu vực này
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Right-Side Floating Map Controls (My Location, Fit Hanoi, Reopen Card) */}
      <View
        style={[
          styles.fabColumn,
          { bottom: selectedShop ? 236 : 24 },
        ]}
      >
        {!selectedShop && shops.length > 0 && (
          <TouchableOpacity
            style={[styles.mapFabBtn, { backgroundColor: COLORS.primary }]}
            onPress={() => handleSelectMarker(shops[0])}
          >
            <MaterialCommunityIcons
              name="storefront-outline"
              size={20}
              color={COLORS.white}
            />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.mapFabBtn}
          onPress={handleResetHanoiOverview}
        >
          <Ionicons name="scan-outline" size={19} color={COLORS.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.mapFabBtn}
          onPress={handleCenterMyLocation}
        >
          <Ionicons name="locate" size={20} color={COLORS.accent} />
        </TouchableOpacity>
      </View>

      {/* Bottom Shop Info Card */}
      {selectedShop && (
        <View style={styles.bottomCardWrapper}>
          <View style={[styles.bottomCard, { maxWidth: contentMaxWidth }]}>
            {/* Card Top Bar: Prev / Counter / Next + Style Badge + Bookmark + Close */}
            <View style={styles.cardTopNavRow}>
              <View style={styles.stepperPill}>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => handleStepShop(-1)}
                >
                  <Ionicons
                    name="chevron-back"
                    size={14}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>
                <Text style={styles.stepperCounterText}>
                  {selectedShopIndex >= 0 ? selectedShopIndex + 1 : 1} /{" "}
                  {shops.length}
                </Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => handleStepShop(1)}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.cardStyleTagPill}>
                <MaterialCommunityIcons
                  name={getStyleMeta(selectedShop.primaryStyleCode).iconName}
                  size={12}
                  color={getStyleMeta(selectedShop.primaryStyleCode).color}
                />
                <Text
                  style={[
                    styles.cardStyleTagText,
                    {
                      color: getStyleMeta(selectedShop.primaryStyleCode).color,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {getStyleMeta(selectedShop.primaryStyleCode).nameVi}
                </Text>
              </View>

              <View style={styles.cardTopRightBtns}>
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
                    size={rf(16)}
                    color={
                      bookmarkedShopIds.includes(selectedShop.id)
                        ? COLORS.danger
                        : COLORS.textMuted
                    }
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.bookmarkIconBtn}
                  onPress={() => setSelectedShop(null)}
                >
                  <Ionicons
                    name="close"
                    size={rf(16)}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Card Body: Left Image + Right Info */}
            <View style={styles.bottomCardBodyRow}>
              <TouchableOpacity
                activeOpacity={0.9}
                style={styles.sideImageContainer}
                onPress={() =>
                  navigation.navigate("ShopDetail", {
                    slug: selectedShop.slug,
                    shopId: selectedShop.id,
                  })
                }
              >
                <Image
                  source={{
                    uri: getShopCoverImage(
                      selectedShop.slug,
                      selectedShop.coverImageUrl,
                      selectedShop.primaryStyleCode,
                    ),
                  }}
                  style={styles.sideShopImage}
                  resizeMode="cover"
                />
                <View style={styles.imageScoreOverlay}>
                  <Ionicons name="star" size={11} color="#FBBF24" />
                  <Text style={styles.imageScoreText}>
                    {selectedShop.experienceScore.toFixed(1)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.imageStatusBadge,
                    {
                      backgroundColor: selectedShop.isOpenNow
                        ? "rgba(5, 150, 105, 0.92)"
                        : "rgba(220, 38, 38, 0.92)",
                    },
                  ]}
                >
                  <View style={styles.statusDot} />
                  <Text style={styles.imageStatusText}>
                    {selectedShop.isOpenNow ? "Đang mở" : "Đóng cửa"}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={styles.sideInfoContent}>
                <View>
                  <Text
                    style={[styles.bottomShopName, { fontSize: rf(15) }]}
                    numberOfLines={1}
                  >
                    {selectedShop.name}
                  </Text>
                  <View style={styles.addrInlineRow}>
                    <Ionicons
                      name="location-outline"
                      size={rf(12)}
                      color={COLORS.accent}
                    />
                    <Text
                      style={[styles.bottomShopAddr, { fontSize: rf(11) }]}
                      numberOfLines={1}
                    >
                      {selectedShop.addressLine}, {selectedShop.district} •{" "}
                      {(selectedShop.distanceMeters / 1000).toFixed(1)} km
                    </Text>
                  </View>
                </View>

                <View style={styles.pillarStrip}>
                  <View style={styles.pillarBox}>
                    <MaterialCommunityIcons
                      name="coffee-outline"
                      size={rf(12)}
                      color={COLORS.primary}
                    />
                    <Text style={styles.pillarBoxText}>
                      {selectedShop.drinkScore}
                    </Text>
                  </View>
                  <View style={styles.pillarBox}>
                    <Ionicons
                      name="happy-outline"
                      size={rf(12)}
                      color={COLORS.success}
                    />
                    <Text style={styles.pillarBoxText}>
                      {selectedShop.serviceScore}
                    </Text>
                  </View>
                  <View style={styles.pillarBox}>
                    <Ionicons
                      name="leaf-outline"
                      size={rf(12)}
                      color="#2563EB"
                    />
                    <Text style={styles.pillarBoxText}>
                      {selectedShop.spaceScore}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[styles.bottomSummary, { fontSize: rf(11.5) }]}
                  numberOfLines={2}
                >
                  {selectedShop.shortSummary}
                </Text>
              </View>
            </View>

            {/* Bottom Actions: Wifi Copy | Directions | Shop Detail */}
            <View style={styles.bottomButtonsRow}>
              <TouchableOpacity
                style={styles.wifiCopyBtn}
                onPress={() => handleCopyWifi(selectedShop.wifiPassword)}
              >
                <Ionicons name="wifi" size={rf(13)} color={COLORS.primary} />
                <Text
                  style={[styles.wifiCopyText, { fontSize: rf(11) }]}
                  numberOfLines={1}
                >
                  {selectedShop.wifiPassword || "Free"}
                </Text>
                <Ionicons
                  name="copy-outline"
                  size={rf(11)}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.directionsBtn}
                onPress={() => handleOpenDirections(selectedShop)}
              >
                <Ionicons
                  name="navigate-outline"
                  size={rf(13)}
                  color={COLORS.accent}
                />
                <Text style={[styles.directionsBtnText, { fontSize: rf(11.5) }]}>
                  Chỉ đường
                </Text>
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
                <Text style={[styles.openDetailBtnText, { fontSize: rf(11.5) }]}>
                  Chi tiết
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={rf(13)}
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
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 7,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textMain,
    paddingVertical: 4,
  },
  shopCountBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    minWidth: 48,
    alignItems: "center",
  },
  shopCountBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.primary,
  },
  filterToggleBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  filterToggleBtnActive: {
    backgroundColor: COLORS.primary,
  },
  filterCountDot: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  filterCountDotText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: "800",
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
  resetFilterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  resetFilterChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.danger,
  },
  styleMiniChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.95)",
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
  searchAreaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  searchAreaBtnText: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: "800",
  },
  fabColumn: {
    position: "absolute",
    right: 14,
    gap: 10,
    alignItems: "center",
  },
  mapFabBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  markerWrapper: {
    alignItems: "center",
    backgroundColor: "transparent",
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
    backgroundColor: "rgba(255,255,255,0.96)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
    maxWidth: 120,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  markerLabelBoxSelected: {
    backgroundColor: COLORS.textMain,
    borderColor: COLORS.textMain,
  },
  markerLabelText: {
    fontSize: 9.5,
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
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  cardTopNavRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stepperPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.subtle,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 4,
  },
  stepperBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperCounterText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.primary,
    paddingHorizontal: 4,
  },
  cardStyleTagPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  cardStyleTagText: {
    fontSize: 10.5,
    fontWeight: "800",
    flexShrink: 1,
  },
  cardTopRightBtns: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  bottomCardBodyRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "stretch",
  },
  sideImageContainer: {
    width: 106,
    height: 112,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: COLORS.subtle,
    position: "relative",
  },
  sideShopImage: {
    width: "100%",
    height: "100%",
  },
  imageScoreOverlay: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(35, 24, 16, 0.84)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
  },
  imageScoreText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },
  imageStatusBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.white,
  },
  imageStatusText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "700",
  },
  sideInfoContent: {
    flex: 1,
    justifyContent: "space-between",
    gap: 5,
  },
  bottomShopName: {
    fontWeight: "800",
    color: COLORS.textMain,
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
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  pillarStrip: {
    flexDirection: "row",
    gap: 5,
  },
  pillarBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    backgroundColor: COLORS.subtle,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillarBoxText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  bottomSummary: {
    color: COLORS.textMain,
    lineHeight: 16,
  },
  bottomButtonsRow: {
    flexDirection: "row",
    gap: 7,
  },
  wifiCopyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  wifiCopyText: {
    fontWeight: "700",
    color: COLORS.textMain,
    flexShrink: 1,
  },
  directionsBtn: {
    flex: 0.95,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FDBA74",
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  directionsBtnText: {
    fontWeight: "800",
    color: COLORS.accent,
  },
  openDetailBtn: {
    flex: 1.05,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  openDetailBtnText: {
    fontWeight: "700",
    color: COLORS.white,
  },
});

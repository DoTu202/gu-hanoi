import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Region } from "react-native-maps";
import { RouteProp, useRoute } from "@react-navigation/native";
import { shopsApi } from "../../api/endpoints";
import {
  MapFabColumn,
  MapSearchOverlay,
  SELECTED_SHOP_CARD_OFFSET,
  SelectedShopCard,
  ShopMarker,
} from "../../components/map";
import {
  useCopyToClipboard,
  useCurrentLocation,
  useMapShops,
  useShopNavigation,
} from "../../hooks";
import { UserTabParamList } from "../../navigation/types";
import { NearbyShopItem } from "../../types/api.types";
import { DEFAULT_HANOI_CENTER, LatLng, resolveSearchCenter } from "../../utils/location";
import { openDirectionsToShop } from "../../utils/mapDirections";

const INITIAL_HANOI_REGION: Region = {
  latitude: DEFAULT_HANOI_CENTER.lat,
  longitude: DEFAULT_HANOI_CENTER.lng,
  latitudeDelta: 0.055,
  longitudeDelta: 0.055,
};
/** Mức zoom (latitudeDelta) từ đó trở xuống thì hiện nhãn tên trên các marker trong khung nhìn. */
const LABEL_ZOOM_THRESHOLD = 0.026;

/**
 * Quán có nằm trong khung nhìn hiện tại không. Chỉ marker trong khung mới hiện nhãn: bật nhãn
 * cho cả 95 marker cùng lúc khiến native chụp lại mọi marker và bản đồ đứng hình.
 */
function isInRegion(shop: NearbyShopItem, region: Region): boolean {
  return (
    Math.abs(shop.latitude - region.latitude) <= region.latitudeDelta / 2 &&
    Math.abs(shop.longitude - region.longitude) <= region.longitudeDelta / 2
  );
}
/** Kéo bản đồ lệch khỏi tâm tìm kiếm quá ngưỡng này (độ) thì gợi ý "Tìm tại khu vực này". */
const SEARCH_AREA_THRESHOLD_DEG = 0.012;

export const MapScreen: React.FC = () => {
  const route = useRoute<RouteProp<UserTabParamList, "UserMap">>();
  const { openShop } = useShopNavigation();
  const { copy } = useCopyToClipboard();
  const { coords: userCoords, locate } = useCurrentLocation({ requestOnMount: false });
  const map = useMapShops(route.params?.focusShopId);
  const { setSearchCenter, setSelectedShop } = map;

  const mapRef = useRef<MapView | null>(null);
  const [region, setRegion] = useState<Region>(INITIAL_HANOI_REGION);
  const currentDelta = region.latitudeDelta;
  const [showSearchAreaBtn, setShowSearchAreaBtn] = useState<boolean>(false);

  // Ref cho giá trị đổi liên tục (zoom, GPS) để `handleSelectShop` giữ identity ổn định
  // và không phá `React.memo` của mọi marker mỗi lần zoom.
  const currentDeltaRef = useRef(currentDelta);
  const userCoordsRef = useRef(userCoords);
  useEffect(() => {
    currentDeltaRef.current = currentDelta;
    userCoordsRef.current = userCoords;
  }, [currentDelta, userCoords]);

  const animateTo = useCallback((center: LatLng, delta: number, duration = 400) => {
    mapRef.current?.animateToRegion(
      { latitude: center.lat, longitude: center.lng, latitudeDelta: delta, longitudeDelta: delta },
      duration
    );
  }, []);

  // Mở từ Trang chủ với một quán cụ thể: bay camera tới quán đó.
  const focusLat = route.params?.focusLat;
  const focusLng = route.params?.focusLng;
  const hasFocusShopRef = useRef(Boolean(focusLat && focusLng));
  hasFocusShopRef.current = Boolean(focusLat && focusLng);

  // Lấy GPS khi mở màn: nếu đang ở Hà Nội thì tìm quán quanh vị trí thật và đưa camera tới đó
  // (trừ khi đang mở để xem một quán cụ thể). Ở ngoài Hà Nội thì giữ toàn cảnh Hà Nội.
  useEffect(() => {
    locate().then((coords) => {
      const center = resolveSearchCenter(coords);
      if (!center.isDeviceLocation) return;
      setSearchCenter(center);
      if (coords && !hasFocusShopRef.current) animateTo(coords, 0.024, 600);
    });
  }, [locate, setSearchCenter, animateTo]);
  useEffect(() => {
    if (focusLat && focusLng) animateTo({ lat: focusLat, lng: focusLng }, 0.018, 450);
  }, [focusLat, focusLng, animateTo]);

  const handleSelectShop = useCallback(
    (shop: NearbyShopItem) => {
      setSelectedShop(shop);
      animateTo(
        { lat: shop.latitude, lng: shop.longitude },
        Math.min(currentDeltaRef.current, 0.022),
        380
      );
      shopsApi.trackInteraction(shop.id, "VIEW_MARKER", {
        userLat: userCoordsRef.current.lat,
        userLng: userCoordsRef.current.lng,
      });
    },
    [setSelectedShop, animateTo]
  );

  const handleRegionChangeComplete = (next: Region) => {
    setRegion(next);
    const distDeg = Math.hypot(
      next.latitude - map.searchCenter.lat,
      next.longitude - map.searchCenter.lng
    );
    if (distDeg > SEARCH_AREA_THRESHOLD_DEG) setShowSearchAreaBtn(true);
  };

  const handleSearchThisArea = () => {
    setSearchCenter({ lat: region.latitude, lng: region.longitude });
    setShowSearchAreaBtn(false);
  };

  const handleStep = (direction: -1 | 1) => {
    const next = map.getSteppedShop(direction);
    if (next) handleSelectShop(next);
  };

  const handleCenterMyLocation = async () => {
    const coords = await locate();
    if (coords) {
      setSearchCenter(coords);
      setShowSearchAreaBtn(false);
      animateTo(coords, 0.024);
    } else {
      animateTo(userCoords, 0.028);
    }
  };

  const handleResetOverview = () => {
    setSearchCenter(DEFAULT_HANOI_CENTER);
    setShowSearchAreaBtn(false);
    mapRef.current?.animateToRegion(INITIAL_HANOI_REGION, 450);
  };

  const handleOpenDirections = (shop: NearbyShopItem) => {
    shopsApi.trackInteraction(shop.id, "GET_DIRECTIONS", {
      userLat: userCoords.lat,
      userLng: userCoords.lng,
    });
    openDirectionsToShop(shop);
  };

  const handleCopyWifi = (shop: NearbyShopItem) => {
    const pass = shop.wifiPassword || "freewifi";
    copy(pass, "Đã sao chép Pass Wifi", `Mật khẩu "${pass}" đã được lưu vào bộ nhớ tạm!`);
  };

  const isZoomedIn = currentDelta <= LABEL_ZOOM_THRESHOLD;
  const { selectedShop } = map;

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
        {map.shops.map((shop) => {
          const isSelected = selectedShop?.id === shop.id;
          return (
            <ShopMarker
              key={shop.id}
              shop={shop}
              isSelected={isSelected}
              showLabel={isSelected || (isZoomedIn && isInRegion(shop, region))}
              onPress={handleSelectShop}
            />
          );
        })}
      </MapView>

      <MapSearchOverlay
        keyword={map.keyword}
        onKeywordChange={map.setKeyword}
        resultCount={map.shops.length}
        loading={map.loading}
        activeStyle={map.activeStyle}
        onSelectStyle={map.setActiveStyle}
        amenities={map.amenities}
        activeAmenityCount={map.activeAmenityCount}
        onToggleAmenity={map.toggleAmenity}
        onClearFilters={map.clearFilters}
        showSearchAreaButton={showSearchAreaBtn}
        onSearchThisArea={handleSearchThisArea}
      />

      <MapFabColumn
        bottomOffset={selectedShop ? SELECTED_SHOP_CARD_OFFSET : 24}
        onReopenCard={
          !selectedShop && map.shops.length > 0
            ? () => handleSelectShop(map.shops[0])
            : undefined
        }
        onResetOverview={handleResetOverview}
        onCenterMyLocation={handleCenterMyLocation}
      />

      {selectedShop ? (
        <SelectedShopCard
          shop={selectedShop}
          position={map.selectedIndex >= 0 ? map.selectedIndex + 1 : 1}
          total={map.shops.length}
          onStep={handleStep}
          onClose={() => setSelectedShop(null)}
          onOpenDetail={(shop) => openShop(shop.slug, shop.id)}
          onOpenDirections={handleOpenDirections}
          onCopyWifi={handleCopyWifi}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

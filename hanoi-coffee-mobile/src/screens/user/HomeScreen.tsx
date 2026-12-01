import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "../../components/ui/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { HomeHeader, HomeShopCard } from "../../components/user";
import { useAuth } from "../../context/AuthContext";
import { useNearbyShops, useResponsive } from "../../hooks";
import { UserTabNavigation } from "../../navigation/types";
import { COLORS } from "../../theme/theme";
import { NearbyShopItem } from "../../types/api.types";

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<UserTabNavigation>();
  const { user } = useAuth();
  const { numColumns, horizontalPadding } = useResponsive();
  const feed = useNearbyShops();
  const { setOnlyWorkTable, setActiveStyle } = feed;

  const handleOpenDetail = useCallback(
    (shop: NearbyShopItem) =>
      navigation.navigate("ShopDetail", { slug: shop.slug, shopId: shop.id }),
    [navigation]
  );
  const handleLocateOnMap = useCallback(
    (shop: NearbyShopItem) =>
      navigation.navigate("UserMap", {
        focusShopId: shop.id,
        focusLat: shop.latitude,
        focusLng: shop.longitude,
      }),
    [navigation]
  );
  const handleSelectStyle = useCallback(
    (styleCode: string) => {
      setOnlyWorkTable(false);
      setActiveStyle(styleCode);
    },
    [setOnlyWorkTable, setActiveStyle]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        key={`home-grid-${numColumns}`}
        data={feed.shops}
        numColumns={numColumns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: 28,
          gap: 20,
        }}
        refreshControl={
          <RefreshControl refreshing={feed.refreshing} onRefresh={feed.refreshRecommendations} />
        }
        ListHeaderComponent={
          <>
            <HomeHeader
              userName={user?.fullName}
              avatarUrl={user?.avatarUrl}
              keyword={feed.keyword}
              onKeywordChange={feed.setKeyword}
              activeStyle={feed.activeStyle}
              onlyWorkTable={feed.onlyWorkTable}
              onSelectStyle={handleSelectStyle}
              onApplyCollection={feed.applyCollectionPreset}
              resultCount={feed.shops.length}
              onResetFilters={feed.resetFilters}
              onOpenProfile={() => navigation.navigate("UserProfile")}
              onOpenMap={() => navigation.navigate("UserMap")}
              onOpenChat={() => navigation.navigate("UserChat")}
            />
            {feed.personalized ? (
              <View style={styles.personalizedBanner}>
                <Ionicons name="sparkles" size={14} color={COLORS.accent} />
                <Text style={styles.personalizedText}>
                  Đang ưu tiên những quán hợp Gu của bạn
                </Text>
              </View>
            ) : null}
            {!feed.nearDevice ? (
              <View style={styles.locationHint}>
                <Ionicons name="navigate-circle-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locationHintText}>
                  Khoảng cách đang tính từ Hồ Hoàn Kiếm. Bật quyền vị trí để xem quán gần bạn.
                </Text>
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            {feed.loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} />
            ) : (
              <Ionicons name="search-outline" size={32} color={COLORS.textMuted} />
            )}
            <Text style={styles.emptyText}>
              {feed.loading
                ? "Đang tải danh sách 75 quán cà phê Hà Nội..."
                : "Không tìm thấy quán nào khớp bộ lọc hiện tại."}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <HomeShopCard
            shop={item}
            onOpenDetail={handleOpenDetail}
            onLocateOnMap={handleLocateOnMap}
          />
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  personalizedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.brandSoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
  },
  locationHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  locationHintText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  personalizedText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
});

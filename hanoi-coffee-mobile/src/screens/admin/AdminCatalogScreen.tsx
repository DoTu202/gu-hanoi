import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { getApiErrorMessage } from "../../api/unwrap";
import { CatalogHeader, CatalogShopRow, CreateShopModal } from "../../components/admin";
import { ChipOption, ChipSelector } from "../../components/ui";
import { useAdminCatalog, useResponsive, useShopNavigation } from "../../hooks";
import { COLORS, HANOI_DISTRICTS } from "../../theme/theme";
import { AdminCatalogShopItem, AdminDirectCreateShopPayload } from "../../types/api.types";

const DISTRICT_FILTER_OPTIONS: ChipOption<string>[] = [
  { value: "ALL", label: "Tất cả Quận" },
  ...HANOI_DISTRICTS.map((dist) => ({ value: dist, label: dist })),
];

export const AdminCatalogScreen: React.FC = () => {
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const { openShop } = useShopNavigation();
  const catalog = useAdminCatalog();
  const [createModalVisible, setCreateModalVisible] = useState<boolean>(false);
  const { toggleShopStatus, directCreateShop } = catalog;

  const handleOpenShop = useCallback(
    (shop: AdminCatalogShopItem) => openShop(shop.slug),
    [openShop]
  );

  const handleToggleStatus = useCallback(
    async (shop: AdminCatalogShopItem) => {
      try {
        const { message } = await toggleShopStatus(shop);
        Alert.alert("Đã cập nhật trạng thái", message);
      } catch {
        Alert.alert("Lỗi", "Không thể cập nhật trạng thái quán.");
      }
    },
    [toggleShopStatus]
  );

  const handleCreateShop = async (payload: AdminDirectCreateShopPayload) => {
    try {
      const message = await directCreateShop(payload);
      setCreateModalVisible(false);
      Alert.alert("Đã xuất bản quán mới!", message);
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể tạo quán mới."));
      throw error;
    }
  };

  return (
    <View style={styles.safeArea}>
      <CatalogHeader
        totalCount={catalog.shops.length}
        publishedCount={catalog.publishedCount}
        closedCount={catalog.closedCount}
        verifiedOwnersCount={catalog.verifiedOwnersCount}
        statusFilter={catalog.statusFilter}
        onStatusFilterChange={catalog.setStatusFilter}
        searchQuery={catalog.searchQuery}
        onSearchQueryChange={catalog.setSearchQuery}
        onPressCreate={() => setCreateModalVisible(true)}
      />

      <View style={[styles.districtFilterWrap, { paddingHorizontal: horizontalPadding }]}>
        <ChipSelector
          options={DISTRICT_FILTER_OPTIONS}
          value={catalog.selectedDistrict}
          onChange={catalog.setSelectedDistrict}
          tone="primary"
          layout="scroll"
        />
      </View>

      {catalog.loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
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
              refreshing={catalog.refreshing}
              onRefresh={catalog.refreshCatalog}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 10 }}>
            {catalog.filteredShops.map((shop) => (
              <CatalogShopRow
                key={shop.id}
                shop={shop}
                toggling={catalog.togglingId === shop.id}
                onOpen={handleOpenShop}
                onToggleStatus={handleToggleStatus}
              />
            ))}
          </View>
        </ScrollView>
      )}

      <CreateShopModal
        visible={createModalVisible}
        submitting={catalog.creating}
        onClose={() => setCreateModalVisible(false)}
        onSubmit={handleCreateShop}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  districtFilterWrap: {
    paddingTop: 12,
    paddingBottom: 6,
  },
});

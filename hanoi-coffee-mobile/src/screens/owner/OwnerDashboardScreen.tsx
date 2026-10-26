import React, { useCallback, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  ClaimShopModal,
  LiveOperationsBentoGrid,
  OwnedShopHeroCard,
  OwnedShopSelector,
  SignatureMenuSection,
  UpdateOperationsModal,
  ShopInsightsCard,
} from "../../components/owner";
import {
  AppScreenHeader,
  EmptyStateCard,
  LoadingView,
  NotificationBell,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useMerchantShops, useResponsive, useShopNavigation } from "../../hooks";
import { COLORS } from "../../theme/theme";
import {
  AdminCatalogShopItem,
  OwnedShopItem,
  UpdateShopInfoPayload,
} from "../../types/api.types";

export const OwnerDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { rf, horizontalPadding, contentMaxWidth } = useResponsive();
  const { openShop } = useShopNavigation();
  const merchant = useMerchantShops();
  const { activeShop, searchCatalogForClaim } = merchant;

  const [editModalVisible, setEditModalVisible] = useState<boolean>(false);
  const [claimModalVisible, setClaimModalVisible] = useState<boolean>(false);

  const handleOpenEdit = useCallback(() => setEditModalVisible(true), []);
  const handleViewPublicDetail = useCallback(
    (shop: OwnedShopItem) => openShop(shop.slug),
    [openShop]
  );

  const handleOpenClaimModal = () => {
    setClaimModalVisible(true);
    searchCatalogForClaim("");
  };

  const handleSubmitShopUpdate = async (payload: UpdateShopInfoPayload) => {
    if (!activeShop) return;
    try {
      const message = await merchant.submitShopOperationsUpdate(activeShop.id, payload);
      setEditModalVisible(false);
      Alert.alert("Đã gửi phiếu cập nhật!", message);
    } catch (error) {
      Alert.alert(
        "Lỗi gửi phiếu",
        getApiErrorMessage(
          error,
          "Không thể gửi yêu cầu cập nhật. Vui lòng kiểm tra lại kết nối."
        )
      );
    }
  };

  const handleSubmitClaim = async (shop: AdminCatalogShopItem, proofNote: string) => {
    try {
      const message = await merchant.submitClaimExistingShop(shop.id, shop.name, proofNote);
      setClaimModalVisible(false);
      Alert.alert("Đã gửi yêu cầu Claim quán!", message);
    } catch (error) {
      Alert.alert(
        "Thông báo",
        getApiErrorMessage(error, "Không thể gửi yêu cầu Claim quán lúc này.")
      );
      throw error;
    }
  };

  if (merchant.loading) {
    return <LoadingView message="Đang tải không gian quản trị Chủ Quán..." />;
  }

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="MERCHANT STUDIO"
        kickerIcon="storefront-outline"
        title={user?.fullName || "Chủ Quán Gu Hà Nội"}
        showBrandLogo
        rightSlot={
          <View style={styles.headerActions}>
            <NotificationBell />
            <TouchableOpacity
              style={styles.claimTopBtn}
              onPress={handleOpenClaimModal}
              activeOpacity={0.85}
            >
              <Ionicons name="key-outline" size={14} color={COLORS.white} />
              <Text style={styles.claimTopBtnText} numberOfLines={1}>
                Claim Quán
              </Text>
            </TouchableOpacity>
          </View>
        }
      >
        {merchant.ownedShops.length > 0 ? (
          <OwnedShopSelector
            shops={merchant.ownedShops}
            selectedIndex={merchant.selectedShopIndex}
            onSelect={merchant.setSelectedShopIndex}
          />
        ) : null}
      </AppScreenHeader>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: 14,
          paddingBottom: 40,
          alignItems: "center",
        }}
        refreshControl={
          <RefreshControl
            refreshing={merchant.refreshing}
            onRefresh={merchant.refreshOwnedShops}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
          {!activeShop ? (
            <EmptyStateCard
              materialIconName="store-search-outline"
              title="Liên kết quán cà phê của bạn"
              description="Hệ thống hiện có sẵn 95+ quán cà phê tuyển chọn từ @bemycoffee.hn & @70percentcaffeine. Bạn có thể nhận quyền quản lý (Claim) quán có sẵn hoặc gửi hồ sơ quán mới lên bản đồ."
              steps={[
                "Tìm tên quán của bạn trong danh mục 95 quán Hà Nội",
                "Đính kèm link Instagram/Fanpage chính thức để xác thực",
                "Cập nhật Wi-Fi, giờ mở cửa, ưu đãi & trả lời khách hàng",
              ]}
              actionLabel="Tìm & Claim Quán Trong 95+ Quán"
              onActionPress={handleOpenClaimModal}
            />
          ) : (
            <>
              <OwnedShopHeroCard
                shop={activeShop}
                rf={rf}
                onViewPublicDetail={handleViewPublicDetail}
                onOpenEditOperations={handleOpenEdit}
              />
              <LiveOperationsBentoGrid
                shop={activeShop}
                rf={rf}
                onEditOperations={handleOpenEdit}
              />
              <SignatureMenuSection shop={activeShop} rf={rf} onEditMenu={handleOpenEdit} />
              <ShopInsightsCard shopId={activeShop.id} />
            </>
          )}
        </View>
      </ScrollView>

      <UpdateOperationsModal
        visible={editModalVisible}
        shop={activeShop}
        submitting={merchant.submittingUpdate}
        onClose={() => setEditModalVisible(false)}
        onSubmit={handleSubmitShopUpdate}
      />
      <ClaimShopModal
        visible={claimModalVisible}
        catalogShops={merchant.catalogShops}
        loadingCatalog={merchant.loadingCatalog}
        submittingClaim={merchant.submittingClaim}
        onSearchCatalog={searchCatalogForClaim}
        onClose={() => setClaimModalVisible(false)}
        onSubmitClaim={handleSubmitClaim}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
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
});

import React, { ComponentRef, useCallback, useRef, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { OwnerTabParamList } from "../../navigation/types";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  ClaimShopModal,
  EditShopProfileModal,
  LiveOperationsBentoGrid,
  MenuManagerModal,
  OwnedShopHeroCard,
  OwnedShopSelector,
  OwnerQuickActions,
  OwnerReviewsSection,
  OwnerTodoStrip,
  RequestShopInfoChangeModal,
  ShopProfileProgressCard,
  SignatureMenuSection,
  TemporaryClosureCard,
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
import {
  useMerchantShops,
  useOwnerInbox,
  useOwnerReviews,
  useOwnerShopTools,
  useResponsive,
  useShopNavigation,
} from "../../hooks";
import { COLORS } from "../../theme/theme";
import {
  AdminCatalogShopItem,
  OwnedShopItem,
  OwnerQuickUpdatePayload,
  UpdateShopInfoPayload,
} from "../../types/api.types";

export const OwnerDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { rf, horizontalPadding, contentMaxWidth } = useResponsive();
  const { openShop } = useShopNavigation();
  const merchant = useMerchantShops();
  const { activeShop, searchCatalogForClaim } = merchant;
  const tools = useOwnerShopTools(activeShop?.id);
  const reviewsTodo = useOwnerReviews(activeShop?.id, true);
  const inbox = useOwnerInbox();
  const navigation = useNavigation<BottomTabNavigationProp<OwnerTabParamList>>();
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const [reviewsY, setReviewsY] = useState<number>(0);
  const scrollToReviews = useCallback(
    () => scrollRef.current?.scrollTo({ y: Math.max(0, reviewsY - 12), animated: true }),
    [reviewsY]
  );

  const [editModalVisible, setEditModalVisible] = useState<boolean>(false);
  const [profileModalVisible, setProfileModalVisible] = useState<boolean>(false);
  const [infoChangeVisible, setInfoChangeVisible] = useState<boolean>(false);
  const [menuModalVisible, setMenuModalVisible] = useState<boolean>(false);
  const [claimModalVisible, setClaimModalVisible] = useState<boolean>(false);

  const handleOpenEdit = useCallback(() => setEditModalVisible(true), []);
  const handleOpenInfoChange = useCallback(() => setInfoChangeVisible(true), []);
  const handleOpenMenu = useCallback(() => setMenuModalVisible(true), []);
  const handleViewPublicDetail = useCallback(
    (shop: OwnedShopItem) => openShop(shop.slug),
    [openShop]
  );

  const handleOpenClaimModal = () => {
    setClaimModalVisible(true);
    searchCatalogForClaim("");
  };

  const handleQuickUpdate = async (payload: OwnerQuickUpdatePayload) => {
    try {
      await tools.quickUpdate(payload);
      setEditModalVisible(false);
      Alert.alert("Đã lưu!", "Thông tin vận hành mới đã hiển thị cho khách.");
    } catch (error) {
      Alert.alert(
        "Không lưu được",
        getApiErrorMessage(error, "Vui lòng kiểm tra lại thông tin và kết nối.")
      );
    }
  };

  const handleSaveProfile = async (payload: OwnerQuickUpdatePayload) => {
    try {
      await tools.quickUpdate(payload);
      setProfileModalVisible(false);
      Alert.alert("Đã lưu hồ sơ quán!", "Khách đã thấy thông tin mới trên trang quán.");
    } catch (error) {
      Alert.alert(
        "Không lưu được",
        getApiErrorMessage(error, "Vui lòng kiểm tra lại thông tin và kết nối.")
      );
    }
  };

  const handleSubmitInfoChange = async (payload: UpdateShopInfoPayload) => {
    if (!activeShop) return;
    try {
      const message = await merchant.submitShopOperationsUpdate(activeShop.id, payload);
      setInfoChangeVisible(false);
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
      Alert.alert("Đã gửi yêu cầu nhận quán", message);
    } catch (error) {
      Alert.alert(
        "Thông báo",
        getApiErrorMessage(error, "Không thể gửi yêu cầu nhận quán lúc này.")
      );
      throw error;
    }
  };

  if (merchant.loading) {
    return <LoadingView message="Đang tải quán của bạn…" />;
  }

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="Quán của tôi"
        kickerIcon="storefront-outline"
        title={user?.fullName || "Chủ quán"}
        showBrandLogo
        rightSlot={
          <View style={styles.headerActions}>
            <NotificationBell />
            <TouchableOpacity
              style={styles.claimTopBtn}
              onPress={handleOpenClaimModal}
              activeOpacity={0.85}
            >
              <Ionicons name="key-outline" size={14} color={COLORS.onPrimary} />
              <Text style={styles.claimTopBtnText} numberOfLines={1}>
                Nhận quán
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
        ref={scrollRef}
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
              description="Gu Hà Nội đã có sẵn gần 100 quán tuyển chọn. Nếu quán của bạn có trong danh sách, hãy nhận quyền quản lý; nếu chưa, gửi hồ sơ quán mới ở tab Đề xuất."
              steps={[
                "Tìm tên quán của bạn trong danh mục",
                "Đính kèm link Instagram hoặc Fanpage chính thức để xác thực",
                "Sau khi được duyệt: cập nhật giờ mở cửa, thực đơn và trả lời khách",
              ]}
              actionLabel="Tìm quán của bạn"
              onActionPress={handleOpenClaimModal}
            />
          ) : (
            <>
              <OwnedShopHeroCard shop={activeShop} rf={rf} />
              <TemporaryClosureCard
                shop={activeShop}
                saving={tools.savingClosure}
                onSet={tools.setClosure}
                onClear={tools.clearClosure}
              />
              <OwnerTodoStrip
                unrepliedReviews={reviewsTodo.unrepliedCount}
                unrepliedMessages={inbox.unrepliedCount}
                onOpenReviews={scrollToReviews}
                onOpenMessages={() => navigation.navigate("OwnerInboxTab")}
              />
              <ShopProfileProgressCard
                completeness={activeShop.profileCompleteness}
                onEdit={() => setProfileModalVisible(true)}
              />
              <OwnerQuickActions
                actions={[
                  {
                    key: "ops",
                    icon: "create-outline",
                    label: "Sửa vận hành",
                    hint: "Giờ, giá, Wi-Fi · áp dụng ngay",
                    onPress: handleOpenEdit,
                  },
                  {
                    key: "menu",
                    icon: "cafe-outline",
                    label: "Thực đơn",
                    hint: `${activeShop.menuItems?.length ?? 0} món · áp dụng ngay`,
                    onPress: handleOpenMenu,
                  },
                  {
                    key: "identity",
                    icon: "map-outline",
                    label: "Đổi tên, địa chỉ",
                    hint: "Cần Admin duyệt",
                    onPress: handleOpenInfoChange,
                  },
                  {
                    key: "public",
                    icon: "eye-outline",
                    label: "Xem trang quán",
                    hint: "Như khách đang thấy",
                    onPress: () => handleViewPublicDetail(activeShop),
                  },
                ]}
              />
              <View onLayout={(e) => setReviewsY(e.nativeEvent.layout.y)}>
                <OwnerReviewsSection shopId={activeShop.id} previewCount={3} />
              </View>
              <ShopInsightsCard shopId={activeShop.id} />
              <LiveOperationsBentoGrid
                shop={activeShop}
                rf={rf}
                onEditOperations={handleOpenEdit}
              />
              <SignatureMenuSection shop={activeShop} rf={rf} onEditMenu={handleOpenMenu} />
            </>
          )}
        </View>
      </ScrollView>

      <UpdateOperationsModal
        visible={editModalVisible}
        shop={activeShop}
        submitting={tools.savingQuickUpdate}
        onClose={() => setEditModalVisible(false)}
        onSubmit={handleQuickUpdate}
      />
      <EditShopProfileModal
        visible={profileModalVisible}
        shop={activeShop}
        submitting={tools.savingQuickUpdate}
        onClose={() => setProfileModalVisible(false)}
        onSubmit={handleSaveProfile}
      />
      <RequestShopInfoChangeModal
        visible={infoChangeVisible}
        shop={activeShop}
        submitting={merchant.submittingUpdate}
        onClose={() => setInfoChangeVisible(false)}
        onSubmit={handleSubmitInfoChange}
      />
      <MenuManagerModal
        visible={menuModalVisible}
        shop={activeShop}
        saving={tools.savingMenuItem}
        deleting={tools.deletingMenuItem}
        onClose={() => setMenuModalVisible(false)}
        onSave={tools.saveMenuItem}
        onDelete={tools.deleteMenuItem}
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
    fontWeight: "700",
  },
});

import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import Markdown from "react-native-markdown-display";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  ShopAnnouncement,
  ShopDetailTopBar,
  ShopGallery,
  ShopHeroCard,
  ShopMenuChips,
  ShopPillarScores,
  ShopQuickInfoGrid,
  ShopReviewList,
  ShopReviewModal,
} from "../../components/shop";
import { EmptyStateCard, LoadingView, SectionCard } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { ReviewScores, useCopyToClipboard, useResponsive, useShopDetail } from "../../hooks";
import { RootStackNavigation, RootStackParamList } from "../../navigation/types";
import { getShopGalleryImages } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";
import { openDirectionsToShop } from "../../utils/mapDirections";

export const ShopDetailScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const route = useRoute<RouteProp<RootStackParamList, "ShopDetail">>();
  const { user } = useAuth();
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();
  const { copy } = useCopyToClipboard();
  const detail = useShopDetail(route.params?.slug);
  const [reviewModalVisible, setReviewModalVisible] = useState<boolean>(false);
  const { shop } = detail;

  if (detail.loading) {
    return <LoadingView />;
  }

  if (!shop) {
    return (
      <SafeAreaView style={[styles.safeArea, { padding: horizontalPadding }]}>
        <EmptyStateCard
          iconName="alert-circle-outline"
          title="Không tìm thấy quán"
          description="Không tải được thông tin chi tiết quán. Vui lòng kiểm tra kết nối và thử lại."
          actionLabel="Quay lại"
          actionIcon="arrow-back"
          onActionPress={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const primaryStyleCode = shop.tags?.[0]?.tag?.code || "SPECIALTY";
  const galleryList = getShopGalleryImages(
    shop.slug,
    shop.galleryImages,
    shop.coverImageUrl,
    primaryStyleCode,
  );

  const handleOpenDirections = () => {
    detail.trackDirections();
    openDirectionsToShop(shop);
  };

  const handleCopyWifi = () => {
    const pass = shop.wifiPassword || "Free Wifi";
    copy(pass, "Đã sao chép Pass Wifi", `Mật khẩu "${pass}" đã được lưu vào bộ nhớ tạm.`);
  };

  // Tab Chat chỉ có trong app của role USER.
  const handleChatWithShop =
    user?.role === "USER"
      ? () =>
          navigation.navigate("UserTabs", {
            screen: "UserChat",
            params: {
              initialSubTab: "DIRECT",
              targetShopId: shop.id,
              targetShopSlug: shop.slug,
              targetShopName: shop.name,
            },
          })
      : undefined;

  const handleSubmitReview = async (scores: ReviewScores) => {
    try {
      const verified = await detail.submitReview(scores);
      setReviewModalVisible(false);
      Alert.alert(
        "Cảm ơn đánh giá của bạn!",
        verified
          ? "Đánh giá của bạn đã được gắn huy hiệu Xác thực tại quán (GPS <= 150m)!"
          : "Đánh giá đã được đăng lên trang chi tiết quán.",
      );
    } catch (error) {
      Alert.alert("Lỗi gửi đánh giá", getApiErrorMessage(error, "Vui lòng thử lại."));
      throw error;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ShopDetailTopBar
        shopId={shop.id}
        onBack={() => navigation.goBack()}
        onRate={() => setReviewModalVisible(true)}
        onChat={handleChatWithShop}
      />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: 36,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 14 }}>
          <ShopHeroCard shop={shop} onOpenDirections={handleOpenDirections} />

          {galleryList.length > 0 ? <ShopGallery shopId={shop.id} images={galleryList} /> : null}

          {shop.ownerAnnouncementMarkdown ? (
            <ShopAnnouncement text={shop.ownerAnnouncementMarkdown} />
          ) : null}

          <ShopPillarScores
            drinkScore={shop.editorialDrinkScore}
            serviceScore={shop.editorialServiceScore}
            spaceScore={shop.editorialSpaceScore}
          />

          <ShopQuickInfoGrid
            wifiPassword={shop.wifiPassword}
            seatingComfort={shop.seatingComfort}
            powerOutlets={shop.powerOutlets}
            onCopyWifi={handleCopyWifi}
          />

          {shop.menuItems && shop.menuItems.length > 0 ? (
            <ShopMenuChips items={shop.menuItems} />
          ) : null}

          <SectionCard
            title="BÀI ĐÁNH GIÁ"
            icon={<Ionicons name="document-text-outline" size={16} color={COLORS.primary} />}
          >
            <Markdown
              style={{
                body: { color: COLORS.textMain, fontSize: rf(13.5), lineHeight: 21 },
                heading3: { color: COLORS.primary, fontWeight: "800", marginBottom: 6 },
              }}
            >
              {shop.editorialMarkdown}
            </Markdown>
          </SectionCard>

          <ShopReviewList reviews={shop.reviews || []} />
        </View>
      </ScrollView>

      <ShopReviewModal
        visible={reviewModalVisible}
        submitting={detail.submittingReview}
        onClose={() => setReviewModalVisible(false)}
        onSubmit={handleSubmitReview}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
});

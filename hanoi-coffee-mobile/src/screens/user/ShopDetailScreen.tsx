import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import Markdown from "react-native-markdown-display";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  SHOP_ACTION_BAR_HEIGHT,
  ShopActionBar,
  ShopAmenities,
  ShopAnnouncement,
  ShopClosureBanner,
  ShopCoffeeProfile,
  ShopDetailTopBar,
  ShopGallery,
  ShopHeroCard,
  ShopMenuChips,
  ShopPillarScores,
  ShopQuickInfoGrid,
  ShopReviewList,
  ShopReviewModal,
  ShopStrengths,
} from "../../components/shop";
import { EmptyStateCard, LoadingView, SectionCard } from "../../components/ui";
import {
  EditReviewModal,
  ReportReviewModal,
  ReviewActionButton,
} from "../../components/reviews";
import { ExperienceReviewItem, UpdateReviewPayload } from "../../types/api.types";
import { useAuth } from "../../context/AuthContext";
import {
  ReviewScores,
  useCopyToClipboard,
  useResponsive,
  useReviewMutations,
  useShopDetail,
  useShopReviews,
} from "../../hooks";
import { RootStackNavigation, RootStackParamList } from "../../navigation/types";
import { getShopGalleryImages } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";
import { isTemporarilyClosed } from "../../utils/formatters";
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
  const shopReviews = useShopReviews(shop?.id);
  const reviewMutations = useReviewMutations();
  const [editingReview, setEditingReview] = useState<ExperienceReviewItem | null>(null);
  const [reportingReviewId, setReportingReviewId] = useState<string | null>(null);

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

  const galleryList = getShopGalleryImages(shop.galleryImages, shop.coverImageUrl);

  const handleOpenDirections = () => {
    detail.trackDirections();
    openDirectionsToShop(shop);
  };

  const handleCopyWifi = () => {
    if (!shop.wifiPassword) return;
    copy(shop.wifiPassword, "Đã sao chép mật khẩu Wi-Fi", `"${shop.wifiPassword}" đã nằm trong bộ nhớ tạm.`);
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
          ? "Bạn đang ở quán nên đánh giá được gắn huy hiệu \"Đã ghé quán\"."
          : "Đánh giá đã được đăng lên trang chi tiết quán.",
      );
    } catch (error) {
      Alert.alert("Lỗi gửi đánh giá", getApiErrorMessage(error, "Vui lòng thử lại."));
      throw error;
    }
  };

  const handleUpdateReview = async (reviewId: string, payload: UpdateReviewPayload) => {
    try {
      await reviewMutations.updateReview(reviewId, payload);
      setEditingReview(null);
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể lưu đánh giá."));
      throw error;
    }
  };

  const handleReportReview = async (reviewId: string, reason: string) => {
    try {
      const hidden = await reviewMutations.reportReview(reviewId, reason);
      setReportingReviewId(null);
      Alert.alert(
        "Đã gửi báo cáo",
        hidden
          ? "Bài đánh giá đã tạm ẩn để Admin kiểm tra."
          : "Cảm ơn bạn! Admin sẽ xem xét báo cáo này.",
      );
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể gửi báo cáo."));
      throw error;
    }
  };

  const confirmDeleteReview = (review: ExperienceReviewItem) => {
    Alert.alert("Xoá đánh giá?", "Điểm trải nghiệm của quán sẽ được tính lại.", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await reviewMutations.deleteReview(review.id);
          } catch (error) {
            Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể xoá đánh giá."));
          }
        },
      },
    ]);
  };

  const renderReviewActions = (review: ExperienceReviewItem) => {
    const isMine = Boolean(user && review.user?.id === user.id);
    if (isMine) {
      return (
        <>
          <ReviewActionButton
            label="Sửa"
            icon="create-outline"
            onPress={() => setEditingReview(review)}
          />
          <ReviewActionButton
            label="Xoá"
            icon="trash-outline"
            tone="danger"
            onPress={() => confirmDeleteReview(review)}
          />
        </>
      );
    }
    return (
      <>
        <ReviewActionButton
          label="Báo cáo"
          icon="flag-outline"
          onPress={() => setReportingReviewId(review.id)}
        />
        {user?.role === "ADMIN" ? (
          <ReviewActionButton
            label="Xoá"
            icon="trash-outline"
            tone="danger"
            onPress={() => confirmDeleteReview(review)}
          />
        ) : null}
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ShopDetailTopBar shopId={shop.id} onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: SHOP_ACTION_BAR_HEIGHT + 48,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: 16 }}>
          <ShopHeroCard shop={shop} />

          {isTemporarilyClosed(shop.temporarilyClosedUntil) ? (
            <ShopClosureBanner
              until={shop.temporarilyClosedUntil as string}
              note={shop.temporaryClosureNote}
            />
          ) : null}

          {shop.ownerAnnouncementMarkdown ? (
            <ShopAnnouncement text={shop.ownerAnnouncementMarkdown} />
          ) : null}

          <ShopQuickInfoGrid
            wifiPassword={shop.wifiPassword}
            seatingComfort={shop.seatingComfort}
            powerOutlets={shop.powerOutlets}
            onCopyWifi={handleCopyWifi}
          />

          <ShopStrengths codes={shop.strengths} />

          <ShopCoffeeProfile
            brewMethods={shop.brewMethods}
            roastsInHouse={shop.roastsInHouse}
            beanOriginNote={shop.beanOriginNote}
          />

          <ShopAmenities shop={shop} />

          {shop.menuItems && shop.menuItems.length > 0 ? (
            <ShopMenuChips items={shop.menuItems} />
          ) : null}

          <ShopPillarScores
            drinkScore={shop.editorialDrinkScore}
            serviceScore={shop.editorialServiceScore}
            spaceScore={shop.editorialSpaceScore}
          />

          {galleryList.length > 0 ? <ShopGallery shopId={shop.id} images={galleryList} /> : null}

          <SectionCard
            title="Bài viết của Gu Hà Nội"
            icon={<Ionicons name="document-text-outline" size={16} color={COLORS.primary} />}
          >
            <Markdown
              style={{
                body: { color: COLORS.textMain, fontSize: rf(13.5), lineHeight: 21 },
                heading3: { color: COLORS.primary, fontWeight: "700", marginBottom: 6 },
              }}
            >
              {shop.editorialMarkdown}
            </Markdown>
          </SectionCard>

          <ShopReviewList
            reviews={shopReviews.reviews}
            totalCount={shop.totalReviewsCount}
            loading={shopReviews.loading}
            hasMore={shopReviews.hasMore}
            loadingMore={shopReviews.loadingMore}
            onLoadMore={() => shopReviews.loadMore()}
            renderActions={user ? renderReviewActions : undefined}
          />
        </View>
      </ScrollView>

      <ShopActionBar
        onDirections={handleOpenDirections}
        onRate={() => setReviewModalVisible(true)}
        onChat={handleChatWithShop}
      />

      <ShopReviewModal
        visible={reviewModalVisible}
        submitting={detail.submittingReview}
        onClose={() => setReviewModalVisible(false)}
        onSubmit={handleSubmitReview}
      />
      <EditReviewModal
        review={editingReview}
        submitting={reviewMutations.updating}
        onClose={() => setEditingReview(null)}
        onSubmit={handleUpdateReview}
      />
      <ReportReviewModal
        reviewId={reportingReviewId}
        submitting={reviewMutations.reporting}
        onClose={() => setReportingReviewId(null)}
        onSubmit={handleReportReview}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
});

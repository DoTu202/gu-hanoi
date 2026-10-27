import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import {
  EditReviewModal,
  ReviewActionButton,
  ReviewCard,
} from "../../components/reviews";
import { AppScreenHeader, EmptyStateCard, LoadingView } from "../../components/ui";
import { useMyReviews, useResponsive, useReviewMutations } from "../../hooks";
import { RootStackNavigation } from "../../navigation/types";
import { COLORS } from "../../theme/theme";
import { MyReviewItem, UpdateReviewPayload } from "../../types/api.types";

export const MyReviewsScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const mine = useMyReviews();
  const mutations = useReviewMutations();
  const [editing, setEditing] = useState<MyReviewItem | null>(null);

  const handleUpdate = async (reviewId: string, payload: UpdateReviewPayload) => {
    try {
      await mutations.updateReview(reviewId, payload);
      setEditing(null);
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể lưu đánh giá."));
      throw error;
    }
  };

  const confirmDelete = (review: MyReviewItem) => {
    Alert.alert("Xoá đánh giá?", `Bài đánh giá về "${review.shop.name}" sẽ bị xoá.`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await mutations.deleteReview(review.id);
          } catch (error) {
            Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể xoá đánh giá."));
          }
        },
      },
    ]);
  };

  const backButton = (
    <TouchableOpacity
      style={styles.backBtn}
      onPress={() => navigation.goBack()}
      accessibilityRole="button"
      accessibilityLabel="Quay lại"
    >
      <Ionicons name="close" size={20} color={COLORS.textMain} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader kicker="Hồ sơ" title="Đánh giá của tôi" rightSlot={backButton} />

      {mine.loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={mine.reviews}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            padding: horizontalPadding,
            paddingBottom: 32,
            gap: 10,
            width: "100%",
            maxWidth: contentMaxWidth,
            alignSelf: "center",
          }}
          refreshControl={
            <RefreshControl refreshing={mine.refreshing} onRefresh={mine.refresh} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (mine.hasMore && !mine.loadingMore) mine.loadMore();
          }}
          ListEmptyComponent={
            <EmptyStateCard
              iconName="chatbox-ellipses-outline"
              title="Bạn chưa có đánh giá nào"
              description="Ghé một quán trên bản đồ và chấm điểm 3 trụ cột để chia sẻ trải nghiệm với cộng đồng."
            />
          }
          ListFooterComponent={
            mine.loadingMore ? <ActivityIndicator color={COLORS.primary} /> : undefined
          }
          renderItem={({ item }) => (
            <ReviewCard
              review={item}
              title={item.shop.name}
              onPressTitle={() =>
                navigation.navigate("ShopDetail", { slug: item.shop.slug, shopId: item.shop.id })
              }
              actions={
                <>
                  {item.status !== "HIDDEN" ? (
                    <ReviewActionButton
                      label="Sửa"
                      icon="create-outline"
                      onPress={() => setEditing(item)}
                    />
                  ) : null}
                  <ReviewActionButton
                    label="Xoá"
                    icon="trash-outline"
                    tone="danger"
                    disabled={mutations.deleting}
                    onPress={() => confirmDelete(item)}
                  />
                </>
              }
            />
          )}
        />
      )}

      <EditReviewModal
        review={editing}
        submitting={mutations.updating}
        onClose={() => setEditing(null)}
        onSubmit={handleUpdate}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
});

import React from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  useBookmarks,
  useResponsive,
  useShopNavigation,
  useToggleBookmark,
} from "../../hooks";
import { AppScreenHeader, EmptyStateCard, ShopListRow } from "../../components/ui";
import { COLORS } from "../../theme/theme";

export const SavedScreen: React.FC = () => {
  const { openShop } = useShopNavigation();
  const bookmarks = useBookmarks();
  const toggleBookmark = useToggleBookmark();
  const { contentMaxWidth, horizontalPadding } = useResponsive();
  const bookmarkedEntries = bookmarks.data ?? [];

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="BỘ SƯU TẬP CỦA BẠN"
        kickerIcon="bookmark"
        title="Quán Yêu Thích Đã Lưu"
        rightSlot={
          <View style={styles.countBadge}>
            <Ionicons name="heart" size={13} color="#F87171" />
            <Text style={styles.countText} numberOfLines={1}>
              {bookmarkedEntries.length} quán
            </Text>
          </View>
        }
      />

      <View
        style={[
          styles.container,
          { paddingHorizontal: horizontalPadding, maxWidth: contentMaxWidth },
        ]}
      >
        <FlatList
          data={bookmarkedEntries}
          keyExtractor={(item) => item.bookmarkId}
          contentContainerStyle={{ gap: 10, paddingVertical: 12 }}
          refreshControl={
            <RefreshControl
              refreshing={bookmarks.isRefetching}
              onRefresh={() => {
                bookmarks.refetch();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <EmptyStateCard
              iconName="heart-dislike-outline"
              iconColor={COLORS.textMuted}
              iconBgColor={COLORS.subtle}
              title="Bạn chưa lưu quán nào"
              description="Hãy bấm biểu tượng trái tim trên Trang Chủ hoặc Bản Đồ để lưu lại những quán hợp gu nhé!"
            />
          }
          renderItem={({ item }) => (
            <ShopListRow
              shop={{
                slug: item.shop.slug,
                name: item.shop.name,
                coverImageUrl: item.shop.coverImageUrl,
                addressLine: item.shop.addressLine,
                district: item.shop.district,
                score: item.shop.overallExperienceScore,
                summary: item.shop.shortSummary,
              }}
              rightSlot={
                <>
                  <TouchableOpacity
                    style={styles.viewBtn}
                    onPress={() => openShop(item.shop.slug, item.shop.id)}
                  >
                    <Ionicons name="eye-outline" size={14} color={COLORS.white} />
                    <Text style={styles.viewBtnText}>Xem</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() =>
                      toggleBookmark.mutate({ shopId: item.shop.id, currentlySaved: true })
                    }
                  >
                    <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                    <Text style={styles.removeBtnText}>Bỏ lưu</Text>
                  </TouchableOpacity>
                </>
              }
            />
          )}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: { flex: 1, width: "100%", alignSelf: "center", paddingTop: 8 },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  countText: { fontWeight: "800", color: COLORS.white, fontSize: 12 },
  viewBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  viewBtnText: { color: COLORS.white, fontWeight: "700", fontSize: 12 },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  removeBtnText: { color: COLORS.danger, fontWeight: "700", fontSize: 11 },
});

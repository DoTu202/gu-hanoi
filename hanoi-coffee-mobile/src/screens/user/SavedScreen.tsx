import React from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import {
  useBookmarks,
  useResponsive,
  useShopNavigation,
  useToggleBookmark,
} from "../../hooks";
import { AppScreenHeader, EmptyStateCard, ShopPhoto } from "../../components/ui";
import { COLORS, RADIUS, SHADOW } from "../../theme/theme";
import { formatShortPriceRange } from "../../utils/formatters";

export const SavedScreen: React.FC = () => {
  const { openShop } = useShopNavigation();
  const bookmarks = useBookmarks();
  const toggleBookmark = useToggleBookmark();
  const { rf, isTablet, contentMaxWidth, horizontalPadding } = useResponsive();
  const columns = isTablet ? 3 : 2;
  const bookmarkedEntries = bookmarks.data ?? [];

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="Bộ sưu tập"
        kickerIcon="bookmark"
        title="Quán đã lưu"
        rightSlot={
          <View style={styles.countBadge}>
            <Ionicons name="heart" size={13} color={COLORS.danger} />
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
          key={`saved-grid-${columns}`}
          keyExtractor={(item) => item.bookmarkId}
          numColumns={columns}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ gap: 18, paddingVertical: 12 }}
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
            <TouchableOpacity
              style={[styles.tile, { flex: 1 / columns }]}
              activeOpacity={0.9}
              onPress={() => openShop(item.shop.slug, item.shop.id)}
              accessibilityRole="button"
              accessibilityLabel={`${item.shop.name}, Quận ${item.shop.district}`}
            >
              <ShopPhoto uri={item.shop.coverImageUrl} style={styles.tilePhoto}>
                <TouchableOpacity
                  style={styles.unsaveBtn}
                  disabled={toggleBookmark.isPending}
                  onPress={() =>
                    toggleBookmark.mutate({ shopId: item.shop.id, currentlySaved: true })
                  }
                  hitSlop={6}
                  accessibilityLabel={`Bỏ lưu ${item.shop.name}`}
                >
                  <Ionicons name="heart" size={17} color={COLORS.danger} />
                </TouchableOpacity>
                <View style={styles.scorePill}>
                  <Ionicons name="star" size={11} color={COLORS.star} />
                  <Text style={styles.scoreText}>
                    {Number(item.shop.overallExperienceScore).toFixed(1)}
                  </Text>
                </View>
              </ShopPhoto>
              <Text style={[styles.tileName, { fontSize: rf(14.5) }]} numberOfLines={1}>
                {item.shop.name}
              </Text>
              <Text style={styles.tileMeta} numberOfLines={1}>
                Quận {item.shop.district} · {formatShortPriceRange(item.shop.priceMin, item.shop.priceMax)}
              </Text>
            </TouchableOpacity>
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
backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  countText: { fontWeight: "600", color: COLORS.textMain, fontSize: 12 },
  tile: { gap: 3 },
  tilePhoto: { width: "100%", aspectRatio: 1, borderRadius: RADIUS.lg, marginBottom: 5 },
  unsaveBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },
  scorePill: {
    position: "absolute",
    left: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  scoreText: { fontSize: 12, fontWeight: "700", color: COLORS.textMain },
  tileName: { fontWeight: "800", color: COLORS.textMain },
  tileMeta: { fontSize: 12, color: COLORS.textMuted },
});

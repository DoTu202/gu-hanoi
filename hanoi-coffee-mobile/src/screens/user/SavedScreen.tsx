import React, { useEffect } from "react";
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import { getShopCoverImage } from "../../theme/shopImages";

export const SavedScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { bookmarkedEntries, toggleBookmark, fetchBookmarks } = useAuth();
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();

  useEffect(() => {
    fetchBookmarks();
  }, [fetchBookmarks]);

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      {/* HEADER BANNER ESPRESSO ĐỒNG BỘ THƯƠNG HIỆU */}
      <View
        style={[
          styles.headerBanner,
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.kickerRow}>
              <Ionicons name="bookmark" size={12} color="#FDE68A" />
              <Text style={styles.kickerText}>BỘ SƯU TẬP CỦA BẠN</Text>
            </View>
            <Text style={[styles.headerTitle, { fontSize: rf(19) }]}>
              Quán Yêu Thích Đã Lưu
            </Text>
          </View>
          <View style={styles.countBadge}>
            <Ionicons name="heart" size={13} color="#F87171" />
            <Text style={styles.countText}>
              {bookmarkedEntries.length} quán
            </Text>
          </View>
        </View>
      </View>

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
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Ionicons
                name="heart-dislike-outline"
                size={38}
                color={COLORS.textMuted}
              />
              <Text style={styles.emptyTitle}>Bạn chưa lưu quán nào</Text>
              <Text style={styles.emptySub}>
                Hãy bấm biểu tượng trái tim trên Trang Chủ hoặc Bản Đồ để lưu
                lại những quán hợp gu nhé!
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.savedCard}>
              <Image
                source={{
                  uri: getShopCoverImage(
                    item.shop.slug,
                    item.shop.coverImageUrl,
                  ),
                }}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 12,
                  backgroundColor: COLORS.subtle,
                }}
                resizeMode="cover"
              />
              <View style={{ flex: 1 }}>
                <View style={styles.shopTitleRow}>
                  <Text
                    style={[styles.shopName, { fontSize: rf(15) }]}
                    numberOfLines={1}
                  >
                    {item.shop.name}
                  </Text>
                  <View style={styles.scoreInline}>
                    <Text style={styles.scoreInlineText}>
                      {item.shop.overallExperienceScore}
                    </Text>
                    <Ionicons name="star" size={11} color="#B45309" />
                  </View>
                </View>

                <View style={styles.addrRow}>
                  <Ionicons
                    name="location-outline"
                    size={13}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.shopAddr} numberOfLines={1}>
                    {item.shop.addressLine}, Quận {item.shop.district}
                  </Text>
                </View>

                <Text style={styles.shopSummary} numberOfLines={2}>
                  {item.shop.shortSummary}
                </Text>
              </View>

              <View style={styles.actionCol}>
                <TouchableOpacity
                  style={styles.viewBtn}
                  onPress={() =>
                    navigation.navigate("ShopDetail", {
                      slug: item.shop.slug,
                      shopId: item.shop.id,
                    })
                  }
                >
                  <Ionicons name="eye-outline" size={14} color={COLORS.white} />
                  <Text style={styles.viewBtnText}>Xem</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => toggleBookmark(item.shop.id)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={14}
                    color={COLORS.danger}
                  />
                  <Text style={styles.removeBtnText}>Bỏ lưu</Text>
                </TouchableOpacity>
              </View>
            </View>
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
    alignItems: "center",
  },
  headerBanner: {
    width: "100%",
    backgroundColor: COLORS.textMain,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
  },
  kickerText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontWeight: "800",
    color: COLORS.white,
  },
  container: { flex: 1, width: "100%", paddingTop: 8 },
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
  savedCard: {
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  shopTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  shopName: { fontWeight: "800", color: COLORS.textMain, flexShrink: 1 },
  scoreInline: { flexDirection: "row", alignItems: "center", gap: 2 },
  scoreInlineText: { fontSize: 12, fontWeight: "800", color: "#B45309" },
  addrRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  shopAddr: { fontSize: 12, color: COLORS.textMuted, flex: 1 },
  shopSummary: { fontSize: 12, color: COLORS.textMain, marginTop: 4 },
  actionCol: { gap: 6 },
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
  emptyCard: {
    backgroundColor: COLORS.card,
    padding: 28,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    marginTop: 20,
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: COLORS.textMain },
  emptySub: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 18,
  },
});

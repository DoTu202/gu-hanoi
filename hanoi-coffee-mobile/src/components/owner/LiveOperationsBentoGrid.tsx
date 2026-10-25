import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { COLORS } from "../../theme/theme";
import { OwnedShopItem } from "../../types/api.types";
import { formatShortPriceRange } from "../../utils/formatters";

interface LiveOperationsBentoGridProps {
  shop: OwnedShopItem;
  rf: (size: number) => number;
  onEditOperations: (shop: OwnedShopItem) => void;
}

/**
 * Domain Component (Memoized): Bảng thông báo ghim của Chủ Quán + Lưới 2x2 Thông số Vận hành Live.
 */
export const LiveOperationsBentoGrid: React.FC<LiveOperationsBentoGridProps> =
  React.memo(({ shop, rf, onEditOperations }) => {
    return (
      <>
        {/* BẢNG THÔNG BÁO GHIM CỦA CHỦ QUÁN (OWNER ANNOUNCEMENT) */}
        <TouchableOpacity
          style={styles.announcementBanner}
          onPress={() => onEditOperations(shop)}
          activeOpacity={0.85}
        >
          <View style={styles.announcementIconBox}>
            <Ionicons name="megaphone-outline" size={18} color={COLORS.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.announcementHeaderRow}>
              <Text style={styles.announcementKicker}>
                THÔNG BÁO GHIM TRÊN TRANG QUÁN
              </Text>
              <Text style={styles.announcementEditLink}>Sửa nhanh</Text>
            </View>
            <Text style={styles.announcementText} numberOfLines={2}>
              {shop.ownerAnnouncementMarkdown ||
                "Chạm vào đây để ghim thông báo mẻ hạt Specialty mới rang, ưu đãi khung giờ vàng hoặc lịch acoustic cuối tuần..."}
            </Text>
          </View>
        </TouchableOpacity>

        {/* BENTO GRID 2x2: THÔNG TIN VẬN HÀNH TRỰC TIẾP */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { fontSize: rf(15) }]}>
            Thông Số Vận Hành Trực Tiếp (Live Info)
          </Text>
          <TouchableOpacity onPress={() => onEditOperations(shop)}>
            <Text style={styles.sectionActionText}>Chỉnh sửa</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bentoGrid}>
          {/* Ô 1: WI-FI */}
          <View style={styles.bentoCard}>
            <View style={styles.bentoTopRow}>
              <View
                style={[styles.bentoIconWrap, { backgroundColor: "#FDF3EE" }]}
              >
                <Ionicons name="wifi" size={16} color={COLORS.accent} />
              </View>
              <Text style={styles.bentoLabel}>Mật khẩu Wi-Fi</Text>
            </View>
            <Text style={styles.bentoMainValue} numberOfLines={1}>
              {shop.wifiPassword || "Chưa cập nhật"}
            </Text>
            <Text style={styles.bentoSubText}>Hiển thị cho khách tại quán</Text>
          </View>

          {/* Ô 2: KHUNG GIỜ & GIÁ */}
          <View style={styles.bentoCard}>
            <View style={styles.bentoTopRow}>
              <View
                style={[styles.bentoIconWrap, { backgroundColor: "#FEF3C7" }]}
              >
                <Ionicons name="time-outline" size={16} color="#D97706" />
              </View>
              <Text style={styles.bentoLabel}>Giờ mở cửa & Giá</Text>
            </View>
            <Text style={styles.bentoMainValue} numberOfLines={1}>
              {shop.openTime || "07:30"} – {shop.closeTime || "22:30"}
            </Text>
            <Text style={styles.bentoSubText}>
              {formatShortPriceRange(shop.priceMin || 40000, shop.priceMax || 75000)}
            </Text>
          </View>

          {/* Ô 3: ĐỖ XE Ô TÔ */}
          <View style={styles.bentoCard}>
            <View style={styles.bentoTopRow}>
              <View
                style={[
                  styles.bentoIconWrap,
                  {
                    backgroundColor: shop.hasCarParking ? "#E7F6EC" : "#F3EFEA",
                  },
                ]}
              >
                <Ionicons
                  name="car-outline"
                  size={16}
                  color={shop.hasCarParking ? "#1E7A4C" : COLORS.textMuted}
                />
              </View>
              <Text style={styles.bentoLabel}>Bãi đỗ Ô tô</Text>
            </View>
            <Text
              style={[
                styles.bentoMainValue,
                {
                  color: shop.hasCarParking ? "#1E7A4C" : COLORS.textMuted,
                },
              ]}
            >
              {shop.hasCarParking ? "Có chỗ đỗ Ô tô" : "Chỉ đỗ xe máy"}
            </Text>
            <Text style={styles.bentoSubText} numberOfLines={1}>
              {shop.parkingInfo || "Gửi xe ngay mặt tiền quán"}
            </Text>
          </View>

          {/* Ô 4: THÚ CƯNG (PET-FRIENDLY) */}
          <View style={styles.bentoCard}>
            <View style={styles.bentoTopRow}>
              <View
                style={[
                  styles.bentoIconWrap,
                  {
                    backgroundColor: shop.isPetFriendly ? "#FDF3EE" : "#F3EFEA",
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name="paw"
                  size={16}
                  color={shop.isPetFriendly ? COLORS.accent : COLORS.textMuted}
                />
              </View>
              <Text style={styles.bentoLabel}>Thú cưng (Pet)</Text>
            </View>
            <Text
              style={[
                styles.bentoMainValue,
                {
                  color: shop.isPetFriendly
                    ? COLORS.accent
                    : COLORS.textMuted,
                },
              ]}
            >
              {shop.isPetFriendly ? "Pet-Friendly" : "Hạn chế thú cưng"}
            </Text>
            <Text style={styles.bentoSubText}>Bộ lọc tìm kiếm khách hàng</Text>
          </View>
        </View>
      </>
    );
  });

LiveOperationsBentoGrid.displayName = "LiveOperationsBentoGrid";

const styles = StyleSheet.create({
  announcementBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: "#FFFBEB",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#FDE68A",
    marginBottom: 16,
  },
  announcementIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  announcementHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 3,
  },
  announcementKicker: {
    fontSize: 10,
    fontWeight: "800",
    color: "#B45309",
    letterSpacing: 0.4,
  },
  announcementEditLink: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.accent,
  },
  announcementText: {
    fontSize: 12.5,
    color: COLORS.textMain,
    lineHeight: 18,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontWeight: "800",
    color: COLORS.textMain,
  },
  sectionActionText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  bentoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 18,
  },
  bentoCard: {
    width: "48.4%",
    flexGrow: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bentoTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 8,
  },
  bentoIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  bentoLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.textMuted,
  },
  bentoMainValue: {
    fontSize: 14.5,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  bentoSubText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 3,
  },
});

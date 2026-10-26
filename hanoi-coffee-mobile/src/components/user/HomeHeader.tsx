import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, STYLE_TAGS_META } from "../../theme/theme";
import { NotificationBell } from "../ui/NotificationBell";

export interface HomeHeaderProps {
  userName?: string | null;
  keyword: string;
  onKeywordChange: (next: string) => void;
  activeStyle: string;
  onlyWorkTable: boolean;
  onSelectStyle: (styleCode: string) => void;
  onApplyCollection: (styleCode: string, workTableFlag: boolean) => void;
  resultCount: number;
  onResetFilters: () => void;
  onOpenProfile: () => void;
  onOpenMap: () => void;
  onOpenChat: () => void;
}

/**
 * Phần đầu feed Trang chủ (ListHeaderComponent): lời chào, ô tìm kiếm + lối tắt,
 * bộ lọc 7 phong cách, 2 bộ sưu tập nhu cầu và tiêu đề danh sách gợi ý.
 */
export const HomeHeader: React.FC<HomeHeaderProps> = ({
  userName,
  keyword,
  onKeywordChange,
  activeStyle,
  onlyWorkTable,
  onSelectStyle,
  onApplyCollection,
  resultCount,
  onResetFilters,
  onOpenProfile,
  onOpenMap,
  onOpenChat,
}) => {
  const { rf } = useResponsive();
  const hasActiveFilter = activeStyle !== "ALL" || onlyWorkTable || keyword.trim() !== "";

  return (
    <View style={styles.container}>
      {/* LỜI CHÀO */}
      <View style={styles.greetingRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.greetingSubRow}>
            <Ionicons name="sparkles-outline" size={rf(13)} color={COLORS.accent} />
            <Text style={[styles.greetingSub, { fontSize: rf(12) }]} numberOfLines={1}>
              Gu Hà Nội • Xin chào {userName || "bạn"}
            </Text>
          </View>
          <Text style={[styles.greetingTitle, { fontSize: rf(20) }]}>
            Hôm nay bạn muốn thưởng thức gì?
          </Text>
        </View>
        <View style={styles.headerActions}>
          <NotificationBell variant="light" />
          <TouchableOpacity style={styles.avatarCircle} onPress={onOpenProfile}>
            <Ionicons name="person" size={rf(20)} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Ô TÌM KIẾM + LỐI TẮT */}
      <View style={styles.searchCard}>
        <View style={styles.searchInputRow}>
          <Ionicons name="search-outline" size={rf(17)} color={COLORS.textMuted} />
          <TextInput
            style={[styles.searchInput, { fontSize: rf(13) }]}
            placeholder="Tìm tên quán, con phố, Matcha, Pour Over..."
            placeholderTextColor={COLORS.textMuted}
            value={keyword}
            onChangeText={onKeywordChange}
          />
          {keyword.length > 0 ? (
            <TouchableOpacity onPress={() => onKeywordChange("")}>
              <Ionicons name="close-circle" size={rf(18)} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.quickActionRow}>
          <TouchableOpacity style={styles.quickMapShortcut} onPress={onOpenMap}>
            <Ionicons name="map-outline" size={rf(15)} color={COLORS.textMain} />
            <Text style={[styles.quickShortcutText, { fontSize: rf(12) }]} numberOfLines={1}>
              Mở Bản Đồ Quanh Tôi
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickAiShortcut} onPress={onOpenChat}>
            <Ionicons name="chatbubble-ellipses-outline" size={rf(15)} color={COLORS.white} />
            <Text style={[styles.quickAiShortcutText, { fontSize: rf(12) }]} numberOfLines={1}>
              Hỏi Trợ Lý Gu Cà Phê
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* BỘ LỌC PHONG CÁCH */}
      <View>
        <Text style={[styles.sectionTitle, { fontSize: rf(13) }]}>7 PHONG CÁCH ĐẶC TRƯNG</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 6 }}
        >
          {STYLE_TAGS_META.map((tag) => {
            const isSelected = activeStyle === tag.code && !onlyWorkTable;
            return (
              <TouchableOpacity
                key={tag.code}
                style={[
                  styles.styleChip,
                  isSelected && { backgroundColor: tag.color, borderColor: tag.color },
                ]}
                onPress={() => onSelectStyle(tag.code)}
              >
                <MaterialCommunityIcons
                  name={tag.iconName}
                  size={rf(15)}
                  color={isSelected ? COLORS.white : tag.color}
                />
                <Text
                  style={[
                    styles.styleChipText,
                    isSelected && { color: COLORS.white },
                    { fontSize: rf(12) },
                  ]}
                >
                  {tag.nameVi}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* BỘ SƯU TẬP THEO NHU CẦU */}
      <View>
        <Text style={[styles.sectionTitle, { fontSize: rf(13) }]}>
          BỘ SƯU TẬP THEO NHU CẦU THỰC TẾ
        </Text>
        <View style={styles.collectionRow}>
          <CollectionCard
            icon="laptop"
            backgroundColor="#1E3A8A"
            active={onlyWorkTable}
            title="Chạy Deadline Yên Tĩnh"
            subtitle="Bàn cao • Nhiều ổ điện"
            titleSize={rf(13)}
            iconSize={rf(22)}
            onPress={() => onApplyCollection("WORK_STUDY", !onlyWorkTable)}
          />
          <CollectionCard
            icon="tea"
            backgroundColor="#14532D"
            active={activeStyle === "MATCHA_TEA"}
            title="Matcha Kyoto Đậm Vị"
            subtitle="Coldwhisk • Umami mượt"
            titleSize={rf(13)}
            iconSize={rf(22)}
            onPress={() => onApplyCollection("MATCHA_TEA", false)}
          />
        </View>
      </View>

      {/* TIÊU ĐỀ DANH SÁCH */}
      <View style={styles.feedHeaderRow}>
        <Text style={[styles.sectionTitle, { fontSize: rf(13), marginBottom: 0, flex: 1 }]}>
          GỢI Ý HỢP GU CỦA BẠN ({resultCount} QUÁN)
        </Text>
        {hasActiveFilter ? (
          <TouchableOpacity onPress={onResetFilters}>
            <Text style={[styles.resetText, { fontSize: rf(12) }]}>Đặt lại bộ lọc</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const CollectionCard: React.FC<{
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  backgroundColor: string;
  active: boolean;
  title: string;
  subtitle: string;
  titleSize: number;
  iconSize: number;
  onPress: () => void;
}> = ({ icon, backgroundColor, active, title, subtitle, titleSize, iconSize, onPress }) => (
  <TouchableOpacity
    style={[styles.collectionCard, { backgroundColor }, active && styles.collectionCardActive]}
    onPress={onPress}
  >
    <MaterialCommunityIcons name={icon} size={iconSize} color={COLORS.white} />
    <Text style={[styles.collectionTitle, { fontSize: titleSize }]}>{title}</Text>
    <Text style={styles.collectionSub}>{subtitle}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingTop: 8,
    paddingBottom: 6,
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  greetingSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  greetingSub: {
    flexShrink: 1,
    color: COLORS.textMuted,
    fontWeight: "600",
  },
  greetingTitle: {
    fontWeight: "800",
    color: COLORS.textMain,
    marginTop: 2,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  searchInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.subtle,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textMain,
    paddingVertical: 0,
  },
  quickActionRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickMapShortcut: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: COLORS.subtle,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickShortcutText: {
    flexShrink: 1,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  quickAiShortcut: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickAiShortcutText: {
    flexShrink: 1,
    fontWeight: "700",
    color: COLORS.white,
  },
  sectionTitle: {
    fontWeight: "800",
    color: COLORS.textMuted,
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  styleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
  },
  styleChipText: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  collectionRow: {
    flexDirection: "row",
    gap: 10,
  },
  collectionCard: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    gap: 4,
  },
  collectionCardActive: {
    borderWidth: 3,
    borderColor: "#F59E0B",
  },
  collectionTitle: {
    color: COLORS.white,
    fontWeight: "800",
    marginTop: 2,
  },
  collectionSub: {
    color: "#E5E7EB",
    fontSize: 11,
  },
  feedHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 4,
  },
  resetText: {
    color: COLORS.accent,
    fontWeight: "700",
  },
});

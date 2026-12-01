import React from "react";
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../ui/Text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, RADIUS, SHADOW, SPACING, STYLE_TAGS_META } from "../../theme/theme";
import { NotificationBell } from "../ui/NotificationBell";

export interface HomeHeaderProps {
  userName?: string | null;
  avatarUrl?: string | null;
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

/** Tên gọi thân mật: chữ cuối của họ tên ("Đỗ Minh Tú" → "Tú"). */
function firstName(fullName?: string | null): string {
  const parts = fullName?.trim().split(/\s+/) ?? [];
  return parts.length > 0 ? parts[parts.length - 1] : "bạn";
}

/** Lời chào và icon theo buổi: sáng (5–11h), chiều (11–18h), tối. */
function greetingFor(hour: number): {
  text: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
} {
  if (hour >= 5 && hour < 11) return { text: "Chào buổi sáng", icon: "weather-sunny" };
  if (hour >= 11 && hour < 18) return { text: "Chào buổi chiều", icon: "coffee-outline" };
  return { text: "Chào buổi tối", icon: "weather-night" };
}

/**
 * Phần đầu feed Trang chủ (ListHeaderComponent): lời chào, ô tìm kiếm, hai lối tắt,
 * chip phong cách, bộ sưu tập theo nhu cầu và tiêu đề danh sách gợi ý.
 */
export const HomeHeader: React.FC<HomeHeaderProps> = ({
  userName,
  avatarUrl,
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
  const greeting = greetingFor(new Date().getHours());
  const hasActiveFilter = activeStyle !== "ALL" || onlyWorkTable || keyword.trim() !== "";

  return (
    <View style={styles.container}>
      <View style={styles.greetingRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.greetingSubRow}>
            <MaterialCommunityIcons name={greeting.icon} size={rf(15)} color={COLORS.textMuted} />
            <Text style={[styles.greetingSub, { fontSize: rf(13) }]} numberOfLines={1}>
              {greeting.text}, {firstName(userName)}
            </Text>
          </View>
          <Text style={[styles.greetingTitle, { fontSize: rf(26), lineHeight: rf(32) }]}>
            Hôm nay ngồi quán nào?
          </Text>
        </View>
        <View style={styles.headerActions}>
          <NotificationBell />
          <TouchableOpacity
            style={styles.avatarCircle}
            onPress={onOpenProfile}
            accessibilityLabel="Hồ sơ của tôi"
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={rf(18)} color={COLORS.primaryDark} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={rf(18)} color={COLORS.textMuted} />
        <TextInput
          style={[styles.searchInput, { fontSize: rf(14) }]}
          placeholder="Tìm quán, món, con phố…"
          placeholderTextColor={COLORS.textMuted}
          value={keyword}
          onChangeText={onKeywordChange}
          returnKeyType="search"
        />
        {keyword.length > 0 ? (
          <TouchableOpacity onPress={() => onKeywordChange("")} accessibilityLabel="Xoá tìm kiếm">
            <Ionicons name="close-circle" size={rf(18)} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.shortcutRow}>
        <TouchableOpacity style={styles.shortcut} onPress={onOpenMap}>
          <Ionicons name="map-outline" size={rf(16)} color={COLORS.accent} />
          <Text style={[styles.shortcutText, { fontSize: rf(13) }]} numberOfLines={1}>
            Quán quanh tôi
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shortcut} onPress={onOpenChat}>
          <Ionicons name="sparkles-outline" size={rf(16)} color={COLORS.accent} />
          <Text style={[styles.shortcutText, { fontSize: rf(13) }]} numberOfLines={1}>
            Hỏi trợ lý gu
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {STYLE_TAGS_META.map((tag) => {
          const isSelected = activeStyle === tag.code && !onlyWorkTable;
          return (
            <TouchableOpacity
              key={tag.code}
              style={[styles.styleChip, isSelected && styles.styleChipActive]}
              onPress={() => onSelectStyle(tag.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              <MaterialCommunityIcons
                name={tag.iconName}
                size={rf(15)}
                color={isSelected ? COLORS.onPrimary : tag.color}
              />
              <Text
                style={[
                  styles.styleChipText,
                  isSelected && styles.styleChipTextActive,
                  { fontSize: rf(12.5) },
                ]}
              >
                {tag.nameVi}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.collectionRow}>
        <CollectionCard
          icon="laptop"
          active={onlyWorkTable}
          title="Chạy deadline"
          subtitle="Yên tĩnh · bàn cao · nhiều ổ điện"
          titleSize={rf(14)}
          onPress={() => onApplyCollection("WORK_STUDY", !onlyWorkTable)}
        />
        <CollectionCard
          icon="tea"
          active={activeStyle === "MATCHA_TEA"}
          title="Matcha đậm vị"
          subtitle="Coldwhisk · umami mượt"
          titleSize={rf(14)}
          onPress={() => onApplyCollection("MATCHA_TEA", false)}
        />
      </View>

      <View style={styles.feedHeaderRow}>
        <Text style={[styles.feedTitle, { fontSize: rf(19) }]}>
          Gợi ý cho bạn <Text style={styles.feedCount}>· {resultCount} quán</Text>
        </Text>
        {hasActiveFilter ? (
          <TouchableOpacity onPress={onResetFilters}>
            <Text style={[styles.resetText, { fontSize: rf(13) }]}>Bỏ lọc</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const CollectionCard: React.FC<{
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  active: boolean;
  title: string;
  subtitle: string;
  titleSize: number;
  onPress: () => void;
}> = ({ icon, active, title, subtitle, titleSize, onPress }) => (
  <TouchableOpacity
    style={[styles.collectionCard, active && styles.collectionCardActive]}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected: active }}
  >
    <View style={styles.collectionIcon}>
      <MaterialCommunityIcons name={icon} size={20} color={COLORS.accent} />
    </View>
    <Text style={[styles.collectionTitle, { fontSize: titleSize }]}>{title}</Text>
    <Text style={styles.collectionSub} numberOfLines={2}>
      {subtitle}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xxs,
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  greetingSubRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  greetingSub: { flexShrink: 1, color: COLORS.textMuted, fontWeight: "500" },
  greetingTitle: { fontWeight: "800", color: COLORS.textMain, marginTop: 2 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    minHeight: 52,
    gap: SPACING.xs,
    ...SHADOW.card,
  },
  searchInput: { flex: 1, color: COLORS.textMain, paddingVertical: 12 },
  shortcutRow: { flexDirection: "row", gap: SPACING.xs },
  shortcut: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingVertical: 11,
  },
  shortcutText: { flexShrink: 1, fontWeight: "600", color: COLORS.textMain },
  chipRow: { gap: SPACING.xs, paddingVertical: 2 },
  styleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  styleChipActive: { backgroundColor: COLORS.textMain, borderColor: COLORS.textMain },
  styleChipText: { fontWeight: "600", color: COLORS.textMain },
  styleChipTextActive: { color: COLORS.onPrimary },
  collectionRow: { flexDirection: "row", gap: SPACING.sm },
  collectionCard: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.subtle,
    borderWidth: 1.5,
    borderColor: COLORS.subtle,
    gap: 2,
  },
  collectionCardActive: { backgroundColor: COLORS.brandSoft, borderColor: COLORS.brand },
  collectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  collectionTitle: { color: COLORS.textMain, fontWeight: "700" },
  collectionSub: { color: COLORS.textMuted, fontSize: 12 },
  feedHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.xs,
    marginTop: SPACING.xxs,
  },
  feedTitle: { flex: 1, fontWeight: "800", color: COLORS.textMain },
  feedCount: { fontWeight: "500", color: COLORS.textMuted },
  resetText: { color: COLORS.accent, fontWeight: "600" },
});

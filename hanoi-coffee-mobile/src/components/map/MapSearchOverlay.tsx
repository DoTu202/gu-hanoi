import React, { ReactNode, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../ui/Text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { MapAmenityFilters } from "../../hooks/useMapShops";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, STYLE_TAGS_META } from "../../theme/theme";

export interface MapSearchOverlayProps {
  keyword: string;
  onKeywordChange: (next: string) => void;
  resultCount: number;
  loading: boolean;
  activeStyle: string;
  onSelectStyle: (styleCode: string) => void;
  amenities: MapAmenityFilters;
  activeAmenityCount: number;
  onToggleAmenity: (key: keyof MapAmenityFilters) => void;
  onClearFilters: () => void;
  showSearchAreaButton: boolean;
  onSearchThisArea: () => void;
}

/**
 * Lớp phủ phía trên bản đồ: ô tìm kiếm + số quán, dải phong cách,
 * hàng tiện ích (thu gọn được) và nút "Tìm quán tại khu vực này".
 */
export const MapSearchOverlay: React.FC<MapSearchOverlayProps> = ({
  keyword,
  onKeywordChange,
  resultCount,
  loading,
  activeStyle,
  onSelectStyle,
  amenities,
  activeAmenityCount,
  onToggleAmenity,
  onClearFilters,
  showSearchAreaButton,
  onSearchThisArea,
}) => {
  const insets = useSafeAreaInsets();
  const { rf, contentMaxWidth } = useResponsive();
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const filterHighlighted = showFilters || activeAmenityCount > 0;
  const hasAnyFilter = activeAmenityCount > 0 || activeStyle !== "ALL" || keyword.length > 0;

  const amenityChips: Array<{
    key: keyof MapAmenityFilters;
    label: string;
    renderIcon: (active: boolean) => ReactNode;
  }> = [
    {
      key: "openNow",
      label: "Đang mở cửa",
      renderIcon: (active) => (
        <Ionicons name="time-outline" size={rf(13)} color={active ? COLORS.white : COLORS.success} />
      ),
    },
    {
      key: "needsWorkTable",
      label: "Bàn cao & Nhiều ổ điện",
      renderIcon: (active) => (
        <MaterialCommunityIcons
          name="laptop"
          size={rf(13)}
          color={active ? COLORS.white : COLORS.primary}
        />
      ),
    },
    {
      key: "hasCarParking",
      label: "Đỗ ô tô",
      renderIcon: (active) => (
        <Ionicons name="car-outline" size={rf(14)} color={active ? COLORS.white : COLORS.primary} />
      ),
    },
    {
      key: "isPetFriendly",
      label: "Pet-friendly",
      renderIcon: (active) => (
        <Ionicons name="paw-outline" size={rf(13)} color={active ? COLORS.white : COLORS.primary} />
      ),
    },
  ];

  return (
    <View style={[styles.overlay, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
      <View style={[styles.searchBox, { maxWidth: contentMaxWidth }]}>
        <Ionicons name="search-outline" size={rf(17)} color={COLORS.textMuted} />
        <TextInput
          style={[styles.searchInput, { fontSize: rf(13) }]}
          placeholder="Tìm quán, phố, Matcha, Cold Brew..."
          placeholderTextColor={COLORS.textMuted}
          value={keyword}
          onChangeText={onKeywordChange}
        />
        {keyword.length > 0 ? (
          <TouchableOpacity onPress={() => onKeywordChange("")}>
            <Ionicons name="close-circle" size={rf(18)} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
        <View style={styles.countBadge}>
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Text style={styles.countBadgeText}>{resultCount} quán</Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterToggleBtn, filterHighlighted && styles.filterToggleBtnActive]}
          onPress={() => setShowFilters((prev) => !prev)}
        >
          <Ionicons
            name="options-outline"
            size={rf(16)}
            color={filterHighlighted ? COLORS.white : COLORS.primary}
          />
          {activeAmenityCount > 0 ? (
            <View style={styles.filterCountDot}>
              <Text style={styles.filterCountDotText}>{activeAmenityCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {STYLE_TAGS_META.map((tag) => {
          const active = activeStyle === tag.code;
          return (
            <TouchableOpacity
              key={tag.code}
              style={[
                styles.styleChip,
                active && { backgroundColor: tag.color, borderColor: tag.color },
              ]}
              onPress={() => onSelectStyle(tag.code)}
            >
              <MaterialCommunityIcons
                name={tag.iconName}
                size={rf(13)}
                color={active ? COLORS.white : tag.color}
              />
              <Text style={[styles.chipText, active && { color: COLORS.white }]}>
                {tag.nameVi}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {showFilters ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {amenityChips.map(({ key, label, renderIcon }) => {
            const active = amenities[key];
            return (
              <TouchableOpacity
                key={key}
                style={[styles.amenityChip, active && styles.amenityChipActive]}
                onPress={() => onToggleAmenity(key)}
              >
                {renderIcon(active)}
                <Text style={[styles.chipText, active && { color: COLORS.white }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
          {hasAnyFilter ? (
            <TouchableOpacity style={styles.resetChip} onPress={onClearFilters}>
              <Ionicons name="refresh-outline" size={rf(13)} color={COLORS.danger} />
              <Text style={styles.resetChipText}>Xóa lọc</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      ) : null}

      {showSearchAreaButton ? (
        <TouchableOpacity
          style={styles.searchAreaBtn}
          onPress={onSearchThisArea}
          activeOpacity={0.9}
        >
          <Ionicons name="compass-outline" size={15} color={COLORS.white} />
          <Text style={styles.searchAreaBtnText}>Tìm quán tại khu vực này</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 8,
  },
  searchBox: {
    width: "92%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 7,
    gap: 8,
    shadowColor: COLORS.textMain,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textMain,
    paddingVertical: 4,
  },
  countBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    minWidth: 48,
    alignItems: "center",
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.primary,
  },
  filterToggleBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  filterToggleBtnActive: {
    backgroundColor: COLORS.primary,
  },
  filterCountDot: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  filterCountDotText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: "700",
  },
  chipRow: {
    paddingHorizontal: 16,
    gap: 6,
  },
  styleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amenityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amenityChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  resetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.dangerSoft,
  },
  resetChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.danger,
  },
  searchAreaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: COLORS.textMain,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  searchAreaBtnText: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: "700",
  },
});

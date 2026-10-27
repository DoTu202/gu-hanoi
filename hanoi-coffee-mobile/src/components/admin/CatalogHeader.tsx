import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../ui/Text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { CatalogStatusFilter } from "../../hooks/useAdminCatalog";
import { COLORS } from "../../theme/theme";

export interface CatalogHeaderProps {
  totalCount: number;
  publishedCount: number;
  closedCount: number;
  verifiedOwnersCount: number;
  statusFilter: CatalogStatusFilter;
  onStatusFilterChange: (next: CatalogStatusFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (next: string) => void;
  onPressCreate: () => void;
}

/** Header Danh mục Admin: tiêu đề, nút Tạo quán, dải KPI lọc trạng thái và ô tìm kiếm. */
export const CatalogHeader: React.FC<CatalogHeaderProps> = ({
  totalCount,
  publishedCount,
  closedCount,
  verifiedOwnersCount,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  onPressCreate,
}) => {
  const insets = useSafeAreaInsets();
  const { rf, horizontalPadding } = useResponsive();

  const kpis: Array<{
    filter: CatalogStatusFilter;
    value: number;
    label: string;
    color: string;
  }> = [
    { filter: "ALL", value: totalCount, label: "Tổng số quán", color: COLORS.textMain },
    { filter: "PUBLISHED", value: publishedCount, label: "Đang hiển thị", color: COLORS.success },
    { filter: "TEMPORARILY_CLOSED", value: closedCount, label: "Đang ẩn", color: COLORS.warning },
  ];

  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + 10, paddingHorizontal: horizontalPadding },
      ]}
    >
      <StatusBar style="dark" />
      <View style={styles.headerTop}>
        <View style={styles.titleCol}>
          <Text style={[styles.kicker, { fontSize: rf(10.5) }]} numberOfLines={1}>
            Quản trị
          </Text>
          <Text
            style={[styles.title, { fontSize: rf(20), lineHeight: rf(25) }]}
            numberOfLines={2}
          >
            Danh mục {totalCount} quán
          </Text>
        </View>
        <TouchableOpacity
          style={styles.directCreateBtn}
          onPress={onPressCreate}
          activeOpacity={0.85}
        >
          <Ionicons name="add-circle" size={16} color={COLORS.onPrimary} />
          <Text style={styles.directCreateBtnText}>Tạo quán</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.kpiRow}>
        {kpis.map((kpi) => (
          <TouchableOpacity
            key={kpi.filter}
            style={[styles.kpiPill, statusFilter === kpi.filter && styles.kpiPillActive]}
            onPress={() => onStatusFilterChange(kpi.filter)}
          >
            <Text style={[styles.kpiPillVal, { color: kpi.color }]}>{kpi.value}</Text>
            <Text
              style={styles.kpiPillLbl}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {kpi.label}
            </Text>
          </TouchableOpacity>
        ))}
        <View style={styles.kpiPill}>
          <Text style={[styles.kpiPillVal, { color: COLORS.accent }]}>{verifiedOwnersCount}</Text>
          <Text
            style={styles.kpiPillLbl}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Có chủ quán
          </Text>
        </View>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={16} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={onSearchQueryChange}
          placeholder="Tìm theo tên quán, đường phố hoặc quận..."
          placeholderTextColor={COLORS.textMuted}
        />
        {searchQuery.length > 0 ? (
          <TouchableOpacity onPress={() => onSearchQueryChange("")}>
            <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.background,
    paddingBottom: 12,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  kicker: {
    fontWeight: "600",
    color: COLORS.accent,
  },
  title: {
    fontWeight: "700",
    color: COLORS.textMain,
    marginTop: 2,
    letterSpacing: -0.2,
  },
  directCreateBtn: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  directCreateBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  kpiPill: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiPillActive: {
    borderColor: COLORS.brand,
    backgroundColor: COLORS.brandSoft,
  },
  kpiPillVal: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  kpiPillLbl: {
    fontSize: 10.5,
    color: COLORS.textMuted,
    marginTop: 1,
    fontWeight: "600",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.textMain,
  },
});

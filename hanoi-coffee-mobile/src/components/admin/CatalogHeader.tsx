import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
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

/** Header tối của Danh mục Admin: tiêu đề, nút Tạo trực tiếp, dải KPI lọc trạng thái và ô tìm kiếm. */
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
    { filter: "ALL", value: totalCount, label: "Tổng số quán", color: COLORS.white },
    { filter: "PUBLISHED", value: publishedCount, label: "Đang hiển thị", color: "#6EE7B7" },
    { filter: "TEMPORARILY_CLOSED", value: closedCount, label: "Tạm đóng", color: "#FDE68A" },
  ];

  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + 10, paddingHorizontal: horizontalPadding },
      ]}
    >
      <StatusBar style="light" />
      <View style={styles.headerTop}>
        <View style={styles.titleCol}>
          <Text style={[styles.kicker, { fontSize: rf(10.5) }]} numberOfLines={1}>
            POSTGIS MASTER CATALOG
          </Text>
          <Text
            style={[styles.title, { fontSize: rf(20), lineHeight: rf(25) }]}
            numberOfLines={2}
          >
            Quản Trị {totalCount || 95} Quán Hà Nội
          </Text>
        </View>
        <TouchableOpacity
          style={styles.directCreateBtn}
          onPress={onPressCreate}
          activeOpacity={0.85}
        >
          <Ionicons name="add-circle" size={16} color={COLORS.textMain} />
          <Text style={styles.directCreateBtnText}>Tạo Trực Tiếp</Text>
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
          <Text style={[styles.kpiPillVal, { color: "#FDBA74" }]}>{verifiedOwnersCount}</Text>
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
        <Ionicons name="search" size={16} color="#D8C8B8" />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={onSearchQueryChange}
          placeholder="Tìm theo tên quán, đường phố hoặc quận..."
          placeholderTextColor="#B09E8C"
        />
        {searchQuery.length > 0 ? (
          <TouchableOpacity onPress={() => onSearchQueryChange("")}>
            <Ionicons name="close-circle" size={16} color="#D8C8B8" />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.textMain,
    paddingBottom: 14,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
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
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.9,
  },
  title: {
    fontWeight: "800",
    color: COLORS.white,
    marginTop: 3,
    letterSpacing: -0.2,
  },
  directCreateBtn: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FDE68A",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  directCreateBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  kpiPill: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  kpiPillActive: {
    borderColor: "#FDE68A",
    backgroundColor: "rgba(253, 230, 138, 0.14)",
  },
  kpiPillVal: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.white,
  },
  kpiPillLbl: {
    fontSize: 10.5,
    color: "#D8C8B8",
    marginTop: 1,
    fontWeight: "600",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.white,
  },
});

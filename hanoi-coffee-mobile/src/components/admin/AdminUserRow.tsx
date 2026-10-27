import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";
import { AdminUserItem, UserRole } from "../../types/api.types";
import { formatShortDate } from "../../utils/formatters";

export const ROLE_META: Record<UserRole, { label: string; color: string; bg: string }> = {
  USER: { label: "Khách hàng", color: COLORS.info, bg: COLORS.infoSoft },
  SHOP_OWNER: { label: "Chủ quán", color: COLORS.warning, bg: COLORS.warningSoft },
  ADMIN: { label: "Admin", color: COLORS.info, bg: COLORS.infoSoft },
};

export interface AdminUserRowProps {
  user: AdminUserItem;
  /** Ẩn nút hành động (tài khoản của chính Admin đang đăng nhập hoặc đã bị xoá). */
  readOnly?: boolean;
  disabled?: boolean;
  onToggleActive: (user: AdminUserItem) => void;
  onChangeRole: (user: AdminUserItem) => void;
}

/** Một dòng người dùng trong màn quản lý của Admin. */
export const AdminUserRow: React.FC<AdminUserRowProps> = React.memo(
  ({ user, readOnly = false, disabled = false, onToggleActive, onChangeRole }) => {
    const role = ROLE_META[user.role];
    const statusLabel = user.deletedAt
      ? "Đã xoá tài khoản"
      : user.isActive
        ? "Đang hoạt động"
        : "Đang bị khoá";
    const statusColor = user.deletedAt
      ? COLORS.textMuted
      : user.isActive
        ? COLORS.success
        : COLORS.danger;

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>
              {user.fullName}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user.email}
            </Text>
          </View>
          <View style={[styles.roleBadge, { backgroundColor: role.bg }]}>
            <Text style={[styles.roleText, { color: role.color }]}>{role.label}</Text>
          </View>
        </View>

        <Text style={styles.meta}>
          <Text style={{ color: statusColor, fontWeight: "700" }}>{statusLabel}</Text>
          {` • Tham gia ${formatShortDate(user.createdAt)} • ${user._count.reviews} đánh giá`}
          {user._count.ownedShops > 0 ? ` • ${user._count.ownedShops} quán` : ""}
        </Text>
        {user.businessName ? (
          <Text style={styles.meta}>Doanh nghiệp: {user.businessName}</Text>
        ) : null}

        {readOnly ? null : (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionBtn}
              disabled={disabled}
              onPress={() => onChangeRole(user)}
            >
              <Ionicons name="swap-horizontal" size={14} color={COLORS.primary} />
              <Text style={[styles.actionText, { color: COLORS.primary }]}>Đổi vai trò</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              disabled={disabled}
              onPress={() => onToggleActive(user)}
            >
              <Ionicons
                name={user.isActive ? "lock-closed-outline" : "lock-open-outline"}
                size={14}
                color={user.isActive ? COLORS.danger : COLORS.success}
              />
              <Text
                style={[
                  styles.actionText,
                  { color: user.isActive ? COLORS.danger : COLORS.success },
                ]}
              >
                {user.isActive ? "Khoá tài khoản" : "Mở khoá"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 14.5, fontWeight: "700", color: COLORS.textMain },
  email: { fontSize: 12, color: COLORS.textMuted },
  roleBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  roleText: { fontSize: 11, fontWeight: "700" },
  meta: { fontSize: 11.5, color: COLORS.textMuted, lineHeight: 16 },
  actionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  actionText: { fontSize: 12, fontWeight: "700" },
});

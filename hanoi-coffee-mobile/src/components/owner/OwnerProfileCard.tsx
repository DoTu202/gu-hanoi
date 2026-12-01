import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { UserAvatarSvg } from "../BrandSvgLogo";
import { COLORS, RADIUS, SHADOW, SPACING } from "../../theme/theme";

export interface OwnerProfileCardProps {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  /** Số quán đang quản lý. */
  shopCount: number;
  /** Số hội thoại khách đang chờ quán trả lời. */
  unrepliedCount: number;
}

/** Thẻ hồ sơ Chủ quán ở tab Tài khoản: avatar, danh tính và hai chỉ số thật. */
export const OwnerProfileCard: React.FC<OwnerProfileCardProps> = ({
  fullName,
  email,
  avatarUrl,
  shopCount,
  unrepliedCount,
}) => (
  <View style={styles.card}>
    <View style={styles.topRow}>
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
      ) : (
        <UserAvatarSvg seedName={fullName || "MerchantOwner"} size={52} />
      )}
      <View style={{ flex: 1, marginLeft: SPACING.sm }}>
        {shopCount > 0 ? (
          <View style={styles.roleTag}>
            <MaterialCommunityIcons name="check-decagram" size={13} color={COLORS.accent} />
            <Text style={styles.roleTagText}>Chủ quán đã xác thực</Text>
          </View>
        ) : null}
        <Text style={styles.ownerName}>{fullName || "Chủ quán"}</Text>
        {email ? <Text style={styles.ownerEmail}>{email}</Text> : null}
      </View>
    </View>

    <View style={styles.metricsRow}>
      <View style={styles.metricBox}>
        <Text style={styles.metricValue}>{shopCount}</Text>
        <Text style={styles.metricLabel}>Quán đang quản lý</Text>
      </View>
      <View style={styles.metricDivider} />
      <View style={styles.metricBox}>
        <Text
          style={[
            styles.metricValue,
            { color: unrepliedCount > 0 ? COLORS.accent : COLORS.success },
          ]}
        >
          {unrepliedCount}
        </Text>
        <Text style={styles.metricLabel}>Tin nhắn chờ trả lời</Text>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  avatarImage: { width: 52, height: 52, borderRadius: 26 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.card,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  roleTag: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 2 },
  roleTagText: { fontSize: 12, fontWeight: "600", color: COLORS.accent },
  ownerName: { fontSize: 17, fontWeight: "700", color: COLORS.textMain },
  ownerEmail: { fontSize: 13, color: COLORS.textMuted, marginTop: 1 },
  metricsRow: { flexDirection: "row", alignItems: "center", paddingTop: SPACING.sm },
  metricBox: { flex: 1, alignItems: "center" },
  metricDivider: { width: 1, height: 26, backgroundColor: COLORS.border },
  metricValue: { fontSize: 18, fontWeight: "700", color: COLORS.textMain },
  metricLabel: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
});

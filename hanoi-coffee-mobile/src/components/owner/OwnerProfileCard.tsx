import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { UserAvatarSvg } from "../BrandSvgLogo";
import { COLORS } from "../../theme/theme";

export interface OwnerProfileCardProps {
  fullName?: string | null;
  email?: string | null;
  unrepliedCount: number;
}

/** Thẻ hồ sơ Chủ quán trong Hộp thư CSKH: avatar, danh tính và chỉ số phản hồi. */
export const OwnerProfileCard: React.FC<OwnerProfileCardProps> = ({
  fullName,
  email,
  unrepliedCount,
}) => (
  <View style={styles.card}>
    <View style={styles.topRow}>
      <UserAvatarSvg seedName={fullName || "MerchantOwner"} size={52} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <View style={styles.roleTag}>
          <MaterialCommunityIcons name="check-decagram" size={13} color={COLORS.accent} />
          <Text style={styles.roleTagText}>VERIFIED MERCHANT · CHỦ QUÁN</Text>
        </View>
        <Text style={styles.ownerName}>{fullName || "Chủ Quán Cà Phê"}</Text>
        <Text style={styles.ownerEmail}>{email || "owner@hanoicoffee.vn"}</Text>
      </View>
    </View>

    <View style={styles.metricsRow}>
      <View style={styles.metricBox}>
        <Text style={styles.metricValue}>98%</Text>
        <Text style={styles.metricLabel}>Tỉ lệ phản hồi</Text>
      </View>
      <View style={styles.metricDivider} />
      <View style={styles.metricBox}>
        <Text style={styles.metricValue}>&lt; 5 phút</Text>
        <Text style={styles.metricLabel}>Thời gian TB</Text>
      </View>
      <View style={styles.metricDivider} />
      <View style={styles.metricBox}>
        <Text
          style={[
            styles.metricValue,
            { color: unrepliedCount > 0 ? COLORS.accent : COLORS.success },
          ]}
        >
          {unrepliedCount} tin
        </Text>
        <Text style={styles.metricLabel}>Chờ trả lời</Text>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  roleTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
    letterSpacing: 0.5,
  },
  ownerName: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  ownerEmail: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
  },
  metricBox: {
    flex: 1,
    alignItems: "center",
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.border,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  metricLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

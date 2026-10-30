import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";

export interface ProfileHeaderProps {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
}

/** Chữ cái đầu của tên gọi (chữ cuối họ tên), "?" khi chưa có tên. */
function initialOf(fullName?: string | null): string {
  const parts = fullName?.trim().split(/\s+/) ?? [];
  return parts.length > 0 && parts[parts.length - 1] ? parts[parts.length - 1][0].toUpperCase() : "?";
}

/** Đầu màn Hồ sơ (nền sáng): avatar + tên + email thành viên. */
export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  fullName,
  email,
  avatarUrl,
}) => {
  const insets = useSafeAreaInsets();
  const { rf, horizontalPadding } = useResponsive();

  return (
    <View
      style={[
        styles.banner,
        { paddingTop: insets.top + 10, paddingHorizontal: horizontalPadding },
      ]}
    >
      <StatusBar style="dark" />
      <View style={styles.topRow}>
        <View style={styles.avatarBox}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={[styles.initial, { fontSize: rf(26) }]}>{initialOf(fullName)}</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.kickerRow}>
            <MaterialCommunityIcons name="shield-check" size={13} color={COLORS.accent} />
            <Text style={styles.kickerText}>Thành viên Gu Hà Nội</Text>
          </View>
          <Text style={[styles.title, { fontSize: rf(22) }]}>
            {fullName || "Bạn"}
          </Text>
          <Text style={styles.subtitle}>{email}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    width: "100%",
    backgroundColor: COLORS.background,
    paddingBottom: 14,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 3,
    borderColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  initial: { fontWeight: "800", color: COLORS.primaryDark },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  kickerText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
  },
  title: {
    fontWeight: "800",
    color: COLORS.textMain,
  },
  subtitle: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 1,
  },
});

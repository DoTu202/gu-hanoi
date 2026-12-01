import React from "react";
import { ActivityIndicator, Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";

export interface ProfileHeaderProps {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  /** Có thì avatar bấm được (đổi ảnh đại diện) và hiện biểu tượng máy ảnh. */
  onPressAvatar?: () => void;
  avatarBusy?: boolean;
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
  onPressAvatar,
  avatarBusy,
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
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onPressAvatar}
          disabled={!onPressAvatar || avatarBusy}
          accessibilityRole="button"
          accessibilityLabel="Đổi ảnh đại diện"
        >
          <View style={styles.avatarBox}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.initial, { fontSize: rf(26) }]}>{initialOf(fullName)}</Text>
            )}
            {avatarBusy ? (
              <View style={styles.busyOverlay}>
                <ActivityIndicator color={COLORS.white} />
              </View>
            ) : null}
          </View>
          {onPressAvatar ? (
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={12} color={COLORS.white} />
            </View>
          ) : null}
        </TouchableOpacity>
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
  busyOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.brand,
    borderWidth: 2,
    borderColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
  },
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

import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";

export interface ProfileHeaderProps {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
}

/** Banner espresso đầu màn Hồ sơ: avatar + tên + email thành viên. */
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
      <StatusBar style="light" />
      <View style={styles.topRow}>
        <View style={styles.avatarBox}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person" size={26} color={COLORS.white} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.kickerRow}>
            <MaterialCommunityIcons name="shield-check" size={13} color="#FDE68A" />
            <Text style={styles.kickerText}>THÀNH VIÊN GU HÀ NỘI</Text>
          </View>
          <Text style={[styles.title, { fontSize: rf(19) }]}>
            {fullName || "Khách Hàng Gu Cà Phê"}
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
    backgroundColor: COLORS.textMain,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.accent,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  kickerText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  title: {
    fontWeight: "800",
    color: COLORS.white,
  },
  subtitle: {
    fontSize: 12,
    color: "#D4C7BC",
    marginTop: 1,
  },
});

import React, { useState } from "react";
import { Image, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { GuLogo } from "../brand/GuLogo";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, RADIUS, SPACING } from "../../theme/theme";

const HERO = require("../../../assets/welcome-hero.jpg");
/** Tỉ lệ ảnh (cao / rộng) của `welcome-hero.jpg` (900 × 1124). */
const HERO_RATIO = 1124 / 900;
/** Phần dưới ảnh (từ 74% chiều cao) đã được làm mờ dần sang màu nền (`COLORS.background`). */
const HERO_FADE_START = 0.74;

export interface WelcomeHeroProps {
  onLogin: () => void;
  onRegister: () => void;
}

/**
 * Màn chào: ảnh pha cà phê ở phần trên, mờ dần sang màu nền; logo, lời giới thiệu và 2 nút ở dưới.
 * Trên màn hình thấp, ảnh trượt lên để phần mờ luôn nằm ngay dưới nội dung (không che bình
 * cà phê ở đáy ảnh).
 */
export const WelcomeHero: React.FC<WelcomeHeroProps> = ({ onLogin, onRegister }) => {
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [contentHeight, setContentHeight] = useState<number>(0);
  const padX = Math.max(horizontalPadding, 20);

  const imageHeight = width * HERO_RATIO;
  const imageTop = Math.min(0, height - contentHeight - imageHeight * HERO_FADE_START);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <Image
        source={HERO}
        style={[styles.image, { width, height: imageHeight, top: imageTop }]}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      <View
        style={[
          styles.content,
          {
            paddingHorizontal: padX,
            paddingBottom: Math.max(insets.bottom, SPACING.md),
            maxWidth: contentMaxWidth,
          },
        ]}
        onLayout={(e) => setContentHeight(e.nativeEvent.layout.height)}
      >
        <GuLogo variant="lockup" size={rf(36)} />
        <Text style={[styles.headline, { fontSize: rf(26), lineHeight: rf(32) }]}>
          Tìm quán cà phê hợp gu giữa lòng Hà Nội
        </Text>
        <Text style={[styles.tagline, { fontSize: rf(14), lineHeight: rf(21) }]}>
          75+ quán specialty, chỗ làm việc và hẹn hò được tuyển chọn, kèm bản đồ và trợ lý gợi ý
          theo gu của bạn.
        </Text>

        <TouchableOpacity style={styles.primaryBtn} onPress={onLogin} activeOpacity={0.85}>
          <Text style={styles.primaryText}>Đăng nhập</Text>
          <Ionicons name="arrow-forward" size={18} color={COLORS.onPrimary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onRegister} activeOpacity={0.85}>
          <Text style={styles.secondaryText}>Tạo tài khoản mới</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background, justifyContent: "flex-end" },
  image: { position: "absolute", left: 0 },
  content: {
    width: "100%",
    alignSelf: "center",
    gap: SPACING.sm,
  },
  headline: { fontWeight: "800", color: COLORS.textMain, marginTop: SPACING.xs },
  tagline: { color: COLORS.textMuted },
  primaryBtn: {
    marginTop: SPACING.xs,
    minHeight: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
  },
  primaryText: { fontSize: 16, fontWeight: "700", color: COLORS.onPrimary },
  secondaryBtn: {
    minHeight: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { fontSize: 16, fontWeight: "700", color: COLORS.textMain },
});

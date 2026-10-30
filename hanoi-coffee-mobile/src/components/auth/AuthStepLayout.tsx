import React, { ReactNode, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../ui/Text";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, RADIUS, SHADOW, SPACING } from "../../theme/theme";

/** Khớp với cooldown gửi lại mã của backend. */
export const RESEND_COOLDOWN_SECONDS = 60;

interface AuthStepLayoutProps {
  title: string;
  subtitle: string;
  onBack: () => void;
  children: ReactNode;
}

/** Khung chung của các màn phụ khi chưa đăng nhập (quên mật khẩu, xác minh email). */
export const AuthStepLayout: React.FC<AuthStepLayoutProps> = ({ title, subtitle, onBack, children }) => {
  const { contentMaxWidth, horizontalPadding, rf } = useResponsive();
  const padX = Math.max(horizontalPadding, 20);
  const formWidth = Math.min(contentMaxWidth, 440);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <View style={[styles.topNav, { paddingHorizontal: padX }]}>
        <View style={[styles.topNavInner, { maxWidth: formWidth }]}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} accessibilityLabel="Quay lại">
            <Ionicons name="chevron-back" size={20} color={COLORS.textMain} />
          </TouchableOpacity>
        </View>
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingHorizontal: padX }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.column, { maxWidth: formWidth }]}>
            <View style={styles.heading}>
              <Text style={[styles.title, { fontSize: rf(26), lineHeight: rf(32) }]}>{title}</Text>
              <Text style={[styles.subtitle, { fontSize: rf(14), lineHeight: rf(20) }]}>{subtitle}</Text>
            </View>
            <View style={styles.formCard}>{children}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

/**
 * "Gửi lại mã" có đếm ngược. Đổi `startedAt` (vd. `Date.now()` sau mỗi lần gửi) để bắt đầu lại
 * từ `RESEND_COOLDOWN_SECONDS`.
 */
export const ResendCodeButton: React.FC<{
  startedAt: number;
  disabled?: boolean;
  onPress: () => void;
}> = ({ startedAt, disabled = false, onPress }) => {
  const [cooldown, setCooldown] = useState<number>(RESEND_COOLDOWN_SECONDS);

  useEffect(() => setCooldown(RESEND_COOLDOWN_SECONDS), [startedAt]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  return (
    <TouchableOpacity onPress={onPress} disabled={cooldown > 0 || disabled} hitSlop={6} style={styles.resendRow}>
      <Text style={[styles.link, cooldown > 0 && styles.linkDisabled]}>
        {cooldown > 0 ? `Gửi lại mã sau ${cooldown} giây` : "Gửi lại mã"}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  topNav: { width: "100%", alignItems: "center", paddingVertical: SPACING.xs },
  topNavInner: { width: "100%", flexDirection: "row", alignItems: "center" },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { alignItems: "center", paddingTop: SPACING.sm, paddingBottom: SPACING.xxl },
  column: { width: "100%", gap: SPACING.md },
  heading: { gap: SPACING.xxs },
  title: { fontWeight: "800", color: COLORS.textMain },
  subtitle: { color: COLORS.textMuted },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    ...SHADOW.card,
  },
  resendRow: { alignItems: "center" },
  link: { fontSize: 13, fontWeight: "700", color: COLORS.accent },
  linkDisabled: { color: COLORS.textMuted, fontWeight: "600" },
});

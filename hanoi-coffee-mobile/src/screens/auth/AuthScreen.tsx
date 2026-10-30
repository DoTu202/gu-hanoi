import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../components/ui/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { isEmailNotVerifiedError } from "../../api/authErrors";
import type { RootStackNavigation } from "../../navigation/types";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS, RADIUS, SHADOW, SPACING } from "../../theme/theme";
import { API_BASE_URL } from "../../api/client";
import { UserRole } from "../../types/api.types";
import { getPasswordProblem, PASSWORD_HINT } from "../../utils/password";
import { isGoogleSignInAvailable, signInWithGoogle } from "../../auth/googleSignIn";
import { GuLogo } from "../../components/brand/GuLogo";
import { PrimaryButton, SegmentedControl, SegmentOption } from "../../components/ui";
import {
  AuthInputField,
  DemoAccountsPanel,
  RoleOptionCard,
  WelcomeHero,
} from "../../components/auth";

type AuthStep = "welcome" | "auth";
type AuthMode = "LOGIN" | "REGISTER";

const MODE_OPTIONS: SegmentOption<AuthMode>[] = [
  { value: "LOGIN", label: "Đăng nhập", icon: "log-in-outline" },
  { value: "REGISTER", label: "Đăng ký", icon: "person-add-outline" },
];

const DEMO_PASSWORD = "Password@123";

/** Lỗi mạng: bản dev chỉ ra URL backend đang gọi; bản phát hành dùng lời nhắn cho người dùng. */
function connectionErrorMessage(): string {
  return __DEV__
    ? `Không thể kết nối tới Backend (${API_BASE_URL}). Hãy đảm bảo NestJS đang chạy ở cổng 3000!`
    : "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.";
}

export const AuthScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const { login, register, loginWithGoogle } = useAuth();
  const { rf, contentMaxWidth, horizontalPadding } = useResponsive();

  const [step, setStep] = useState<AuthStep>("welcome");
  const [mode, setMode] = useState<AuthMode>("LOGIN");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<UserRole>("USER");
  const [businessName, setBusinessName] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const padX = Math.max(horizontalPadding, 20);
  const formWidth = Math.min(contentMaxWidth, 440);

  const openAuth = (nextMode: AuthMode) => {
    setMode(nextMode);
    setStep("auth");
  };

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    if (mode === "REGISTER") {
      if (!fullName.trim()) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập Họ và tên của bạn.");
        return;
      }
      if (selectedRole === "SHOP_OWNER" && !businessName.trim()) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập Tên quán của bạn.");
        return;
      }
      const passwordProblem = getPasswordProblem(password);
      if (passwordProblem) {
        Alert.alert("Mật khẩu chưa hợp lệ", passwordProblem);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "LOGIN") {
        await login(email.trim(), password);
      } else {
        const pending = await register({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          role: selectedRole,
          businessName: selectedRole === "SHOP_OWNER" ? businessName.trim() : undefined,
        });
        navigation.navigate("VerifyEmail", { email: pending.email });
      }
    } catch (err: any) {
      // Đúng mật khẩu nhưng chưa xác minh: server vừa gửi mã, chuyển sang màn nhập mã.
      if (isEmailNotVerifiedError(err)) {
        navigation.navigate("VerifyEmail", { email: err.response.data.email ?? email.trim() });
        return;
      }
      const msg = err?.response?.data?.message || connectionErrorMessage();
      Alert.alert(
        mode === "LOGIN" ? "Đăng nhập chưa thành công" : "Đăng ký chưa thành công",
        Array.isArray(msg) ? msg.join("\n") : String(msg),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    // Vai trò và tên quán chỉ dùng khi tài khoản Google này chưa có ở Gu Hà Nội.
    const role = mode === "REGISTER" ? selectedRole : undefined;
    if (role === "SHOP_OWNER" && !businessName.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập Tên quán của bạn.");
      return;
    }
    setSubmitting(true);
    try {
      const idToken = await signInWithGoogle();
      if (idToken) await loginWithGoogle(idToken, role, businessName);
    } catch (err: any) {
      const msg = err?.response?.data?.message || (err?.response ? null : err?.message) || connectionErrorMessage();
      Alert.alert("Chưa đăng nhập được bằng Google", Array.isArray(msg) ? msg.join("\n") : String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setSubmitting(true);
    try {
      await login(demoEmail, DEMO_PASSWORD);
    } catch (err: any) {
      const msg = err?.response?.data?.message || connectionErrorMessage();
      Alert.alert("Lỗi kết nối Backend", String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "welcome") {
    return <WelcomeHero onLogin={() => openAuth("LOGIN")} onRegister={() => openAuth("REGISTER")} />;
  }

  const isLogin = mode === "LOGIN";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <View style={[styles.topNav, { paddingHorizontal: padX }]}>
        <View style={[styles.topNavInner, { maxWidth: formWidth }]}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setStep("welcome")}
            accessibilityLabel="Quay lại màn chào"
          >
            <Ionicons name="chevron-back" size={20} color={COLORS.textMain} />
          </TouchableOpacity>
          <GuLogo variant="lockup" size={rf(26)} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingHorizontal: padX }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.column, { maxWidth: formWidth }]}>
            <View style={styles.heading}>
              <Text style={[styles.title, { fontSize: rf(26), lineHeight: rf(32) }]}>
                {isLogin ? "Chào mừng trở lại" : "Tạo tài khoản mới"}
              </Text>
              <Text style={[styles.subtitle, { fontSize: rf(14), lineHeight: rf(20) }]}>
                {isLogin
                  ? "Đăng nhập để xem lại các quán đã lưu và gợi ý hợp gu."
                  : "Chỉ mất một phút để có bản đồ cà phê Hà Nội của riêng bạn."}
              </Text>
            </View>

            <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={setMode} />

            <View style={styles.formCard}>
              {!isLogin ? (
                <>
                  <AuthInputField
                    label="Họ và tên"
                    icon="person-outline"
                    placeholder="Tú Đỗ Minh"
                    value={fullName}
                    onChangeText={setFullName}
                    autoComplete="name"
                    textContentType="name"
                  />

                  <View style={styles.roleBlock}>
                    <Text style={styles.roleLabel}>Bạn tham gia với vai trò</Text>
                    <View style={styles.roleRow}>
                      <RoleOptionCard
                        icon="person-outline"
                        title="Người dùng"
                        description="Tìm và lưu quán hợp gu"
                        selected={selectedRole === "USER"}
                        onPress={() => setSelectedRole("USER")}
                      />
                      <RoleOptionCard
                        icon="storefront-outline"
                        title="Chủ quán"
                        description="Đăng ký và quản lý quán"
                        selected={selectedRole === "SHOP_OWNER"}
                        onPress={() => setSelectedRole("SHOP_OWNER")}
                      />
                    </View>
                  </View>

                  {selectedRole === "SHOP_OWNER" ? (
                    <AuthInputField
                      label="Tên quán của bạn"
                      icon="storefront-outline"
                      placeholder="VD: Specialty Coffee"
                      value={businessName}
                      onChangeText={setBusinessName}
                    />
                  ) : null}
                </>
              ) : null}

              <AuthInputField
                label="Email"
                icon="mail-outline"
                placeholder="tudm202@email.com"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                clearable
                value={email}
                onChangeText={setEmail}
              />
              <AuthInputField
                label="Mật khẩu"
                icon="lock-closed-outline"
                placeholder="••••••••••••••"
                secure
                autoComplete={isLogin ? "current-password" : "new-password"}
                textContentType={isLogin ? "password" : "newPassword"}
                hint={isLogin ? undefined : PASSWORD_HINT}
                value={password}
                onChangeText={setPassword}
              />

              {isLogin ? (
                <TouchableOpacity
                  style={styles.forgotRow}
                  onPress={() => navigation.navigate("ForgotPassword", { email: email.trim() })}
                  hitSlop={6}
                >
                  <Text style={styles.switchLink}>Quên mật khẩu?</Text>
                </TouchableOpacity>
              ) : null}

              <PrimaryButton
                label={isLogin ? "Đăng nhập" : "Hoàn tất đăng ký"}
                icon={isLogin ? "log-in-outline" : "checkmark-circle-outline"}
                loading={submitting}
                onPress={handleSubmit}
                style={{ marginTop: SPACING.xs }}
              />

              {isGoogleSignInAvailable() ? (
                <>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>hoặc</Text>
                    <View style={styles.dividerLine} />
                  </View>
                  <PrimaryButton
                    label="Tiếp tục với Google"
                    icon="logo-google"
                    variant="ghost"
                    disabled={submitting}
                    onPress={handleGoogle}
                  />
                </>
              ) : null}

              <View style={styles.switchRow}>
                <Text style={styles.switchText}>
                  {isLogin ? "Chưa có tài khoản?" : "Đã có tài khoản?"}
                </Text>
                <TouchableOpacity onPress={() => setMode(isLogin ? "REGISTER" : "LOGIN")} hitSlop={6}>
                  <Text style={styles.switchLink}>{isLogin ? "Đăng ký ngay" : "Đăng nhập"}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Tài khoản demo chỉ có trong DB dev (seed không tạo chúng trên production). */}
            {__DEV__ ? (
              <DemoAccountsPanel disabled={submitting} onPick={handleQuickDemoLogin} />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  topNav: { width: "100%", alignItems: "center", paddingVertical: SPACING.xs },
  topNavInner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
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
  roleBlock: { gap: 6 },
  roleLabel: { fontSize: 13, fontWeight: "600", color: COLORS.textMain },
  roleRow: { flexDirection: "row", gap: SPACING.sm },
  switchRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
  switchText: { fontSize: 13, color: COLORS.textMuted },
  switchLink: { fontSize: 13, fontWeight: "700", color: COLORS.accent },
  forgotRow: { alignSelf: "flex-end", marginTop: -SPACING.xs },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { fontSize: 12, color: COLORS.textMuted },
});

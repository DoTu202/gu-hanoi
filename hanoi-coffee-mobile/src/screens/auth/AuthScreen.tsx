import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { useResponsive } from "../../hooks/useResponsive";
import { COLORS } from "../../theme/theme";
import { API_BASE_URL } from "../../api/client";
import { UserRole } from "../../types/api.types";

type AuthStep = "welcome" | "auth";
type FocusedField = "fullName" | "businessName" | "email" | "password" | null;

export const AuthScreen: React.FC = () => {
  const { login, register } = useAuth();
  const { rf, rs, contentMaxWidth, horizontalPadding } = useResponsive();

  const [step, setStep] = useState<AuthStep>("welcome");
  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<UserRole>("USER");
  const [businessName, setBusinessName] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showDemo, setShowDemo] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [focusedField, setFocusedField] = useState<FocusedField>(null);

  const padX = Math.max(horizontalPadding, 20);

  const openAuth = (nextMode: "LOGIN" | "REGISTER") => {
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
      if (password.trim().length < 6) {
        Alert.alert(
          "Mật khẩu chưa hợp lệ",
          "Mật khẩu cần có tối thiểu 6 ký tự.",
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "LOGIN") {
        await login(email.trim(), password);
      } else {
        await register({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          role: selectedRole,
          businessName:
            selectedRole === "SHOP_OWNER" ? businessName.trim() : undefined,
        });
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        `Không thể kết nối tới Backend (${API_BASE_URL}). Hãy đảm bảo NestJS đang chạy ở cổng 3000!`;
      Alert.alert(
        mode === "LOGIN"
          ? "Đăng nhập chưa thành công"
          : "Đăng ký chưa thành công",
        Array.isArray(msg) ? msg.join("\n") : String(msg),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password@123");
    setSubmitting(true);
    try {
      await login(demoEmail, "Password@123");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        `Không thể kết nối tới ${API_BASE_URL}. Hãy kiểm tra server NestJS đang chạy!`;
      Alert.alert("Lỗi kết nối Backend", String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  // Welcome: brand trên — ảnh full màn — CTA dưới
  if (step === "welcome") {
    return (
      <ImageBackground
        source={require("../../../assets/welcome-hero.jpg")}
        style={styles.welcomeRoot}
        imageStyle={styles.welcomeImageStyle}
        resizeMode="cover"
      >
        <View style={styles.welcomeScrim} />
        <SafeAreaView style={styles.welcomeSafe} edges={["top", "bottom"]}>
          <View
            style={[
              styles.welcomeTop,
              {
                paddingHorizontal: padX,
                paddingTop: rs(24),
                maxWidth: contentMaxWidth,
              },
            ]}
          >
            <View style={styles.welcomeHeaderRow}>
              <View style={styles.welcomeMark}>
                <Image
                  source={require("../../../assets/icon.png")}
                  style={styles.welcomeLogoImg}
                  resizeMode="cover"
                />
              </View>
              <View style={styles.welcomeBadge}>
                <MaterialCommunityIcons
                  name="coffee-outline"
                  size={rf(13)}
                  color="#FDE68A"
                />
                <Text style={[styles.welcomeBadgeText, { fontSize: rf(11) }]}>
                  75+ Specialty Cafe • Bản đồ & AI
                </Text>
              </View>
            </View>

            <Text style={[styles.welcomeBrand, { fontSize: rf(38) }]}>
              Gu Hà Nội
            </Text>
            <Text
              style={[
                styles.welcomeTagline,
                { fontSize: rf(15), lineHeight: rf(22) },
              ]}
            >
              Khám phá không gian cà phê Specialty, làm việc và hẹn hò chuẩn gu
              của bạn tại Hà Nội.
            </Text>
          </View>

          <View
            style={[
              styles.welcomeActions,
              {
                paddingHorizontal: padX,
                paddingBottom: rs(16),
                gap: rs(12),
                maxWidth: contentMaxWidth,
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.welcomePrimaryBtn, { paddingVertical: rs(15) }]}
              onPress={() => openAuth("LOGIN")}
              activeOpacity={0.9}
            >
              <Text style={[styles.welcomePrimaryText, { fontSize: rf(15) }]}>
                Đăng nhập
              </Text>
              <Ionicons
                name="arrow-forward"
                size={rf(17)}
                color={COLORS.primary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.welcomeSecondaryBtn, { paddingVertical: rs(15) }]}
              onPress={() => openAuth("REGISTER")}
              activeOpacity={0.85}
            >
              <Ionicons
                name="person-add-outline"
                size={rf(16)}
                color={COLORS.white}
              />
              <Text
                style={[styles.welcomeSecondaryText, { fontSize: rf(15) }]}
              >
                Tạo tài khoản mới
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </ImageBackground>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      {/* Thanh điều hướng cố định phía trên giúp chuyển tab không bị nhảy vị trí */}
      <View
        style={[
          styles.topNavContainer,
          {
            paddingHorizontal: padX,
            paddingVertical: rs(10),
          },
        ]}
      >
        <View
          style={[
            styles.topNavInner,
            { maxWidth: Math.min(contentMaxWidth, 440) },
          ]}
        >
          <TouchableOpacity
            style={styles.backRow}
            onPress={() => setStep("welcome")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View style={styles.backIconBox}>
              <Ionicons
                name="chevron-back"
                size={rf(18)}
                color={COLORS.textMain}
              />
            </View>
            <Text style={[styles.backText, { fontSize: rf(14) }]}>
              Màn hình chính
            </Text>
          </TouchableOpacity>

          <View style={styles.authBrandRow}>
            <Image
              source={require("../../../assets/icon.png")}
              style={styles.authBrandLogo}
              resizeMode="cover"
            />
            <Text style={[styles.brandEyebrow, { fontSize: rf(12) }]}>
              Gu Hà Nội
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.authScroll,
            {
              paddingHorizontal: padX,
              paddingTop: rs(8),
              paddingBottom: rs(28),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.authCard,
              {
                maxWidth: Math.min(contentMaxWidth, 440),
                gap: rs(16),
              },
            ]}
          >
            <View style={[styles.brandBox, { gap: rs(6) }]}>
              <Text style={[styles.title, { fontSize: rf(26) }]}>
                {mode === "LOGIN" ? "Chào mừng trở lại" : "Tạo tài khoản mới"}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { fontSize: rf(13), lineHeight: rf(19) },
                ]}
              >
                {mode === "LOGIN"
                  ? "Đăng nhập để tiếp tục khám phá và lưu lại các quán cà phê hợp gu"
                  : "Chỉ mất một phút để cá nhân hóa bản đồ cà phê Hà Nội của riêng bạn"}
              </Text>
            </View>

            <View style={[styles.modeSwitchRow, { padding: rs(4) }]}>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  { paddingVertical: rs(11) },
                  mode === "LOGIN" && styles.modeBtnActive,
                ]}
                onPress={() => setMode("LOGIN")}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="log-in-outline"
                  size={rf(15)}
                  color={mode === "LOGIN" ? COLORS.white : COLORS.textMuted}
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    mode === "LOGIN" && styles.modeBtnTextActive,
                    { fontSize: rf(13) },
                  ]}
                >
                  Đăng nhập
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  { paddingVertical: rs(11) },
                  mode === "REGISTER" && styles.modeBtnActive,
                ]}
                onPress={() => setMode("REGISTER")}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="person-add-outline"
                  size={rf(15)}
                  color={mode === "REGISTER" ? COLORS.white : COLORS.textMuted}
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    mode === "REGISTER" && styles.modeBtnTextActive,
                    { fontSize: rf(13) },
                  ]}
                >
                  Đăng ký
                </Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.formCard, { padding: rs(18), gap: rs(14) }]}>
              {mode === "REGISTER" && (
                <>
                  <View style={styles.fieldBlock}>
                    <Text style={[styles.label, { fontSize: rf(12) }]}>
                      Họ và tên
                    </Text>
                    <View
                      style={[
                        styles.inputWrapper,
                        focusedField === "fullName" &&
                          styles.inputWrapperFocused,
                      ]}
                    >
                      <Ionicons
                        name="person-outline"
                        size={rf(17)}
                        color={
                          focusedField === "fullName"
                            ? COLORS.primary
                            : COLORS.textMuted
                        }
                      />
                      <TextInput
                        style={[
                          styles.input,
                          { fontSize: rf(14), paddingVertical: rs(12) },
                        ]}
                        placeholder="Nguyễn Minh Hoàng"
                        placeholderTextColor={COLORS.textMuted}
                        value={fullName}
                        onChangeText={setFullName}
                        onFocus={() => setFocusedField("fullName")}
                        onBlur={() => setFocusedField(null)}
                      />
                    </View>
                  </View>

                  <View style={styles.fieldBlock}>
                    <Text style={[styles.label, { fontSize: rf(12) }]}>
                      Bạn tham gia với vai trò
                    </Text>
                    <View style={[styles.roleOptionRow, { gap: rs(10) }]}>
                      <TouchableOpacity
                        style={[
                          styles.roleOptionBtn,
                          { padding: rs(12) },
                          selectedRole === "USER" && styles.roleOptionBtnActive,
                        ]}
                        onPress={() => setSelectedRole("USER")}
                        activeOpacity={0.85}
                      >
                        <View style={styles.roleCardHeader}>
                          <View
                            style={[
                              styles.roleIconCircle,
                              selectedRole === "USER" &&
                                styles.roleIconCircleActive,
                            ]}
                          >
                            <Ionicons
                              name="person-outline"
                              size={rf(16)}
                              color={
                                selectedRole === "USER"
                                  ? COLORS.white
                                  : COLORS.textMuted
                              }
                            />
                          </View>
                          {selectedRole === "USER" && (
                            <Ionicons
                              name="checkmark-circle"
                              size={rf(17)}
                              color={COLORS.primary}
                            />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.roleOptionText,
                            { fontSize: rf(13) },
                            selectedRole === "USER" &&
                              styles.roleOptionTextActive,
                          ]}
                        >
                          Người dùng
                        </Text>
                        <Text
                          style={[styles.roleOptionDesc, { fontSize: rf(11) }]}
                        >
                          Tìm & lưu quán hợp gu
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.roleOptionBtn,
                          { padding: rs(12) },
                          selectedRole === "SHOP_OWNER" &&
                            styles.roleOptionBtnActive,
                        ]}
                        onPress={() => setSelectedRole("SHOP_OWNER")}
                        activeOpacity={0.85}
                      >
                        <View style={styles.roleCardHeader}>
                          <View
                            style={[
                              styles.roleIconCircle,
                              selectedRole === "SHOP_OWNER" &&
                                styles.roleIconCircleActive,
                            ]}
                          >
                            <MaterialCommunityIcons
                              name="storefront-outline"
                              size={rf(16)}
                              color={
                                selectedRole === "SHOP_OWNER"
                                  ? COLORS.white
                                  : COLORS.textMuted
                              }
                            />
                          </View>
                          {selectedRole === "SHOP_OWNER" && (
                            <Ionicons
                              name="checkmark-circle"
                              size={rf(17)}
                              color={COLORS.primary}
                            />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.roleOptionText,
                            { fontSize: rf(13) },
                            selectedRole === "SHOP_OWNER" &&
                              styles.roleOptionTextActive,
                          ]}
                        >
                          Chủ quán
                        </Text>
                        <Text
                          style={[styles.roleOptionDesc, { fontSize: rf(11) }]}
                        >
                          Đăng ký & quản lý quán
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {selectedRole === "SHOP_OWNER" && (
                    <View style={styles.fieldBlock}>
                      <Text style={[styles.label, { fontSize: rf(12) }]}>
                        Tên thương hiệu / Quán cà phê
                      </Text>
                      <View
                        style={[
                          styles.inputWrapper,
                          focusedField === "businessName" &&
                            styles.inputWrapperFocused,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name="storefront-outline"
                          size={rf(18)}
                          color={
                            focusedField === "businessName"
                              ? COLORS.primary
                              : COLORS.textMuted
                          }
                        />
                        <TextInput
                          style={[
                            styles.input,
                            { fontSize: rf(14), paddingVertical: rs(12) },
                          ]}
                          placeholder="VD: Nomi Specialty Coffee"
                          placeholderTextColor={COLORS.textMuted}
                          value={businessName}
                          onChangeText={setBusinessName}
                          onFocus={() => setFocusedField("businessName")}
                          onBlur={() => setFocusedField(null)}
                        />
                      </View>
                    </View>
                  )}
                </>
              )}

              <View style={styles.fieldBlock}>
                <Text style={[styles.label, { fontSize: rf(12) }]}>Email</Text>
                <View
                  style={[
                    styles.inputWrapper,
                    focusedField === "email" && styles.inputWrapperFocused,
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={rf(17)}
                    color={
                      focusedField === "email"
                        ? COLORS.primary
                        : COLORS.textMuted
                    }
                  />
                  <TextInput
                    style={[
                      styles.input,
                      { fontSize: rf(14), paddingVertical: rs(12) },
                    ]}
                    placeholder="ban@email.com"
                    placeholderTextColor={COLORS.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    value={email}
                    onChangeText={setEmail}
                    onFocus={() => setFocusedField("email")}
                    onBlur={() => setFocusedField(null)}
                  />
                  {email.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setEmail("")}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons
                        name="close-circle"
                        size={rf(16)}
                        color={COLORS.textMuted}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={[styles.label, { fontSize: rf(12) }]}>
                  Mật khẩu
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    focusedField === "password" && styles.inputWrapperFocused,
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={rf(17)}
                    color={
                      focusedField === "password"
                        ? COLORS.primary
                        : COLORS.textMuted
                    }
                  />
                  <TextInput
                    style={[
                      styles.input,
                      { fontSize: rf(14), paddingVertical: rs(12) },
                    ]}
                    placeholder="••••••••"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setFocusedField("password")}
                    onBlur={() => setFocusedField(null)}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={rf(18)}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                </View>
                {mode === "REGISTER" && (
                  <View style={styles.helperRow}>
                    <Ionicons
                      name="information-circle-outline"
                      size={rf(13)}
                      color={COLORS.textMuted}
                    />
                    <Text style={[styles.helperText, { fontSize: rf(11) }]}>
                      Mật khẩu tối thiểu 6 ký tự
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={[styles.submitBtn, { paddingVertical: rs(14) }]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.9}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <View style={styles.submitBtnContent}>
                    <Text style={[styles.submitBtnText, { fontSize: rf(15) }]}>
                      {mode === "LOGIN" ? "Đăng nhập" : "Hoàn tất đăng ký"}
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={rf(16)}
                      color={COLORS.white}
                    />
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.switchPromptRow}>
                <Text style={[styles.switchPromptText, { fontSize: rf(12) }]}>
                  {mode === "LOGIN"
                    ? "Chưa có tài khoản?"
                    : "Đã có tài khoản?"}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    setMode(mode === "LOGIN" ? "REGISTER" : "LOGIN")
                  }
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Text style={[styles.switchPromptLink, { fontSize: rf(12) }]}>
                    {mode === "LOGIN" ? "Đăng ký ngay" : "Đăng nhập"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.demoBlock, { gap: rs(10) }]}>
              <TouchableOpacity
                style={styles.demoToggle}
                onPress={() => setShowDemo((v) => !v)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="flash-outline"
                  size={rf(14)}
                  color={COLORS.accent}
                />
                <Text style={[styles.demoToggleText, { fontSize: rf(12) }]}>
                  {showDemo
                    ? "Ẩn tài khoản trải nghiệm nhanh"
                    : "Trải nghiệm nhanh với tài khoản Demo"}
                </Text>
                <Ionicons
                  name={showDemo ? "chevron-up" : "chevron-down"}
                  size={rf(14)}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              {showDemo && (
                <View style={[styles.quickDemoCard, { padding: rs(12) }]}>
                  <View style={[styles.quickBtnGrid, { gap: rs(8) }]}>
                    <TouchableOpacity
                      style={[styles.quickRoleBtn, { paddingVertical: rs(12) }]}
                      onPress={() =>
                        handleQuickDemoLogin("user@hanoicoffee.vn")
                      }
                    >
                      <Ionicons
                        name="person"
                        size={rf(18)}
                        color={COLORS.primary}
                      />
                      <Text
                        style={[styles.quickRoleName, { fontSize: rf(12) }]}
                      >
                        Khách hàng
                      </Text>
                      <Text style={[styles.quickRoleSub, { fontSize: rf(10) }]}>
                        USER
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.quickRoleBtn, { paddingVertical: rs(12) }]}
                      onPress={() =>
                        handleQuickDemoLogin("owner@hanoicoffee.vn")
                      }
                    >
                      <MaterialCommunityIcons
                        name="storefront"
                        size={rf(18)}
                        color={COLORS.accent}
                      />
                      <Text
                        style={[styles.quickRoleName, { fontSize: rf(12) }]}
                      >
                        Chủ quán
                      </Text>
                      <Text style={[styles.quickRoleSub, { fontSize: rf(10) }]}>
                        OWNER
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.quickRoleBtn, { paddingVertical: rs(12) }]}
                      onPress={() =>
                        handleQuickDemoLogin("admin@hanoicoffee.vn")
                      }
                    >
                      <Ionicons
                        name="shield-checkmark"
                        size={rf(18)}
                        color={COLORS.success}
                      />
                      <Text
                        style={[styles.quickRoleName, { fontSize: rf(12) }]}
                      >
                        Quản trị
                      </Text>
                      <Text style={[styles.quickRoleSub, { fontSize: rf(10) }]}>
                        ADMIN
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  welcomeRoot: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  welcomeImageStyle: {
    width: "100%",
    height: "100%",
  },
  welcomeScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(28, 18, 12, 0.42)",
  },
  welcomeSafe: {
    flex: 1,
    justifyContent: "space-between",
  },
  welcomeTop: {
    width: "100%",
    alignSelf: "center",
    alignItems: "flex-start",
  },
  welcomeHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  welcomeMark: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.textMain,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.32)",
  },
  welcomeLogoImg: {
    width: "100%",
    height: "100%",
  },
  welcomeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(35, 24, 16, 0.62)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.24)",
  },
  welcomeBadgeText: {
    color: COLORS.white,
    fontWeight: "600",
  },
  welcomeBrand: {
    fontWeight: "800",
    color: COLORS.white,
    letterSpacing: -0.5,
  },
  welcomeTagline: {
    marginTop: 8,
    color: "rgba(255,255,255,0.92)",
    maxWidth: 320,
  },
  welcomeActions: {
    width: "100%",
    alignSelf: "center",
  },
  welcomePrimaryBtn: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  welcomePrimaryText: {
    fontWeight: "800",
    color: COLORS.primary,
  },
  welcomeSecondaryBtn: {
    backgroundColor: "rgba(35, 24, 16, 0.48)",
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: "rgba(255, 255, 255, 0.45)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  welcomeSecondaryText: {
    fontWeight: "700",
    color: COLORS.white,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topNavContainer: {
    width: "100%",
    alignItems: "center",
  },
  topNavInner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: "flex-start",
    alignItems: "center",
  },
  authCard: {
    width: "100%",
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontWeight: "600",
    color: COLORS.textMain,
  },
  brandBox: {
    alignItems: "flex-start",
  },
  authBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  authBrandLogo: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  brandEyebrow: {
    fontWeight: "700",
    color: COLORS.primary,
    letterSpacing: 0.2,
  },
  title: {
    fontWeight: "800",
    color: COLORS.textMain,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: COLORS.textMuted,
  },
  modeSwitchRow: {
    flexDirection: "row",
    backgroundColor: COLORS.subtle,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  modeBtnActive: {
    backgroundColor: COLORS.primary,
  },
  modeBtnText: {
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  modeBtnTextActive: {
    color: COLORS.white,
    fontWeight: "700",
  },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fieldBlock: {
    gap: 7,
  },
  label: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.subtle,
    borderRadius: 13,
    paddingHorizontal: 13,
    borderWidth: 1.2,
    borderColor: "transparent",
  },
  inputWrapperFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  input: {
    flex: 1,
    color: COLORS.textMain,
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  helperText: {
    color: COLORS.textMuted,
  },
  roleOptionRow: {
    flexDirection: "row",
  },
  roleOptionBtn: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: COLORS.subtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 4,
  },
  roleOptionBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: "#F5EDE0",
  },
  roleCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  roleIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  roleIconCircleActive: {
    backgroundColor: COLORS.primary,
  },
  roleOptionText: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  roleOptionTextActive: {
    color: COLORS.primary,
  },
  roleOptionDesc: {
    color: COLORS.textMuted,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 4,
  },
  submitBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  submitBtnText: {
    color: COLORS.white,
    fontWeight: "700",
  },
  switchPromptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingTop: 2,
  },
  switchPromptText: {
    color: COLORS.textMuted,
  },
  switchPromptLink: {
    color: COLORS.accent,
    fontWeight: "700",
  },
  demoBlock: {
    alignItems: "center",
  },
  demoToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 4,
  },
  demoToggleText: {
    color: COLORS.textMuted,
    fontWeight: "600",
  },
  quickDemoCard: {
    width: "100%",
    backgroundColor: COLORS.subtle,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickBtnGrid: {
    flexDirection: "row",
  },
  quickRoleBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 3,
  },
  quickRoleName: {
    fontWeight: "700",
    color: COLORS.textMain,
  },
  quickRoleSub: {
    fontWeight: "600",
    color: COLORS.textMuted,
  },
});

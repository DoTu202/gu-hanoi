import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

export const AuthScreen: React.FC = () => {
  const { login, register } = useAuth();
  const { rf, rs, contentMaxWidth, horizontalPadding } = useResponsive();

  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [email, setEmail] = useState<string>("user@hanoicoffee.vn");
  const [password, setPassword] = useState<string>("Password@123");
  const [fullName, setFullName] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<UserRole>("USER");
  const [businessName, setBusinessName] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "LOGIN") {
        await login(email, password);
      } else {
        if (!fullName.trim()) {
          Alert.alert("Thiếu thông tin", "Vui lòng nhập Họ và tên của bạn.");
          setSubmitting(false);
          return;
        }
        await register({
          email,
          password,
          fullName,
          role: selectedRole,
          businessName:
            selectedRole === "SHOP_OWNER" ? businessName : undefined,
        });
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        `Không thể kết nối tới Backend (${API_BASE_URL}). Hãy đảm bảo NestJS đang chạy ở cổng 3000!`;
      Alert.alert(
        "Đăng nhập chưa thành công",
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.container, { maxWidth: contentMaxWidth }]}>
            <View style={styles.brandBox}>
              <View style={styles.logoBadge}>
                <MaterialCommunityIcons
                  name="coffee"
                  size={rf(30)}
                  color={COLORS.white}
                />
              </View>
              <Text style={[styles.title, { fontSize: rf(22) }]}>
                Hanoi Coffee Guide
              </Text>
              <Text style={[styles.subtitle, { fontSize: rf(13) }]}>
                75 quán tuyển chọn từ @bemycoffee.hn • Ưu tiên chất lượng Đồ
                uống & Phục vụ
              </Text>
            </View>

            <View style={styles.modeSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  mode === "LOGIN" && styles.modeBtnActive,
                ]}
                onPress={() => setMode("LOGIN")}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    mode === "LOGIN" && styles.modeBtnTextActive,
                    { fontSize: rf(13) },
                  ]}
                >
                  Đăng Nhập
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  mode === "REGISTER" && styles.modeBtnActive,
                ]}
                onPress={() => setMode("REGISTER")}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    mode === "REGISTER" && styles.modeBtnTextActive,
                    { fontSize: rf(13) },
                  ]}
                >
                  Đăng Ký Tài Khoản
                </Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.card, { padding: rs(18) }]}>
              {mode === "REGISTER" && (
                <>
                  <Text style={[styles.label, { fontSize: rf(12) }]}>
                    Họ và tên
                  </Text>
                  <TextInput
                    style={[styles.input, { fontSize: rf(14) }]}
                    placeholder="Nguyễn Minh Hoàng"
                    placeholderTextColor={COLORS.textMuted}
                    value={fullName}
                    onChangeText={setFullName}
                  />

                  <Text style={[styles.label, { fontSize: rf(12) }]}>
                    Bạn tham gia với vai trò
                  </Text>
                  <View style={styles.roleOptionRow}>
                    <TouchableOpacity
                      style={[
                        styles.roleOptionBtn,
                        selectedRole === "USER" && styles.roleOptionBtnActive,
                      ]}
                      onPress={() => setSelectedRole("USER")}
                    >
                      <Ionicons
                        name="person-outline"
                        size={rf(15)}
                        color={
                          selectedRole === "USER"
                            ? COLORS.primary
                            : COLORS.textMuted
                        }
                      />
                      <Text
                        style={[
                          styles.roleOptionText,
                          selectedRole === "USER" &&
                            styles.roleOptionTextActive,
                        ]}
                      >
                        Người thưởng cà phê
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.roleOptionBtn,
                        selectedRole === "SHOP_OWNER" &&
                          styles.roleOptionBtnActive,
                      ]}
                      onPress={() => setSelectedRole("SHOP_OWNER")}
                    >
                      <MaterialCommunityIcons
                        name="storefront-outline"
                        size={rf(16)}
                        color={
                          selectedRole === "SHOP_OWNER"
                            ? COLORS.primary
                            : COLORS.textMuted
                        }
                      />
                      <Text
                        style={[
                          styles.roleOptionText,
                          selectedRole === "SHOP_OWNER" &&
                            styles.roleOptionTextActive,
                        ]}
                      >
                        Chủ quán cà phê
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {selectedRole === "SHOP_OWNER" && (
                    <>
                      <Text style={[styles.label, { fontSize: rf(12) }]}>
                        Tên thương hiệu / Quán
                      </Text>
                      <TextInput
                        style={[styles.input, { fontSize: rf(14) }]}
                        placeholder="VD: Nomi Coffee Bar"
                        placeholderTextColor={COLORS.textMuted}
                        value={businessName}
                        onChangeText={setBusinessName}
                      />
                    </>
                  )}
                </>
              )}

              <Text style={[styles.label, { fontSize: rf(12) }]}>
                Địa chỉ Email
              </Text>
              <TextInput
                style={[styles.input, { fontSize: rf(14) }]}
                placeholder="user@hanoicoffee.vn"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />

              <Text style={[styles.label, { fontSize: rf(12) }]}>Mật khẩu</Text>
              <TextInput
                style={[styles.input, { fontSize: rf(14) }]}
                placeholder="••••••••"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <View style={styles.submitBtnContent}>
                    <Text style={[styles.submitBtnText, { fontSize: rf(14) }]}>
                      {mode === "LOGIN"
                        ? "Vào Khám Phá Ngay"
                        : "Tạo Tài Khoản Mới"}
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={rf(16)}
                      color={COLORS.white}
                    />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <View style={[styles.quickDemoCard, { padding: rs(14) }]}>
              <View style={styles.quickDemoHeaderRow}>
                <Ionicons name="flash" size={rf(14)} color={COLORS.primary} />
                <Text style={[styles.quickDemoTitle, { fontSize: rf(11) }]}>
                  ĐĂNG NHẬP NHANH 1 CHẠM (TÀI KHOẢN SEED TRONG DB)
                </Text>
              </View>
              <View style={styles.quickBtnGrid}>
                <TouchableOpacity
                  style={styles.quickRoleBtn}
                  onPress={() => handleQuickDemoLogin("user@hanoicoffee.vn")}
                >
                  <Ionicons
                    name="person"
                    size={rf(20)}
                    color={COLORS.primary}
                  />
                  <Text style={styles.quickRoleName}>Vào Role USER</Text>
                  <Text style={styles.quickRoleEmail}>user@hanoicoffee.vn</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickRoleBtn}
                  onPress={() => handleQuickDemoLogin("owner@hanoicoffee.vn")}
                >
                  <MaterialCommunityIcons
                    name="storefront"
                    size={rf(20)}
                    color={COLORS.accent}
                  />
                  <Text style={styles.quickRoleName}>Vào OWNER</Text>
                  <Text style={styles.quickRoleEmail}>
                    owner@hanoicoffee.vn
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickRoleBtn}
                  onPress={() => handleQuickDemoLogin("admin@hanoicoffee.vn")}
                >
                  <Ionicons
                    name="shield-checkmark"
                    size={rf(20)}
                    color={COLORS.success}
                  />
                  <Text style={styles.quickRoleName}>Vào ADMIN</Text>
                  <Text style={styles.quickRoleEmail}>
                    admin@hanoicoffee.vn
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.apiHintText}>
                Đang kết nối Backend: {API_BASE_URL}
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 20,
    alignItems: "center",
  },
  container: {
    width: "100%",
    gap: 16,
  },
  brandBox: {
    alignItems: "center",
    marginBottom: 4,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  title: {
    fontWeight: "800",
    color: COLORS.textMain,
  },
  subtitle: {
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 19,
  },
  modeSwitchRow: {
    flexDirection: "row",
    backgroundColor: COLORS.subtle,
    padding: 4,
    borderRadius: 14,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: "center",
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
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  label: {
    fontWeight: "700",
    color: COLORS.textMain,
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.subtle,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textMain,
  },
  roleOptionRow: {
    flexDirection: "row",
    gap: 8,
  },
  roleOptionBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  roleOptionBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: "#EFE5D5",
  },
  roleOptionText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  roleOptionTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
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
  quickDemoCard: {
    backgroundColor: COLORS.subtle,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  quickDemoHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  quickDemoTitle: {
    fontWeight: "800",
    color: COLORS.primary,
    textAlign: "center",
  },
  quickBtnGrid: {
    flexDirection: "row",
    gap: 8,
  },
  quickRoleBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 3,
  },
  quickRoleName: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  quickRoleEmail: {
    fontSize: 9,
    color: COLORS.textMuted,
  },
  apiHintText: {
    fontSize: 10,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});

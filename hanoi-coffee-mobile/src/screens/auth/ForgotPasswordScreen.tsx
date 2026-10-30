import React, { useState } from "react";
import { Alert } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { PrimaryButton } from "../../components/ui";
import { AuthInputField, AuthStepLayout, ResendCodeButton } from "../../components/auth";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../api/unwrap";
import { getPasswordProblem, PASSWORD_HINT } from "../../utils/password";
import type { RootStackNavigation, RootStackParamList } from "../../navigation/types";

const NETWORK_ERROR = "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Quên mật khẩu, 2 bước: nhập email để nhận mã 6 số, rồi nhập mã + mật khẩu mới.
 * Đặt lại thành công thì AuthContext lưu token và app chuyển thẳng vào trong.
 */
export const ForgotPasswordScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const route = useRoute<RouteProp<RootStackParamList, "ForgotPassword">>();
  const { requestPasswordReset, resetPassword } = useAuth();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState<string>(route.params?.email ?? "");
  const [code, setCode] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirm, setConfirm] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [sentAt, setSentAt] = useState<number>(0);

  const sendCode = async () => {
    if (!EMAIL_PATTERN.test(email.trim())) {
      Alert.alert("Email chưa hợp lệ", "Vui lòng nhập email bạn đã dùng để đăng ký.");
      return;
    }
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setStep("code");
      setSentAt(Date.now());
    } catch (err) {
      Alert.alert("Chưa gửi được mã", getApiErrorMessage(err, NETWORK_ERROR));
    } finally {
      setSubmitting(false);
    }
  };

  const submitNewPassword = async () => {
    if (!/^\d{6}$/.test(code)) {
      Alert.alert("Mã chưa đúng", "Mã xác nhận gồm 6 chữ số trong email.");
      return;
    }
    const problem = getPasswordProblem(password);
    if (problem) {
      Alert.alert("Mật khẩu mới chưa hợp lệ", problem);
      return;
    }
    if (password !== confirm) {
      Alert.alert("Chưa khớp", "Hai lần nhập mật khẩu mới chưa giống nhau.");
      return;
    }
    setSubmitting(true);
    try {
      // Thành công thì AuthContext có user và AppNavigator tự đổi sang màn chính.
      await resetPassword(email, code, password);
    } catch (err) {
      Alert.alert("Chưa đặt lại được mật khẩu", getApiErrorMessage(err, NETWORK_ERROR));
      setSubmitting(false);
    }
  };

  if (step === "email") {
    return (
      <AuthStepLayout
        title="Quên mật khẩu"
        subtitle="Nhập email bạn đã dùng để đăng ký. Gu Hà Nội sẽ gửi mã 6 số để bạn đặt mật khẩu mới."
        onBack={() => navigation.goBack()}
      >
        <AuthInputField
          label="Email"
          icon="mail-outline"
          placeholder="ban@email.com"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          clearable
          value={email}
          onChangeText={setEmail}
        />
        <PrimaryButton
          label="Gửi mã xác nhận"
          icon="paper-plane-outline"
          loading={submitting}
          onPress={sendCode}
        />
      </AuthStepLayout>
    );
  }

  return (
    <AuthStepLayout
      title="Nhập mã xác nhận"
      subtitle={`Nếu ${email.trim()} đã đăng ký, mã 6 số đã được gửi tới hộp thư. Hãy xem cả mục Thư rác. Mã có hiệu lực 10 phút.`}
      onBack={() => setStep("email")}
    >
      <AuthInputField
        label="Mã xác nhận"
        icon="keypad-outline"
        placeholder="6 chữ số"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
      />
      <AuthInputField
        label="Mật khẩu mới"
        icon="lock-closed-outline"
        placeholder="••••••••"
        secure
        autoComplete="new-password"
        textContentType="newPassword"
        hint={PASSWORD_HINT}
        value={password}
        onChangeText={setPassword}
      />
      <AuthInputField
        label="Nhập lại mật khẩu mới"
        icon="lock-closed-outline"
        placeholder="••••••••"
        secure
        autoComplete="new-password"
        textContentType="newPassword"
        value={confirm}
        onChangeText={setConfirm}
      />
      <PrimaryButton
        label="Đặt mật khẩu mới"
        icon="checkmark-circle-outline"
        loading={submitting}
        onPress={submitNewPassword}
      />
      <ResendCodeButton startedAt={sentAt} disabled={submitting} onPress={sendCode} />
    </AuthStepLayout>
  );
};

import React, { useState } from "react";
import { Alert } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { PrimaryButton } from "../../components/ui";
import { AuthInputField, AuthStepLayout, ResendCodeButton } from "../../components/auth";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../api/unwrap";
import type { RootStackNavigation, RootStackParamList } from "../../navigation/types";

const NETWORK_ERROR = "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.";

/**
 * Xác minh email sau khi đăng ký (hoặc khi đăng nhập tài khoản chưa xác minh): mã 6 số
 * đã được gửi tới email. Nhập đúng thì AuthContext lưu token và app chuyển vào trong.
 */
export const VerifyEmailScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNavigation>();
  const { email } = useRoute<RouteProp<RootStackParamList, "VerifyEmail">>().params;
  const { verifyEmail, resendVerification } = useAuth();

  const [code, setCode] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [sentAt, setSentAt] = useState<number>(() => Date.now());

  const submit = async () => {
    if (!/^\d{6}$/.test(code)) {
      Alert.alert("Mã chưa đúng", "Mã xác minh gồm 6 chữ số trong email.");
      return;
    }
    setSubmitting(true);
    try {
      await verifyEmail(email, code);
    } catch (err) {
      Alert.alert("Chưa xác minh được", getApiErrorMessage(err, NETWORK_ERROR));
      setSubmitting(false);
    }
  };

  const resend = async () => {
    try {
      await resendVerification(email);
      setSentAt(Date.now());
    } catch (err) {
      Alert.alert("Chưa gửi lại được mã", getApiErrorMessage(err, NETWORK_ERROR));
    }
  };

  return (
    <AuthStepLayout
      title="Xác minh email"
      subtitle={`Mã 6 số đã được gửi tới ${email}. Hãy xem cả mục Thư rác. Mã có hiệu lực 10 phút. Sai email? Quay lại và đăng ký lại.`}
      onBack={() => navigation.goBack()}
    >
      <AuthInputField
        label="Mã xác minh"
        icon="keypad-outline"
        placeholder="6 chữ số"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
      />
      <PrimaryButton
        label="Xác minh và vào app"
        icon="checkmark-circle-outline"
        loading={submitting}
        onPress={submit}
      />
      <ResendCodeButton startedAt={sentAt} disabled={submitting} onPress={resend} />
    </AuthStepLayout>
  );
};

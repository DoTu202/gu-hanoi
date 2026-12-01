import React, { ComponentProps, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import { useAuth } from "../../context/AuthContext";
import { ImageSource, useImageUpload } from "../../hooks/useImageUpload";
import { COLORS } from "../../theme/theme";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { FormField } from "../ui/FormField";
import { PrimaryButton } from "../ui/PrimaryButton";
import { SectionCard } from "../ui/SectionCard";
import { getPasswordProblem, PASSWORD_HINT } from "../../utils/password";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];
type ActiveModal = "profile" | "password" | "delete" | null;

export interface AccountSettingsCardProps {
  /** Mở danh sách "Đánh giá của tôi" (chỉ có ở app khách hàng). */
  onOpenMyReviews?: () => void;
}

/** Thẻ "Tài khoản": sửa hồ sơ, đánh giá của tôi, đổi mật khẩu, xoá tài khoản. */
export const AccountSettingsCard: React.FC<AccountSettingsCardProps> = ({
  onOpenMyReviews,
}) => {
  const { user } = useAuth();
  const [active, setActive] = useState<ActiveModal>(null);
  const close = () => setActive(null);

  return (
    <>
      <SectionCard
        title="Tài khoản"
        icon={<Ionicons name="person-circle-outline" size={16} color={COLORS.primary} />}
      >
        <SettingsRow
          icon="create-outline"
          label="Chỉnh sửa hồ sơ"
          onPress={() => setActive("profile")}
        />
        {onOpenMyReviews ? (
          <SettingsRow
            icon="chatbox-ellipses-outline"
            label="Đánh giá của tôi"
            onPress={onOpenMyReviews}
          />
        ) : null}
        <SettingsRow
          icon="key-outline"
          label={user?.hasPassword === false ? "Đặt mật khẩu" : "Đổi mật khẩu"}
          onPress={() => setActive("password")}
        />
        {user?.role !== "ADMIN" ? (
          <SettingsRow
            icon="trash-outline"
            label="Xoá tài khoản"
            tone="danger"
            onPress={() => setActive("delete")}
          />
        ) : null}
      </SectionCard>

      <EditProfileModal visible={active === "profile"} onClose={close} />
      <ChangePasswordModal visible={active === "password"} onClose={close} />
      <DeleteAccountModal visible={active === "delete"} onClose={close} />
    </>
  );
};

const SettingsRow: React.FC<{
  icon: IoniconsName;
  label: string;
  onPress: () => void;
  tone?: "default" | "danger";
}> = ({ icon, label, onPress, tone = "default" }) => {
  const color = tone === "danger" ? COLORS.danger : COLORS.textMain;
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={18} color={tone === "danger" ? COLORS.danger : COLORS.primary} />
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
};

interface ModalProps {
  visible: boolean;
  onClose: () => void;
}

const EditProfileModal: React.FC<ModalProps> = ({ visible, onClose }) => {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  // "" = đã xoá ảnh; khác user.avatarUrl = ảnh mới chưa lưu.
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [saving, setSaving] = useState(false);
  const avatarUpload = useImageUpload("avatar", { aspect: [1, 1] });

  const handlePickAvatar = async (source: ImageSource) => {
    const url = await avatarUpload.pickAndUpload(source);
    if (url) setAvatarUrl(url);
  };

  const handleSave = async () => {
    const name = fullName.trim();
    if (!name) {
      Alert.alert("Thiếu thông tin", "Họ và tên không được để trống.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        fullName: name,
        // Chỉ gửi khi đã đổi ảnh (backend chỉ nhận ảnh tải lên qua app); null = xoá ảnh.
        ...(avatarUrl !== (user?.avatarUrl ?? "") ? { avatarUrl: avatarUrl || null } : {}),
      });
      onClose();
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể cập nhật hồ sơ."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} kicker="Hồ sơ" title="Chỉnh sửa hồ sơ">
      <FormField label="Họ và tên" value={fullName} onChangeText={setFullName} maxLength={150} />
      <View style={styles.avatarRow}>
        <View style={styles.avatarPreview}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person" size={28} color={COLORS.white} />
          )}
        </View>
        <View style={styles.avatarActions}>
          {avatarUpload.uploading ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : (
            <>
              <TouchableOpacity style={styles.avatarBtn} onPress={() => handlePickAvatar("library")}>
                <Ionicons name="image-outline" size={16} color={COLORS.primary} />
                <Text style={styles.avatarBtnText}>Chọn ảnh từ thư viện</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.avatarBtn} onPress={() => handlePickAvatar("camera")}>
                <Ionicons name="camera-outline" size={16} color={COLORS.primary} />
                <Text style={styles.avatarBtnText}>Chụp ảnh mới</Text>
              </TouchableOpacity>
              {avatarUrl ? (
                <TouchableOpacity style={styles.avatarBtn} onPress={() => setAvatarUrl("")}>
                  <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                  <Text style={[styles.avatarBtnText, { color: COLORS.danger }]}>Xoá ảnh</Text>
                </TouchableOpacity>
              ) : null}
            </>
          )}
        </View>
      </View>
      <PrimaryButton
        label="Lưu hồ sơ"
        icon="checkmark-circle-outline"
        loading={saving}
        disabled={avatarUpload.uploading}
        onPress={handleSave}
      />
    </BottomSheetModal>
  );
};

const ChangePasswordModal: React.FC<ModalProps> = ({ visible, onClose }) => {
  const { user, changePassword } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCurrent("");
    setNext("");
    setConfirm("");
  };

  const handleSave = async () => {
    if (!current || !next) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.");
      return;
    }
    const problem = getPasswordProblem(next);
    if (problem) {
      Alert.alert("Mật khẩu mới chưa hợp lệ", problem);
      return;
    }
    if (next !== confirm) {
      Alert.alert("Chưa khớp", "Mật khẩu nhập lại không khớp với mật khẩu mới.");
      return;
    }
    setSaving(true);
    try {
      const message = await changePassword(current, next);
      reset();
      onClose();
      Alert.alert("Đã đổi mật khẩu", message);
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể đổi mật khẩu lúc này."));
    } finally {
      setSaving(false);
    }
  };

  // Tài khoản chỉ đăng nhập bằng Google chưa có mật khẩu để "đổi".
  if (user?.hasPassword === false) {
    return (
      <BottomSheetModal visible={visible} onClose={onClose} kicker="Bảo mật" title="Đặt mật khẩu">
        <Text style={styles.sub}>
          Tài khoản của bạn đăng nhập bằng Google nên chưa có mật khẩu. Để đặt mật khẩu: đăng xuất,
          chọn "Quên mật khẩu?" ở màn đăng nhập và nhập {user.email}. Mã xác nhận sẽ được gửi tới
          email này.
        </Text>
        <PrimaryButton label="Đã hiểu" icon="checkmark-outline" variant="ghost" onPress={onClose} />
      </BottomSheetModal>
    );
  }

  return (
    <BottomSheetModal visible={visible} onClose={onClose} kicker="Bảo mật" title="Đổi mật khẩu">
      <Text style={styles.sub}>
        Sau khi đổi, các thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất.
      </Text>
      <FormField label="Mật khẩu hiện tại" secureTextEntry value={current} onChangeText={setCurrent} />
      <FormField label="Mật khẩu mới" hint={PASSWORD_HINT} secureTextEntry value={next} onChangeText={setNext} maxLength={72} />
      <FormField label="Nhập lại mật khẩu mới" secureTextEntry value={confirm} onChangeText={setConfirm} maxLength={72} />
      <PrimaryButton label="Đổi mật khẩu" icon="key-outline" loading={saving} onPress={handleSave} />
    </BottomSheetModal>
  );
};

const DeleteAccountModal: React.FC<ModalProps> = ({ visible, onClose }) => {
  const { user, deleteAccount } = useAuth();
  // Tài khoản Google không có mật khẩu: phiên đăng nhập là đủ để xác nhận.
  const needsPassword = user?.hasPassword !== false;
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const runDelete = async () => {
    setDeleting(true);
    try {
      // Thành công thì AuthContext xoá phiên và app quay về màn đăng nhập.
      await deleteAccount(needsPassword ? password : undefined);
    } catch (error) {
      setDeleting(false);
      Alert.alert("Không thể xoá tài khoản", getApiErrorMessage(error, "Vui lòng thử lại."));
    }
  };

  const handleDelete = () => {
    if (needsPassword && !password) {
      Alert.alert("Thiếu mật khẩu", "Vui lòng nhập mật khẩu để xác nhận.");
      return;
    }
    Alert.alert(
      "Xoá vĩnh viễn tài khoản?",
      "Thao tác này không thể hoàn tác.",
      [
        { text: "Hủy", style: "cancel" },
        { text: "Xoá tài khoản", style: "destructive", onPress: runDelete },
      ]
    );
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      kicker="Xoá tài khoản"
      kickerColor={COLORS.danger}
      title="Xoá tài khoản"
    >
      <View style={styles.warningBox}>
        <Text style={styles.warningTitle}>Khi xoá tài khoản:</Text>
        <Text style={styles.warningItem}>• Họ tên, email, ảnh đại diện bị xoá khỏi hệ thống</Text>
        <Text style={styles.warningItem}>• Quán đã lưu, Hồ sơ Gu và hội thoại bị xoá</Text>
        <Text style={styles.warningItem}>
          • Đánh giá đã đăng vẫn hiển thị dưới tên "Người dùng đã xoá"
        </Text>
        {user?.role === "SHOP_OWNER" ? (
          <Text style={styles.warningItem}>
            • Quán bạn sở hữu trở về trạng thái chưa có chủ; đơn đang chờ duyệt bị huỷ
          </Text>
        ) : null}
      </View>
      {needsPassword ? (
        <FormField
          label="Nhập mật khẩu để xác nhận"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
      ) : null}
      <PrimaryButton
        label="Xoá tài khoản của tôi"
        icon="trash-outline"
        loading={deleting}
        onPress={handleDelete}
        style={{ backgroundColor: COLORS.danger }}
      />
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.subtle,
  },
  rowLabel: { flex: 1, fontSize: 13.5, fontWeight: "700" },
  sub: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 14 },
  avatarPreview: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarActions: { flex: 1, gap: 8 },
  avatarBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
  },
  avatarBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  warningBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  warningTitle: { fontSize: 12, fontWeight: "700", color: COLORS.danger },
  warningItem: { fontSize: 12, color: COLORS.textMain, lineHeight: 17 },
});

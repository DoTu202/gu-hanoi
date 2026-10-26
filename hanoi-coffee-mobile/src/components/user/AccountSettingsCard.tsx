import React, { ComponentProps, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "../../api/unwrap";
import { useAuth } from "../../context/AuthContext";
import { COLORS } from "../../theme/theme";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { FormField } from "../ui/FormField";
import { PrimaryButton } from "../ui/PrimaryButton";
import { SectionCard } from "../ui/SectionCard";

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
        title="TÀI KHOẢN"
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
          label="Đổi mật khẩu"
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
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const name = fullName.trim();
    const avatar = avatarUrl.trim();
    if (!name) {
      Alert.alert("Thiếu thông tin", "Họ và tên không được để trống.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        fullName: name,
        // Backend yêu cầu URL http(s) hợp lệ; để trống thì giữ nguyên ảnh cũ.
        ...(avatar ? { avatarUrl: avatar } : {}),
      });
      onClose();
    } catch (error) {
      Alert.alert("Lỗi", getApiErrorMessage(error, "Không thể cập nhật hồ sơ."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} kicker="HỒ SƠ" title="Chỉnh Sửa Hồ Sơ">
      <FormField label="Họ và tên" value={fullName} onChangeText={setFullName} maxLength={150} />
      <FormField
        label="Link ảnh đại diện"
        value={avatarUrl}
        onChangeText={setAvatarUrl}
        autoCapitalize="none"
        keyboardType="url"
        placeholder="https://..."
        hint="Tạm thời dán đường dẫn ảnh; tính năng tải ảnh từ máy sẽ có ở bản sau."
      />
      <PrimaryButton label="Lưu Hồ Sơ" icon="checkmark-circle-outline" loading={saving} onPress={handleSave} />
    </BottomSheetModal>
  );
};

const ChangePasswordModal: React.FC<ModalProps> = ({ visible, onClose }) => {
  const { changePassword } = useAuth();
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
    if (next.length < 6) {
      Alert.alert("Mật khẩu quá ngắn", "Mật khẩu mới phải có tối thiểu 6 ký tự.");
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

  return (
    <BottomSheetModal visible={visible} onClose={onClose} kicker="BẢO MẬT" title="Đổi Mật Khẩu">
      <Text style={styles.sub}>
        Sau khi đổi, các thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất.
      </Text>
      <FormField label="Mật khẩu hiện tại" secureTextEntry value={current} onChangeText={setCurrent} />
      <FormField label="Mật khẩu mới" secureTextEntry value={next} onChangeText={setNext} maxLength={72} />
      <FormField label="Nhập lại mật khẩu mới" secureTextEntry value={confirm} onChangeText={setConfirm} maxLength={72} />
      <PrimaryButton label="Đổi Mật Khẩu" icon="key-outline" loading={saving} onPress={handleSave} />
    </BottomSheetModal>
  );
};

const DeleteAccountModal: React.FC<ModalProps> = ({ visible, onClose }) => {
  const { user, deleteAccount } = useAuth();
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const runDelete = async () => {
    setDeleting(true);
    try {
      // Thành công thì AuthContext xoá phiên và app quay về màn đăng nhập.
      await deleteAccount(password);
    } catch (error) {
      setDeleting(false);
      Alert.alert("Không thể xoá tài khoản", getApiErrorMessage(error, "Vui lòng thử lại."));
    }
  };

  const handleDelete = () => {
    if (!password) {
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
      kicker="VÙNG NGUY HIỂM"
      kickerColor={COLORS.danger}
      title="Xoá Tài Khoản"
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
      <FormField
        label="Nhập mật khẩu để xác nhận"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <PrimaryButton
        label="Xoá Tài Khoản Của Tôi"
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
  warningBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  warningTitle: { fontSize: 12, fontWeight: "800", color: COLORS.danger },
  warningItem: { fontSize: 12, color: COLORS.textMain, lineHeight: 17 },
});

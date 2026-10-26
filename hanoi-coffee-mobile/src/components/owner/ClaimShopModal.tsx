import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../ui/Text";
import { getShopCoverImage } from "../../theme/shopImages";
import { COLORS } from "../../theme/theme";
import { AdminCatalogShopItem } from "../../types/api.types";
import { BottomSheetModal } from "../ui/BottomSheetModal";

interface ClaimShopModalProps {
  visible: boolean;
  catalogShops: AdminCatalogShopItem[];
  loadingCatalog: boolean;
  submittingClaim: boolean;
  onSearchCatalog: (keyword: string) => void;
  onClose: () => void;
  onSubmitClaim: (
    shop: AdminCatalogShopItem,
    proofNote: string
  ) => Promise<void>;
}

/**
 * Domain Component: Modal tìm kiếm và nhận quyền quản trị (Claim) quán có sẵn trong danh sách 95+ quán Hà Nội.
 */
export const ClaimShopModal: React.FC<ClaimShopModalProps> = ({
  visible,
  catalogShops,
  loadingCatalog,
  submittingClaim,
  onSearchCatalog,
  onClose,
  onSubmitClaim,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedShop, setSelectedShop] =
    useState<AdminCatalogShopItem | null>(null);
  const [proofNote, setProofNote] = useState<string>(
    "Tôi là chủ vận hành trực tiếp tại quán. Đính kèm fanpage/Instagram chính thức và số hotline quản lý để Admin đối chiếu."
  );

  const handleConfirm = async () => {
    if (!selectedShop) {
      Alert.alert(
        "Chọn quán",
        "Vui lòng chọn 1 quán trong danh sách để Claim."
      );
      return;
    }
    if (!proofNote.trim()) {
      Alert.alert(
        "Thiếu thông tin xác minh",
        "Vui lòng nhập ghi chú xác minh chủ quán (Fanpage, Instagram, SĐT quản lý)."
      );
      return;
    }

    try {
      await onSubmitClaim(selectedShop, proofNote);
      setSelectedShop(null);
    } catch {
      // Màn hình cha đã báo lỗi; giữ quán đang chọn để người dùng thử lại.
    }
  };

  return (
    <BottomSheetModal
      visible={visible}
      kicker="Xác thực quyền sở hữu"
      title="Claim quán có sẵn trên bản đồ"
      onClose={onClose}
      scrollable={false}
    >
      <View style={styles.searchBar}>
        <Ionicons name="search" size={16} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={(txt) => {
            setSearchQuery(txt);
            onSearchCatalog(txt);
          }}
          placeholder="Tìm tên quán (VD: Tranquil, All Day, Xofa...)"
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      <Text style={styles.fieldLabel}>
        Chọn quán của bạn trong danh sách ({catalogShops.length} quán):
      </Text>

      <View style={styles.claimShopListBox}>
        {loadingCatalog ? (
          <ActivityIndicator
            style={{ marginVertical: 20 }}
            color={COLORS.primary}
          />
        ) : (
          <View>
            {catalogShops.slice(0, 8).map((item) => {
              const isSelected = selectedShop?.id === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.claimShopItem,
                    isSelected && styles.claimShopItemActive,
                  ]}
                  onPress={() => setSelectedShop(item)}
                >
                  <Image
                    source={{
                      uri: getShopCoverImage(item.slug, item.coverImageUrl),
                    }}
                    style={styles.claimShopThumb}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.claimShopName,
                        isSelected && { color: COLORS.accent },
                      ]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <Text style={styles.claimShopAddr} numberOfLines={1}>
                      {item.addressLine}, Quận {item.district}
                    </Text>
                  </View>
                  <Ionicons
                    name={
                      isSelected ? "checkmark-circle" : "ellipse-outline"
                    }
                    size={20}
                    color={isSelected ? COLORS.accent : COLORS.border}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <Text style={styles.fieldLabel}>
        Thông tin chứng minh chủ sở hữu (Fanpage / SĐT / Giấy phép):
      </Text>
      <TextInput
        style={[styles.input, { minHeight: 62 }]}
        value={proofNote}
        onChangeText={setProofNote}
        multiline
      />

      <TouchableOpacity
        style={styles.submitModalBtn}
        onPress={handleConfirm}
        disabled={submittingClaim}
      >
        {submittingClaim ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons
              name="shield-checkmark"
              size={16}
              color={COLORS.white}
            />
            <Text style={styles.submitModalBtnText}>
              Gửi yêu cầu xác thực quyền sở hữu
            </Text>
          </>
        )}
      </TouchableOpacity>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.textMain,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  claimShopListBox: {
    maxHeight: 225,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    backgroundColor: COLORS.background,
    overflow: "hidden",
  },
  claimShopItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  claimShopItemActive: {
    backgroundColor: COLORS.brandSoft,
  },
  claimShopThumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: COLORS.border,
  },
  claimShopName: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  claimShopAddr: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.textMain,
  },
  submitModalBtn: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitModalBtnText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 14,
  },
});

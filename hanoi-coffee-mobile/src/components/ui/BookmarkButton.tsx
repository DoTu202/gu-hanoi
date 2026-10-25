import React from "react";
import { StyleProp, TouchableOpacity, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { COLORS } from "../../theme/theme";

export interface BookmarkButtonProps {
  shopId: string;
  size?: number;
  /** Màu icon khi chưa lưu (mặc định nâu đậm; dùng trắng trên ảnh tối). */
  inactiveColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Nút trái tim lưu/bỏ lưu quán. Đọc trạng thái trực tiếp từ `useAuth()`
 * nên mọi nơi hiển thị cùng một quán luôn đồng bộ.
 */
export const BookmarkButton: React.FC<BookmarkButtonProps> = ({
  shopId,
  size = 19,
  inactiveColor = COLORS.textMain,
  style,
}) => {
  const { bookmarkedShopIds, toggleBookmark } = useAuth();
  const isSaved = bookmarkedShopIds.includes(shopId);

  return (
    <TouchableOpacity
      style={style}
      onPress={() => toggleBookmark(shopId)}
      accessibilityRole="button"
      accessibilityLabel={isSaved ? "Bỏ lưu quán" : "Lưu quán"}
    >
      <Ionicons
        name={isSaved ? "heart" : "heart-outline"}
        size={size}
        color={isSaved ? COLORS.danger : inactiveColor}
      />
    </TouchableOpacity>
  );
};

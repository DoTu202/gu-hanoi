import React from "react";
import { StyleProp, TouchableOpacity, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useIsBookmarked, useToggleBookmark } from "../../hooks/useBookmarks";
import { COLORS } from "../../theme/theme";

export interface BookmarkButtonProps {
  shopId: string;
  size?: number;
  /** Màu icon khi chưa lưu (mặc định nâu đậm; dùng trắng trên ảnh tối). */
  inactiveColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Nút trái tim lưu/bỏ lưu quán. Chỉ render lại khi trạng thái lưu của chính quán này đổi;
 * hiển thị lạc quan trong lúc request đang chạy.
 */
export const BookmarkButton: React.FC<BookmarkButtonProps> = React.memo(
  ({ shopId, size = 19, inactiveColor = COLORS.textMain, style }) => {
    const savedOnServer = useIsBookmarked(shopId);
    const toggle = useToggleBookmark();
    const isSaved = toggle.isPending
      ? !toggle.variables.currentlySaved
      : savedOnServer;

    return (
      <TouchableOpacity
        style={style}
        disabled={toggle.isPending}
        onPress={() => toggle.mutate({ shopId, currentlySaved: savedOnServer })}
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
  }
);

import React, { ReactNode, useState } from "react";
import { Image, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usableShopImage } from "../../theme/shopImages";
import { COLORS, getStyleMeta } from "../../theme/theme";

export interface ShopPhotoProps {
  uri?: string | null;
  /** Phong cách chính của quán: quyết định màu và icon của ảnh thay thế. */
  styleCode?: string | null;
  /** `cover` cho ảnh lớn (icon to lệch góc), `thumb` cho ảnh nhỏ (icon ở giữa). */
  variant?: "cover" | "thumb";
  /** Kích thước, bo góc… của khung ảnh. */
  style?: StyleProp<ViewStyle>;
  /** Lớp phủ trên ảnh (điểm, nút lưu…). */
  children?: ReactNode;
}

/**
 * Ảnh quán. Khi quán chưa có ảnh, link không dùng được hoặc ảnh tải lỗi, hiện ảnh thay thế
 * theo phong cách quán (nền nhạt cùng màu + icon) để bố cục photo-first vẫn đẹp.
 */
export const ShopPhoto: React.FC<ShopPhotoProps> = ({
  uri,
  styleCode,
  variant = "cover",
  style,
  children,
}) => {
  const source = usableShopImage(uri);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = source !== null && failedUri !== source;
  const meta = getStyleMeta(styleCode);

  return (
    <View style={[styles.frame, style]}>
      {showImage ? (
        <Image
          source={{ uri: source }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailedUri(source)}
        />
      ) : (
        <View
          style={[StyleSheet.absoluteFill, styles.placeholder, { backgroundColor: `${meta.color}1F` }]}
          accessibilityLabel={`Ảnh minh hoạ: ${meta.nameVi}`}
        >
          {variant === "cover" ? (
            <>
              <View style={[styles.blob, { backgroundColor: `${meta.color}1A` }]} />
              <MaterialCommunityIcons
                name={meta.iconName}
                size={132}
                color={`${meta.color}38`}
                style={styles.bigIcon}
              />
              <MaterialCommunityIcons
                name="coffee-outline"
                size={28}
                color={`${meta.color}59`}
                style={styles.smallIcon}
              />
            </>
          ) : (
            <MaterialCommunityIcons name={meta.iconName} size={24} color={meta.color} />
          )}
        </View>
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { overflow: "hidden", backgroundColor: COLORS.subtle },
  placeholder: { alignItems: "center", justifyContent: "center" },
  blob: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    top: -90,
    left: -70,
  },
  bigIcon: {
    position: "absolute",
    right: -14,
    bottom: -18,
    transform: [{ rotate: "-12deg" }],
  },
  smallIcon: { position: "absolute", left: 22, bottom: 20 },
});

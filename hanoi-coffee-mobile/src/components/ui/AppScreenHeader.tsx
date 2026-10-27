import React, { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS, SPACING, TYPE } from "../../theme/theme";
import { useResponsive } from "../../hooks/useResponsive";
import { GuLogo } from "../brand/GuLogo";
import { Text } from "./Text";

export interface AppScreenHeaderProps {
  /** Dòng nhỏ phía trên tiêu đề (vai trò / khu vực), viết thường kiểu câu. */
  kicker: string;
  title: string;
  showBrandLogo?: boolean;
  kickerIcon?: string;
  rightSlot?: ReactNode;
  children?: ReactNode;
}

/**
 * Header đầu màn hình (nền sáng), tự chừa vùng tai thỏ / status bar.
 * Bố cục theo composition: `rightSlot` cho nút bên phải, `children` cho hàng phụ bên dưới
 * (bộ lọc, segmented control…). Tiêu đề xuống tối đa 2 dòng thay vì bị cắt.
 */
export const AppScreenHeader: React.FC<AppScreenHeaderProps> = React.memo(
  ({ kicker, title, showBrandLogo = false, kickerIcon, rightSlot, children }) => {
    const insets = useSafeAreaInsets();
    const { rf, horizontalPadding } = useResponsive();

    return (
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + SPACING.sm, paddingHorizontal: horizontalPadding },
        ]}
      >
        <StatusBar style="dark" />
        <View style={styles.topRow}>
          {showBrandLogo ? <GuLogo variant="icon" size={rf(40)} /> : null}

          <View style={styles.textCol}>
            <View style={styles.kickerRow}>
              {kickerIcon ? (
                <MaterialCommunityIcons
                  name={kickerIcon as React.ComponentProps<typeof MaterialCommunityIcons>["name"]}
                  size={rf(13)}
                  color={COLORS.accent}
                />
              ) : null}
              <Text style={[styles.kickerText, { fontSize: rf(12) }]} numberOfLines={1}>
                {kicker}
              </Text>
            </View>
            <Text
              style={[styles.titleText, { fontSize: rf(TYPE.title.fontSize), lineHeight: rf(TYPE.title.lineHeight) }]}
              numberOfLines={2}
            >
              {title}
            </Text>
          </View>

          {rightSlot ? <View style={styles.rightWrap}>{rightSlot}</View> : null}
        </View>

        {children ? <View style={styles.bottomSlot}>{children}</View> : null}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.background,
    paddingBottom: SPACING.sm,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xxs,
    marginBottom: 2,
  },
  kickerText: {
    flexShrink: 1,
    fontWeight: "600",
    color: COLORS.accent,
  },
  titleText: {
    fontWeight: "800",
    color: COLORS.textMain,
    letterSpacing: -0.2,
  },
  rightWrap: {
    flexShrink: 0,
    maxWidth: "42%",
    alignItems: "flex-end",
  },
  bottomSlot: {
    marginTop: SPACING.sm,
  },
});

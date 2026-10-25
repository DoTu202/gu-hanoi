import React, { ReactNode } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";
import { useResponsive } from "../../hooks/useResponsive";

const APP_LOGO = require("../../../assets/icon.png");

export interface AppScreenHeaderProps {
  kicker: string;
  title: string;
  variant?: "dark" | "light";
  showBrandLogo?: boolean;
  kickerIcon?: string;
  rightSlot?: ReactNode;
  children?: ReactNode;
}

/**
 * Composable top screen header following React's composition pattern (`rightSlot` & `children`).
 * Handles SafeArea top inset seamlessly so dark headers extend behind the status bar.
 * Tiêu đề được xuống tối đa 2 dòng thay vì bị cắt khi `rightSlot` chiếm chỗ.
 */
export const AppScreenHeader: React.FC<AppScreenHeaderProps> = React.memo(
  ({
    kicker,
    title,
    variant = "dark",
    showBrandLogo = false,
    kickerIcon,
    rightSlot,
    children,
  }) => {
    const insets = useSafeAreaInsets();
    const { rf, horizontalPadding } = useResponsive();
    const isDark = variant === "dark";
    const kickerColor = isDark ? "#FDE68A" : COLORS.accent;

    return (
      <View
        style={[
          styles.headerBase,
          isDark ? styles.headerDark : styles.headerLight,
          {
            paddingTop: insets.top + 12,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.topRow}>
          {showBrandLogo ? (
            <Image
              source={APP_LOGO}
              style={[
                styles.brandLogo,
                { width: rf(42), height: rf(42) },
                isDark && styles.brandLogoDarkBorder,
              ]}
            />
          ) : null}

          <View style={styles.textCol}>
            <View style={styles.kickerRow}>
              {kickerIcon ? (
                <MaterialCommunityIcons
                  name={kickerIcon as any}
                  size={rf(12)}
                  color={kickerColor}
                />
              ) : (
                <Ionicons name="sparkles" size={rf(11)} color={kickerColor} />
              )}
              <Text
                style={[styles.kickerText, { color: kickerColor, fontSize: rf(10.5) }]}
                numberOfLines={1}
              >
                {kicker}
              </Text>
            </View>
            <Text
              style={[
                styles.titleText,
                {
                  fontSize: rf(20),
                  lineHeight: rf(25),
                  color: isDark ? COLORS.white : COLORS.textMain,
                },
              ]}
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
  headerBase: {
    paddingBottom: 16,
  },
  headerDark: {
    backgroundColor: COLORS.textMain,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerLight: {
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  brandLogo: {
    borderRadius: 12,
  },
  brandLogoDarkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
  },
  kickerText: {
    flexShrink: 1,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  titleText: {
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  rightWrap: {
    flexShrink: 0,
    maxWidth: "42%",
    alignItems: "flex-end",
  },
  bottomSlot: {
    marginTop: 14,
  },
});

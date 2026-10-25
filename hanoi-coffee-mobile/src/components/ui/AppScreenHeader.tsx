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

    return (
      <View
        style={[
          styles.headerBase,
          isDark ? styles.headerDark : styles.headerLight,
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            {showBrandLogo && (
              <Image
                source={APP_LOGO}
                style={[
                  styles.brandLogo,
                  isDark && styles.brandLogoDarkBorder,
                ]}
              />
            )}
            <View style={{ flex: 1 }}>
              <View style={styles.kickerRow}>
                {kickerIcon ? (
                  <MaterialCommunityIcons
                    name={kickerIcon as any}
                    size={12}
                    color={isDark ? "#FDE68A" : COLORS.accent}
                  />
                ) : (
                  <Ionicons
                    name="sparkles"
                    size={11}
                    color={isDark ? "#FDE68A" : COLORS.accent}
                  />
                )}
                <Text
                  style={[
                    styles.kickerText,
                    { color: isDark ? "#FDE68A" : COLORS.accent },
                  ]}
                >
                  {kicker}
                </Text>
              </View>
              <Text
                style={[
                  styles.titleText,
                  {
                    fontSize: rf(19),
                    color: isDark ? COLORS.white : COLORS.textMain,
                  },
                ]}
                numberOfLines={1}
              >
                {title}
              </Text>
            </View>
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
    paddingBottom: 14,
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
    justifyContent: "space-between",
    gap: 10,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  brandLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  brandLogoDarkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  kickerText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  titleText: {
    fontWeight: "800",
    marginTop: 1,
  },
  rightWrap: {
    flexShrink: 0,
  },
  bottomSlot: {
    marginTop: 12,
  },
});

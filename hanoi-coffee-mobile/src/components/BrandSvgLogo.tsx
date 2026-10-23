import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
  SvgUri,
} from "react-native-svg";
import {
  Coffee,
  Compass,
  Croissant,
  CupSoda,
  Laptop,
  Sparkles,
  Trees,
  Wine,
} from "lucide-react-native";
import { COLORS, getStyleMeta } from "../theme/theme";

interface AppBrandLogoSvgProps {
  size?: number;
  remoteSvgUrl?: string | null;
}

/** Render the app logo from a remote SVG or a local vector fallback. */
export const AppBrandLogoSvg: React.FC<AppBrandLogoSvgProps> = ({
  size = 64,
  remoteSvgUrl,
}) => {
  const [svgError, setSvgError] = useState(false);

  if (remoteSvgUrl && !svgError) {
    return (
      <View
        style={[
          styles.centerWrap,
          { width: size, height: size, borderRadius: size * 0.32 },
        ]}
      >
        <SvgUri
          width={size * 0.78}
          height={size * 0.78}
          uri={remoteSvgUrl}
          onError={() => setSvgError(true)}
        />
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Defs>
          <LinearGradient
            id="brandBgGrad"
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0%" stopColor="#4A2C11" />
            <Stop offset="100%" stopColor="#8B4513" />
          </LinearGradient>
          <LinearGradient
            id="cupAccentGrad"
            x1="16"
            y1="22"
            x2="48"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0%" stopColor="#FAF6F0" />
            <Stop offset="100%" stopColor="#E6DEC8" />
          </LinearGradient>
        </Defs>

        <Rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="20"
          fill="url(#brandBgGrad)"
        />
        <Circle
          cx="32"
          cy="32"
          r="25"
          stroke="#FAF6F0"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />

        <Path
          d="M23 15C23 12.5 25 11.5 25 9"
          stroke="#FBBF24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <Path
          d="M31 14C31 11 33.5 10 33.5 7"
          stroke="#FBBF24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <Path
          d="M39 15C39 12.5 41 11.5 41 9"
          stroke="#FBBF24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        <Path
          d="M16 23H44V35C44 42.732 37.732 49 30 49C22.268 49 16 42.732 16 35V23Z"
          fill="url(#cupAccentGrad)"
        />
        <Path
          d="M44 26H47.5C50.5376 26 53 28.4624 53 31.5C53 34.5376 50.5376 37 47.5 37H44"
          stroke="#FAF6F0"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <Path
          d="M14 52H48"
          stroke="#FBBF24"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
};

interface ShopLogoSvgBadgeProps {
  shopSlug?: string;
  styleCode?: string | null;
  remoteLogoSvgUrl?: string | null;
  size?: number;
}

/** Render a shop's remote logo or a style-specific vector badge. */
export const ShopLogoSvgBadge: React.FC<ShopLogoSvgBadgeProps> = ({
  styleCode,
  remoteLogoSvgUrl,
  size = 44,
}) => {
  const [failedRemote, setFailedRemote] = useState(false);
  const meta = getStyleMeta(styleCode);

  if (remoteLogoSvgUrl && !failedRemote) {
    return (
      <View
        style={[
          styles.shopBadgeWrap,
          {
            width: size,
            height: size,
            borderRadius: size * 0.32,
            backgroundColor: meta.color,
          },
        ]}
      >
        <SvgUri
          width={size * 0.72}
          height={size * 0.72}
          uri={remoteLogoSvgUrl}
          onError={() => setFailedRemote(true)}
        />
      </View>
    );
  }

  const iconSize = Math.round(size * 0.5);
  const renderLucideStyleIcon = () => {
    switch (styleCode) {
      case "SPECIALTY":
        return (
          <Coffee size={iconSize} color={COLORS.white} strokeWidth={2.2} />
        );
      case "MATCHA_TEA":
        return (
          <CupSoda size={iconSize} color={COLORS.white} strokeWidth={2.2} />
        );
      case "BAKERY_BRUNCH":
        return (
          <Croissant size={iconSize} color={COLORS.white} strokeWidth={2.2} />
        );
      case "WORK_STUDY":
        return (
          <Laptop size={iconSize} color={COLORS.white} strokeWidth={2.2} />
        );
      case "VILLA_GARDEN":
        return <Trees size={iconSize} color={COLORS.white} strokeWidth={2.2} />;
      case "HIDDEN_ALLEY":
        return (
          <Compass size={iconSize} color={COLORS.white} strokeWidth={2.2} />
        );
      case "CAFE_WINE":
        return <Wine size={iconSize} color={COLORS.white} strokeWidth={2.2} />;
      default:
        return (
          <Sparkles size={iconSize} color={COLORS.white} strokeWidth={2.2} />
        );
    }
  };

  return (
    <View
      style={[
        styles.shopBadgeWrap,
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: meta.color,
        },
      ]}
    >
      <Svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx="22"
          cy="22"
          r="18"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          fill="none"
        />
      </Svg>
      {renderLucideStyleIcon()}
    </View>
  );
};

interface UserAvatarSvgProps {
  seedName?: string;
  size?: number;
}

/** Render a generated avatar with a local SVG fallback. */
export const UserAvatarSvg: React.FC<UserAvatarSvgProps> = ({
  seedName = "HanoiCoffeeUser",
  size = 42,
}) => {
  const [error, setError] = useState(false);
  const encodedSeed = encodeURIComponent(seedName.trim() || "CoffeeLover");
  const dicebearSvgUrl = `https://api.dicebear.com/9.x/notionists/svg?seed=${encodedSeed}&backgroundColor=f2ece1`;

  return (
    <View
      style={[
        styles.avatarWrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      {!error ? (
        <SvgUri
          width={size}
          height={size}
          uri={dicebearSvgUrl}
          onError={() => setError(true)}
        />
      ) : (
        <Svg
          width={size * 0.65}
          height={size * 0.65}
          viewBox="0 0 24 24"
          fill="none"
        >
          <Circle cx="12" cy="8" r="4" stroke={COLORS.white} strokeWidth="2" />
          <Path
            d="M5 20C5 16.6863 8.13401 14 12 14C15.866 14 19 16.6863 19 20"
            stroke={COLORS.white}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Svg>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  centerWrap: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    overflow: "hidden",
  },
  shopBadgeWrap: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarWrap: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
});

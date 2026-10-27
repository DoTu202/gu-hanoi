import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, SvgUri } from "react-native-svg";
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
          stroke={COLORS.white}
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

import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, SvgUri } from "react-native-svg";
import { COLORS } from "../theme/theme";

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
  avatarWrap: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
});

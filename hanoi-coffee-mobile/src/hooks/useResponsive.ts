import { useWindowDimensions, PixelRatio } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Standard iPhone design width in logical pixels.
const BASE_WIDTH = 393;

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallPhone = width < 360;
  const isTablet = width >= 768;
  const isLandscape = width > height;

  // Clamp scaling to keep layouts readable on very small and large screens.
  const scaleFactor = Math.min(Math.max(width / BASE_WIDTH, 0.88), 1.22);

  const rf = (size: number): number => {
    return Math.round(PixelRatio.roundToNearestPixel(size * scaleFactor));
  };

  const rs = (space: number): number => {
    return Math.round(space * scaleFactor);
  };

  const numColumns = isTablet ? 2 : 1;

  const contentMaxWidth = isTablet ? 860 : width;
  const horizontalPadding = isTablet ? 24 : isSmallPhone ? 12 : 16;

  return {
    width,
    height,
    insets,
    isSmallPhone,
    isTablet,
    isLandscape,
    numColumns,
    contentMaxWidth,
    horizontalPadding,
    rf,
    rs,
  };
}

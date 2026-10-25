import { Alert, Linking, Platform } from "react-native";

export interface MapDestinationTarget {
  name: string;
  addressLine?: string;
  district?: string;
  latitude: number;
  longitude: number;
}

/**
 * Shared utility for opening external turn-by-turn directions in Google Maps or Apple Maps.
 * Eliminates duplicated linking logic across MapScreen, ShopDetailScreen, and ShopCard.
 */
export async function openDirectionsToShop(
  target: MapDestinationTarget,
  provider?: "google" | "apple"
): Promise<void> {
  const { latitude, longitude, name, addressLine, district } = target;
  const queryLabel = encodeURIComponent(
    `${name}, ${addressLine || ""} ${district || "Hà Nội"}`.trim()
  );

  const openGoogleMaps = async () => {
    const nativeGoogleUrl = Platform.select({
      ios: `comgooglemaps://?daddr=${latitude},${longitude}&directionsmode=driving`,
      android: `google.navigation:q=${latitude},${longitude}`,
    });
    const webGoogleUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;

    try {
      if (nativeGoogleUrl && (await Linking.canOpenURL(nativeGoogleUrl))) {
        await Linking.openURL(nativeGoogleUrl);
        return;
      }
      await Linking.openURL(webGoogleUrl);
    } catch {
      Alert.alert(
        "Không thể mở bản đồ",
        "Vui lòng kiểm tra ứng dụng Google Maps hoặc trình duyệt của bạn."
      );
    }
  };

  const openAppleMaps = async () => {
    const appleUrl = `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${queryLabel}&dirflg=d`;
    try {
      await Linking.openURL(appleUrl);
    } catch {
      await openGoogleMaps();
    }
  };

  if (provider === "google") {
    await openGoogleMaps();
    return;
  }

  if (provider === "apple") {
    await openAppleMaps();
    return;
  }

  if (Platform.OS === "ios") {
    Alert.alert(
      `Chỉ đường tới ${name}`,
      addressLine
        ? `${addressLine}${district ? `, Quận ${district}` : ""}`
        : "Chọn ứng dụng bản đồ bạn muốn sử dụng:",
      [
        {
          text: "Google Maps",
          onPress: () => {
            void openGoogleMaps();
          },
        },
        {
          text: "Apple Maps",
          onPress: () => {
            void openAppleMaps();
          },
        },
        { text: "Hủy", style: "cancel" },
      ]
    );
  } else {
    await openGoogleMaps();
  }
}

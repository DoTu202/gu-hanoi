import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import MapView, { Marker } from "react-native-maps";
import { COLORS } from "../../theme/theme";
import { LatLng } from "../../utils/location";

/** Khoảng cách hai điểm (mét), công thức haversine. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface LocationCompareMapProps {
  current: LatLng;
  proposed: LatLng;
}

/** Bản đồ tĩnh so sánh vị trí hiện tại (ghim xám) với vị trí đề xuất (ghim cam). */
export const LocationCompareMap: React.FC<LocationCompareMapProps> = ({ current, proposed }) => {
  const meters = Math.round(distanceMeters(current, proposed));
  // Khung nhìn bao cả hai ghim, chừa lề để ghim không sát mép.
  const delta = Math.max(
    Math.abs(current.lat - proposed.lat),
    Math.abs(current.lng - proposed.lng)
  ) * 2.4 + 0.003;

  return (
    <View style={styles.wrap}>
      <View style={styles.map}>
        <MapView
          key={`${current.lat},${current.lng},${proposed.lat},${proposed.lng}`}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          liteMode={Platform.OS === "android"}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          toolbarEnabled={false}
          initialRegion={{
            latitude: (current.lat + proposed.lat) / 2,
            longitude: (current.lng + proposed.lng) / 2,
            latitudeDelta: delta,
            longitudeDelta: delta,
          }}
        >
          <Marker
            coordinate={{ latitude: current.lat, longitude: current.lng }}
            pinColor={COLORS.textMuted}
            title="Vị trí hiện tại"
          />
          <Marker
            coordinate={{ latitude: proposed.lat, longitude: proposed.lng }}
            pinColor={COLORS.accent}
            title="Vị trí đề xuất"
          />
        </MapView>
      </View>
      <Text style={styles.caption}>
        Ghim xám: hiện tại • Ghim cam: đề xuất • Dịch chuyển{" "}
        <Text style={styles.captionStrong}>
          {meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`}
        </Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 4, marginTop: 6 },
  map: {
    height: 140,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  caption: { fontSize: 11, color: COLORS.textMuted },
  captionStrong: { fontWeight: "700", color: COLORS.textMain },
});

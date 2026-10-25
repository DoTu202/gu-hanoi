import * as Location from "expo-location";

export interface LatLng {
  lat: number;
  lng: number;
}

/** Tâm Hồ Hoàn Kiếm: dùng làm fallback khi không lấy được GPS. */
export const DEFAULT_HANOI_CENTER: LatLng = { lat: 21.0285, lng: 105.8542 };

/**
 * Xin quyền vị trí foreground và trả về tọa độ hiện tại.
 * Trả về `null` nếu người dùng từ chối hoặc GPS không khả dụng (không throw).
 */
export async function getCurrentCoords(
  accuracy: Location.Accuracy = Location.Accuracy.Balanced
): Promise<LatLng | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const loc = await Location.getCurrentPositionAsync({ accuracy });
    return { lat: loc.coords.latitude, lng: loc.coords.longitude };
  } catch {
    return null;
  }
}

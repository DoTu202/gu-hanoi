import * as Location from "expo-location";

export interface LatLng {
  lat: number;
  lng: number;
}

/** Tâm Hồ Hoàn Kiếm: dùng làm fallback khi không lấy được GPS. */
export const DEFAULT_HANOI_CENTER: LatLng = { lat: 21.0285, lng: 105.8542 };

/** Xa tâm hơn mức này thì coi như không ở Hà Nội (vd. Simulator mặc định ở California). */
export const HANOI_SERVICE_RADIUS_METERS = 30_000;

/** Khoảng cách đường chim bay (công thức haversine), tính bằng mét. */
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

export interface SearchCenter extends LatLng {
  /** `true` khi tâm là vị trí thật của người dùng. */
  isDeviceLocation: boolean;
}

/**
 * Tâm tìm quán cho Trang chủ: vị trí thật nếu có và nằm trong Hà Nội, ngược lại là Hồ Hoàn Kiếm.
 * Làm tròn 3 chữ số (~110 m) để GPS rung nhẹ không đổi query key và gọi lại API liên tục.
 */
export function resolveSearchCenter(device: LatLng | null): SearchCenter {
  if (!device || distanceMeters(device, DEFAULT_HANOI_CENTER) > HANOI_SERVICE_RADIUS_METERS) {
    return { ...DEFAULT_HANOI_CENTER, isDeviceLocation: false };
  }
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return { lat: round(device.lat), lng: round(device.lng), isDeviceLocation: true };
}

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

/** Bỏ dấu, chữ thường, bỏ tiền tố "Quận/Huyện/District" để so khớp tên quận. */
function normalizeDistrictName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\b(quan|huyen|thi xa|district)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/** Tên quận chuẩn trong `candidates` khớp với một chuỗi bất kỳ (vd. "Quận Ba Đình", "Ba Dinh District"). */
export function matchDistrictName(raw: string | null | undefined, candidates: string[]): string | undefined {
  if (!raw) return undefined;
  const key = normalizeDistrictName(raw);
  if (!key) return undefined;
  return candidates.find((name) => normalizeDistrictName(name) === key);
}

export interface ReverseGeocodeResult {
  /** "Số nhà + tên phố" nếu có. */
  addressLine?: string;
  /** Tên quận/huyện thô do hệ điều hành trả về. */
  districtRaw?: string;
}

/**
 * Đổi toạ độ thành địa chỉ bằng geocoder của hệ điều hành. Trả về `{}` nếu thất bại
 * (không mạng, không có quyền, hoặc không có kết quả). Không bao giờ throw.
 */
export async function reverseGeocode(coords: LatLng): Promise<ReverseGeocodeResult> {
  try {
    const [place] = await Location.reverseGeocodeAsync({
      latitude: coords.lat,
      longitude: coords.lng,
    });
    if (!place) return {};
    const street = [place.streetNumber, place.street].filter(Boolean).join(" ").trim();
    return {
      addressLine: street || place.name || undefined,
      districtRaw: place.district || place.subregion || undefined,
    };
  } catch {
    return {};
  }
}

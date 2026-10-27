import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_HANOI_CENTER,
  getCurrentCoords,
  LatLng,
} from "../utils/location";

/**
 * Custom Hook: Vị trí GPS của người dùng, mặc định là tâm Hà Nội cho tới khi có GPS thật.
 * - `requestOnMount`: tự xin quyền khi mount (Map, Chat AI).
 * - `locate()`: xin lại vị trí theo yêu cầu (nút "Vị trí của tôi"); trả về `null` nếu thất bại.
 */
export function useCurrentLocation({ requestOnMount = true } = {}) {
  const [coords, setCoords] = useState<LatLng>(DEFAULT_HANOI_CENTER);
  const [hasDeviceLocation, setHasDeviceLocation] = useState<boolean>(false);

  const locate = useCallback(async (): Promise<LatLng | null> => {
    const next = await getCurrentCoords();
    if (next) {
      setCoords(next);
      setHasDeviceLocation(true);
    }
    return next;
  }, []);

  useEffect(() => {
    if (requestOnMount) locate();
  }, [requestOnMount, locate]);

  return { coords, hasDeviceLocation, locate };
}

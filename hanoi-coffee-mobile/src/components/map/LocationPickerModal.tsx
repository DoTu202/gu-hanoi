import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../ui/Text";
import MapView, { Marker, Region } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { HANOI_DISTRICT_PRESETS } from "../../constants/shopPresets";
import { COLORS } from "../../theme/theme";
import {
  DEFAULT_HANOI_CENTER,
  getCurrentCoords,
  LatLng,
  matchDistrictName,
  reverseGeocode,
} from "../../utils/location";
import { PrimaryButton } from "../ui/PrimaryButton";

/** Zoom đủ gần để thấy số nhà, ngõ. */
const PICK_DELTA = 0.004;
/** Chờ bản đồ đứng yên rồi mới tra địa chỉ, tránh gọi geocoder liên tục khi kéo. */
const GEOCODE_DEBOUNCE_MS = 450;
const DISTRICT_NAMES = HANOI_DISTRICT_PRESETS.map((p) => p.district);

export interface PickedLocation extends LatLng {
  /** Quận khớp với danh sách quận của app (nếu geocoder trả về tên nhận ra được). */
  district?: string;
  /** Gợi ý "số nhà + phố" từ geocoder; người dùng vẫn nên tự kiểm tra. */
  addressLine?: string;
}

export interface LocationPickerModalProps {
  visible: boolean;
  initial: LatLng | null;
  title?: string;
  onClose: () => void;
  onConfirm: (picked: PickedLocation) => void;
}

/**
 * Chọn vị trí quán trên bản đồ: ghim cố định ở giữa màn hình, người dùng kéo bản đồ
 * để đặt ghim đúng cửa quán. Hiện địa chỉ gợi ý theo vị trí ghim.
 */
export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  visible,
  initial,
  title = "Chọn vị trí quán",
  onClose,
  onConfirm,
}) => {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const [center, setCenter] = useState<LatLng>(initial ?? DEFAULT_HANOI_CENTER);
  const [suggestion, setSuggestion] = useState<Omit<PickedLocation, "lat" | "lng">>({});
  const [geocoding, setGeocoding] = useState<boolean>(false);
  const [locating, setLocating] = useState<boolean>(false);
  const geocodeSeq = useRef(0);

  // Mỗi lần mở lại modal, bắt đầu từ vị trí đang lưu trong form (chỉ khi mở,
  // nên `initial` cố ý không nằm trong deps).
  useEffect(() => {
    if (visible) {
      setCenter(initial ?? DEFAULT_HANOI_CENTER);
      setSuggestion({});
    }
  }, [visible]);

  // Tra địa chỉ cho vị trí ghim; bỏ kết quả của các lần tra cũ hơn.
  useEffect(() => {
    if (!visible) return;
    const seq = ++geocodeSeq.current;
    setGeocoding(true);
    const timer = setTimeout(async () => {
      const result = await reverseGeocode(center);
      if (seq !== geocodeSeq.current) return;
      setSuggestion({
        addressLine: result.addressLine,
        district: matchDistrictName(result.districtRaw, DISTRICT_NAMES),
      });
      setGeocoding(false);
    }, GEOCODE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [center, visible]);

  const handleRegionChangeComplete = useCallback((region: Region) => {
    setCenter({ lat: region.latitude, lng: region.longitude });
  }, []);

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    const coords = await getCurrentCoords();
    setLocating(false);
    if (!coords) return;
    mapRef.current?.animateToRegion(
      {
        latitude: coords.lat,
        longitude: coords.lng,
        latitudeDelta: PICK_DELTA,
        longitudeDelta: PICK_DELTA,
      },
      400
    );
  };

  const start = initial ?? DEFAULT_HANOI_CENTER;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={{
            latitude: start.lat,
            longitude: start.lng,
            latitudeDelta: PICK_DELTA,
            longitudeDelta: PICK_DELTA,
          }}
          showsUserLocation
          showsMyLocationButton={false}
          onRegionChangeComplete={handleRegionChangeComplete}
        />

        {/* Ghim cố định ở tâm bản đồ; mũi ghim (đáy icon) chính là vị trí được chọn. */}
        <View pointerEvents="none" style={styles.pinWrap}>
          <Ionicons name="location" size={44} color={COLORS.accent} />
          <View style={styles.pinShadow} />
        </View>

        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity
            style={styles.roundBtn}
            onPress={onClose}
            accessibilityLabel="Đóng"
          >
            <Ionicons name="close" size={20} color={COLORS.textMain} />
          </TouchableOpacity>
          <View style={styles.titlePill}>
            <Text style={styles.titleText} numberOfLines={1}>
              {title}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.roundBtn}
            onPress={handleUseCurrentLocation}
            disabled={locating}
            accessibilityLabel="Dùng vị trí hiện tại của tôi"
          >
            {locating ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Ionicons name="locate" size={20} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.hint}>Kéo bản đồ để đặt ghim đúng cửa quán</Text>
          <View style={styles.addressRow}>
            <Ionicons name="navigate-circle-outline" size={18} color={COLORS.primary} />
            <View style={{ flex: 1 }}>
              {geocoding ? (
                <Text style={styles.addressMuted}>Đang tìm địa chỉ…</Text>
              ) : suggestion.addressLine || suggestion.district ? (
                <Text style={styles.addressText} numberOfLines={2}>
                  {[suggestion.addressLine, suggestion.district && `Quận ${suggestion.district}`]
                    .filter(Boolean)
                    .join(", ")}
                </Text>
              ) : (
                <Text style={styles.addressMuted}>Không tìm thấy địa chỉ gợi ý</Text>
              )}
              <Text style={styles.coords}>
                {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
              </Text>
            </View>
          </View>
          <PrimaryButton
            label="Chọn vị trí này"
            icon="checkmark-circle"
            onPress={() => onConfirm({ ...center, ...suggestion })}
            style={{ marginTop: 12 }}
          />
        </View>
      </View>
    </Modal>
  );
};

export interface LocationFieldProps {
  lat: number | null;
  lng: number | null;
  label?: string;
  hint?: string;
  onPick: (picked: PickedLocation) => void;
  /** Vị trí cũ (vd. vị trí hiện tại của quán) hiện thành ghim xám để so sánh. */
  previous?: LatLng | null;
}

/**
 * Ô "Vị trí trên bản đồ" trong form: bản đồ nhỏ không tương tác + nút mở `LocationPickerModal`.
 */
export const LocationField: React.FC<LocationFieldProps> = ({
  lat,
  lng,
  label = "Vị trí trên bản đồ *",
  hint,
  onPick,
  previous,
}) => {
  const [pickerVisible, setPickerVisible] = useState<boolean>(false);
  const hasValue = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);
  const current = hasValue ? { lat: lat as number, lng: lng as number } : null;

  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        style={styles.preview}
        activeOpacity={0.85}
        onPress={() => setPickerVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Chọn vị trí quán trên bản đồ"
      >
        {current ? (
          <MapView
            key={`${current.lat},${current.lng}`}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
            liteMode={Platform.OS === "android"}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
            pitchEnabled={false}
            toolbarEnabled={false}
            initialRegion={{
              latitude: current.lat,
              longitude: current.lng,
              latitudeDelta: previous ? 0.012 : 0.005,
              longitudeDelta: previous ? 0.012 : 0.005,
            }}
          >
            {previous ? (
              <Marker
                coordinate={{ latitude: previous.lat, longitude: previous.lng }}
                pinColor={COLORS.textMuted}
                opacity={0.8}
              />
            ) : null}
            <Marker
              coordinate={{ latitude: current.lat, longitude: current.lng }}
              pinColor={COLORS.accent}
            />
          </MapView>
        ) : (
          <View style={styles.previewEmpty}>
            <Ionicons name="map-outline" size={26} color={COLORS.primary} />
            <Text style={styles.previewEmptyText}>Chạm để chọn vị trí trên bản đồ</Text>
          </View>
        )}
        <View style={styles.previewAction}>
          <Ionicons name="pin-outline" size={13} color={COLORS.white} />
          <Text style={styles.previewActionText}>{current ? "Đổi vị trí" : "Chọn vị trí"}</Text>
        </View>
      </TouchableOpacity>
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}

      <LocationPickerModal
        visible={pickerVisible}
        initial={current}
        onClose={() => setPickerVisible(false)}
        onConfirm={(picked) => {
          setPickerVisible(false);
          onPick(picked);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  pinWrap: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 44,
    height: 44,
    // Đưa mũi ghim (đáy icon) trùng tâm bản đồ.
    marginLeft: -22,
    marginTop: -44,
    alignItems: "center",
  },
  pinShadow: {
    position: "absolute",
    bottom: -3,
    width: 10,
    height: 4,
    borderRadius: 5,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.textMain,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  titlePill: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 21,
    paddingHorizontal: 14,
    paddingVertical: 11,
    elevation: 3,
    shadowColor: COLORS.textMain,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  titleText: { fontSize: 14, fontWeight: "700", color: COLORS.textMain, textAlign: "center" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  hint: { fontSize: 11.5, fontWeight: "700", color: COLORS.textMuted, marginBottom: 8 },
  addressRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  addressText: { fontSize: 14, fontWeight: "700", color: COLORS.textMain },
  addressMuted: { fontSize: 13, color: COLORS.textMuted },
  coords: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  fieldHint: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
  preview: {
    height: 150,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  previewEmpty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  previewEmptyText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  previewAction: {
    position: "absolute",
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  previewActionText: { fontSize: 11.5, fontWeight: "700", color: COLORS.white },
});

import * as Location from "expo-location";
import {
  DEFAULT_HANOI_CENTER,
  distanceMeters,
  getCurrentCoords,
  matchDistrictName,
  resolveSearchCenter,
  reverseGeocode,
} from "../location";

jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

const mocked = Location as jest.Mocked<typeof Location>;
const DISTRICTS = ["Ba Đình", "Hoàn Kiếm", "Tây Hồ", "Đống Đa", "Hai Bà Trưng"];

describe("matchDistrictName", () => {
  it.each([
    ["Quận Ba Đình", "Ba Đình"],
    ["Ba Dinh District", "Ba Đình"],
    ["quận hoàn kiếm", "Hoàn Kiếm"],
    ["Dong Da", "Đống Đa"],
    ["Hai Bà Trưng", "Hai Bà Trưng"],
  ])("%s → %s", (raw, expected) => {
    expect(matchDistrictName(raw, DISTRICTS)).toBe(expected);
  });

  it("không khớp hoặc rỗng thì trả undefined", () => {
    expect(matchDistrictName("Quận 1", DISTRICTS)).toBeUndefined();
    expect(matchDistrictName("Quận", DISTRICTS)).toBeUndefined();
    expect(matchDistrictName(null, DISTRICTS)).toBeUndefined();
  });
});

describe("getCurrentCoords", () => {
  it("trả toạ độ khi được cấp quyền", async () => {
    mocked.requestForegroundPermissionsAsync.mockResolvedValue({ status: "granted" } as never);
    mocked.getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: 21.03, longitude: 105.85 },
    } as never);
    await expect(getCurrentCoords()).resolves.toEqual({ lat: 21.03, lng: 105.85 });
  });

  it("bị từ chối quyền hoặc GPS lỗi thì trả null, không throw", async () => {
    mocked.requestForegroundPermissionsAsync.mockResolvedValue({ status: "denied" } as never);
    await expect(getCurrentCoords()).resolves.toBeNull();

    mocked.requestForegroundPermissionsAsync.mockResolvedValue({ status: "granted" } as never);
    mocked.getCurrentPositionAsync.mockRejectedValue(new Error("GPS off"));
    await expect(getCurrentCoords()).resolves.toBeNull();
  });
});

describe("reverseGeocode", () => {
  it("ghép số nhà + tên phố, lấy quận từ district", async () => {
    mocked.reverseGeocodeAsync.mockResolvedValue([
      { streetNumber: "12", street: "Phố Huế", district: "Hai Bà Trưng" },
    ] as never);
    await expect(reverseGeocode({ lat: 21, lng: 105 })).resolves.toEqual({
      addressLine: "12 Phố Huế",
      districtRaw: "Hai Bà Trưng",
    });
  });

  it("không có tên phố thì dùng name, không có district thì dùng subregion", async () => {
    mocked.reverseGeocodeAsync.mockResolvedValue([
      { name: "Hồ Gươm", subregion: "Hoàn Kiếm" },
    ] as never);
    await expect(reverseGeocode({ lat: 21, lng: 105 })).resolves.toEqual({
      addressLine: "Hồ Gươm",
      districtRaw: "Hoàn Kiếm",
    });
  });

  it("lỗi hoặc không có kết quả thì trả {}", async () => {
    mocked.reverseGeocodeAsync.mockResolvedValue([] as never);
    await expect(reverseGeocode({ lat: 0, lng: 0 })).resolves.toEqual({});
    mocked.reverseGeocodeAsync.mockRejectedValue(new Error("offline"));
    await expect(reverseGeocode({ lat: 0, lng: 0 })).resolves.toEqual({});
  });
});

describe("distanceMeters", () => {
  it("Hồ Gươm → Hồ Tây khoảng 4.5 km; cùng điểm là 0", () => {
    const westLake = { lat: 21.0583, lng: 105.8189 };
    expect(distanceMeters(DEFAULT_HANOI_CENTER, westLake)).toBeGreaterThan(4_400);
    expect(distanceMeters(DEFAULT_HANOI_CENTER, westLake)).toBeLessThan(5_000);
    expect(distanceMeters(westLake, westLake)).toBe(0);
  });
});

describe("resolveSearchCenter", () => {
  it("vị trí trong Hà Nội: dùng vị trí thật, làm tròn ~110 m", () => {
    expect(resolveSearchCenter({ lat: 21.04567, lng: 105.83421 })).toEqual({
      lat: 21.046,
      lng: 105.834,
      isDeviceLocation: true,
    });
  });

  it("chưa có GPS hoặc ở xa Hà Nội (Simulator ở California) thì dùng Hồ Hoàn Kiếm", () => {
    const fallback = { ...DEFAULT_HANOI_CENTER, isDeviceLocation: false };
    expect(resolveSearchCenter(null)).toEqual(fallback);
    expect(resolveSearchCenter({ lat: 37.3349, lng: -122.009 })).toEqual(fallback);
    expect(resolveSearchCenter({ lat: 10.7769, lng: 106.7009 })).toEqual(fallback); // TP.HCM
  });
});

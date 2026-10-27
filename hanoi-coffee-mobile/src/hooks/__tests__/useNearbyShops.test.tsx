import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";
import { shopsApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { useCurrentLocation } from "../useCurrentLocation";
import { useNearbyShops } from "../useNearbyShops";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../useCurrentLocation", () => ({ useCurrentLocation: jest.fn() }));
jest.mock("../../api/endpoints", () => ({ shopsApi: { getNearby: jest.fn() } }));

const getNearby = shopsApi.getNearby as jest.Mock;
const location = (coords: { lat: number; lng: number } | null) =>
  (useCurrentLocation as jest.Mock).mockReturnValue({
    coords: coords ?? { lat: 21.0285, lng: 105.8542 },
    hasDeviceLocation: Boolean(coords),
    locate: jest.fn(),
  });

const renderFeed = async (role: string) => {
  (useAuth as jest.Mock).mockReturnValue({ user: { id: "u1", role } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const hook = await renderHook(() => useNearbyShops(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(getNearby).toHaveBeenCalled());
  return hook.result;
};

beforeEach(() => {
  getNearby.mockReset().mockResolvedValue({ items: [], personalized: true });
});

describe("useNearbyShops", () => {
  it("có GPS trong Hà Nội: tìm quanh vị trí thật", async () => {
    location({ lat: 21.06, lng: 105.82 });
    const feed = await renderFeed("USER");

    expect(getNearby.mock.calls[0][0]).toMatchObject({ lat: 21.06, lng: 105.82, radiusMeters: 12000 });
    expect(feed.current.nearDevice).toBe(true);
  });

  it("chưa có GPS: tìm quanh Hồ Hoàn Kiếm và báo cho màn hình", async () => {
    location(null);
    const feed = await renderFeed("USER");

    expect(getNearby.mock.calls[0][0]).toMatchObject({ lat: 21.0285, lng: 105.8542 });
    expect(feed.current.nearDevice).toBe(false);
  });

  it("chỉ khách hàng (USER) mới xin xếp hạng theo Gu; banner theo cờ backend trả về", async () => {
    location(null);
    const user = await renderFeed("USER");
    expect(getNearby.mock.calls[0][0].personalized).toBe(true);
    await waitFor(() => expect(user.current.personalized).toBe(true));

    getNearby.mockClear().mockResolvedValue({ items: [], personalized: false });
    const fresh = await renderFeed("USER");
    await waitFor(() => expect(fresh.current.loading).toBe(false));
    expect(fresh.current.personalized).toBe(false);

    getNearby.mockClear();
    await renderFeed("SHOP_OWNER");
    expect(getNearby.mock.calls[0][0].personalized).toBeUndefined();
  });
});

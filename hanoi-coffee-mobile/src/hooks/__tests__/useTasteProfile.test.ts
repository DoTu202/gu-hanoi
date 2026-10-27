import { act, renderHook } from "@testing-library/react-native";
import { useAuth } from "../../context/AuthContext";
import { toMaxPricePreset, useTasteProfile } from "../useTasteProfile";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));

const updateTasteProfile = jest.fn().mockResolvedValue(undefined);
const withProfile = (tasteProfile: object | null) =>
  (useAuth as jest.Mock).mockReturnValue({ user: { id: "u1", tasteProfile }, updateTasteProfile });

const setup = async () => (await renderHook(() => useTasteProfile())).result;

beforeEach(() => updateTasteProfile.mockClear());

describe("toMaxPricePreset", () => {
  it.each([
    [undefined, "500000"],
    [30000, "35000"],
    [50000, "50000"],
    [60000, "70000"],
    [100000, "500000"],
  ])("%s → %s", (value, expected) => {
    expect(toMaxPricePreset(value as number | undefined)).toBe(expected);
  });
});

describe("useTasteProfile", () => {
  it("chưa lưu Gu: điền gợi ý, chưa có món, giá không quan trọng", async () => {
    withProfile(null);
    const taste = await setup();
    expect(taste.current).toMatchObject({
      hasSavedProfile: false,
      favoriteDrinks: [],
      maxPrice: "500000",
    });
    expect(taste.current.districts.length).toBeGreaterThan(0);
  });

  it("khôi phục Gu đã lưu, kể cả món và mức giá", async () => {
    withProfile({
      preferredDistricts: ["Tây Hồ"],
      preferredStyles: ["MATCHA_TEA"],
      favoriteDrinks: ["Matcha"],
      maxPricePreference: 50000,
      needsCarParking: true,
      needsWorkTable: false,
      needsPetFriendly: false,
    });
    const taste = await setup();
    expect(taste.current).toMatchObject({
      hasSavedProfile: true,
      districts: ["Tây Hồ"],
      favoriteDrinks: ["Matcha"],
      maxPrice: "50000",
      needsCarParking: true,
    });
  });

  it("thêm món: cắt khoảng trắng, bỏ trùng không phân biệt hoa thường, giới hạn 10 món", async () => {
    withProfile(null);
    const taste = await setup();

    let result = "";
    await act(async () => {
      result = taste.current.addDrink("  Cà   phê muối ");
    });
    expect(result).toBe("added");
    expect(taste.current.favoriteDrinks).toEqual(["Cà phê muối"]);

    await act(async () => {
      result = taste.current.addDrink("cà phê MUỐI");
    });
    expect(result).toBe("duplicate");
    await act(async () => {
      result = taste.current.addDrink("   ");
    });
    expect(result).toBe("empty");

    for (let i = 0; i < 9; i += 1) {
      await act(async () => {
        taste.current.addDrink(`Món ${i}`);
      });
    }
    expect(taste.current.favoriteDrinks).toHaveLength(10);
    await act(async () => {
      result = taste.current.addDrink("Món thứ 11");
    });
    expect(result).toBe("full");

    // Đã đủ 10 thì chọn thêm gợi ý không có tác dụng, nhưng vẫn bỏ chọn được.
    await act(async () => taste.current.toggleDrink("Latte"));
    expect(taste.current.favoriteDrinks).not.toContain("Latte");
    await act(async () => taste.current.toggleDrink("Món 0"));
    expect(taste.current.favoriteDrinks).toHaveLength(9);
  });

  it("lưu gửi đủ trường kể cả món yêu thích và mức giá dạng số", async () => {
    withProfile(null);
    const taste = await setup();
    await act(async () => {
      taste.current.toggleDrink("Cold Brew");
      taste.current.setMaxPrice("70000");
    });

    await act(() => taste.current.save());

    expect(updateTasteProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        favoriteDrinks: ["Cold Brew"],
        maxPricePreference: 70000,
        preferredDistricts: expect.any(Array),
        preferredStyles: expect.any(Array),
        needsWorkTable: true,
      })
    );
    expect(taste.current.saving).toBe(false);
  });
});

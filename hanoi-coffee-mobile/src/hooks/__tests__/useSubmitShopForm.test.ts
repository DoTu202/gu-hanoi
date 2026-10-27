import { act, renderHook } from "@testing-library/react-native";
import { useSubmitShopForm } from "../useSubmitShopForm";

const setup = async () => (await renderHook(() => useSubmitShopForm())).result;

describe("useSubmitShopForm", () => {
  it("thiếu tên hoặc địa chỉ thì chưa tạo payload", async () => {
    const form = await setup();
    expect(form.current.buildPayload()).toBeNull();

    await act(async () => form.current.setName("Nomi"));
    expect(form.current.buildPayload()).toBeNull();

    await act(async () => form.current.setAddressLine("   "));
    expect(form.current.buildPayload()).toBeNull();
  });

  it("payload đủ trường, đã cắt khoảng trắng và ép kiểu số", async () => {
    const form = await setup();
    await act(async () => {
      form.current.setName("  Nomi Coffee ");
      form.current.setAddressLine(" 12 Phố Huế ");
      form.current.setPriceMin("30000");
      form.current.setPriceMax("abc");
      form.current.setWifiPassword("  ");
      form.current.setDrink2Name(" ");
    });

    const payload = form.current.buildPayload();
    expect(payload).toMatchObject({
      name: "Nomi Coffee",
      addressLine: "12 Phố Huế",
      district: "Ba Đình",
      priceMin: 30000,
      priceMax: 75000,
      wifiPassword: undefined,
      signatureDrinks: ["Cold Brew Kem Muối"],
      tagCodes: ["SPECIALTY", "WORK_STUDY"],
      coverImageUrl: undefined,
    });
    expect(payload?.slug).toMatch(/^nomi-coffee-ba-dinh-\d{4}$/);
    expect(typeof payload?.lat).toBe("number");
  });

  it("toggleTag bật/tắt phong cách", async () => {
    const form = await setup();
    await act(async () => form.current.toggleTag("WORK_STUDY"));
    expect(form.current.selectedTags).toEqual(["SPECIALTY"]);
    await act(async () => form.current.toggleTag("MATCHA_TEA"));
    expect(form.current.selectedTags).toEqual(["SPECIALTY", "MATCHA_TEA"]);
  });

  it("vị trí chọn trên bản đồ điền quận, chỉ điền địa chỉ khi ô còn trống", async () => {
    const form = await setup();
    await act(async () =>
      form.current.applyPickedLocation({
        lat: 21.0123456,
        lng: 105.8456789,
        district: "Hoàn Kiếm",
        addressLine: "1 Tràng Tiền",
      })
    );
    expect(form.current).toMatchObject({
      lat: "21.012346",
      lng: "105.845679",
      district: "Hoàn Kiếm",
      addressLine: "1 Tràng Tiền",
    });

    await act(async () =>
      form.current.applyPickedLocation({ lat: 21, lng: 105, addressLine: "Địa chỉ khác" })
    );
    expect(form.current.addressLine).toBe("1 Tràng Tiền");
    expect(form.current.district).toBe("Hoàn Kiếm");
  });

  it("chọn quận đặt toạ độ lệch nhẹ quanh tâm quận (≤ ~220m)", async () => {
    const form = await setup();
    await act(async () =>
      form.current.selectDistrictPreset({ district: "Tây Hồ", lat: 21.07, lng: 105.82 } as never)
    );
    expect(form.current.district).toBe("Tây Hồ");
    expect(Math.abs(Number(form.current.lat) - 21.07)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(Number(form.current.lng) - 105.82)).toBeLessThanOrEqual(0.002);
  });

  it("resetIdentity xoá tên, địa chỉ, ảnh nhưng giữ cấu hình vận hành", async () => {
    const form = await setup();
    await act(async () => {
      form.current.setName("Nomi");
      form.current.setAddressLine("1 Hàng Bài");
      form.current.setCoverImageUrl("https://res.cloudinary.com/x/image/upload/a.jpg");
      form.current.applyHoursPreset("06:00", "23:00");
    });
    await act(async () => form.current.resetIdentity());

    expect(form.current).toMatchObject({
      name: "",
      addressLine: "",
      coverImageUrl: "",
      openTime: "06:00",
      closeTime: "23:00",
    });
  });
});

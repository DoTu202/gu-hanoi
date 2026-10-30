import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { MultiChipSelector } from "../ui/MultiChipSelector";
import { ShopAmenities, ShopCoffeeProfile, ShopStrengths } from "../shop/ShopInfoSections";
import { ShopProfileProgressCard } from "../owner/ShopProfileProgressCard";
import { profileFormFromShop, profilePayload } from "../owner/EditShopProfileModal";
import { OwnedShopItem } from "../../types/api.types";

jest.mock("../../hooks/useImageUpload", () => ({
  useImageUpload: () => ({ pickAndUpload: jest.fn(), uploading: false }),
}));

const shop = {
  id: "shop-1",
  name: "Nomi",
  tags: [
    { isPrimaryStyle: false, tag: { id: 4, code: "WORK_STUDY", nameVi: "Work" } },
    { isPrimaryStyle: true, tag: { id: 1, code: "SPECIALTY", nameVi: "Specialty" } },
  ],
  noiseLevel: "MODERATE",
  hasAc: true,
  brewMethods: ["ESPRESSO", "PHIN"],
  strengths: ["FAST_WIFI"],
  beanOriginNote: "Cầu Đất",
  galleryImages: ["https://res.cloudinary.com/x/image/upload/a.jpg"],
} as unknown as OwnedShopItem;

describe("profilePayload", () => {
  it("không đổi gì thì không gửi gì; phong cách chính đứng đầu", () => {
    const initial = profileFormFromShop(shop);
    expect(initial.tagCodes).toEqual(["SPECIALTY", "WORK_STUDY"]);
    expect(profilePayload(initial, { ...initial })).toEqual({});
  });

  it("chỉ gửi trường đã đổi; đổi thứ tự cách pha không tính là đổi, đổi thứ tự phong cách thì có", () => {
    const initial = profileFormFromShop(shop);
    const payload = profilePayload(initial, {
      ...initial,
      noiseLevel: "QUIET",
      brewMethods: ["PHIN", "ESPRESSO"],
      tagCodes: ["WORK_STUDY", "SPECIALTY"],
      roastsInHouse: true,
    });
    expect(payload).toEqual({
      noiseLevel: "QUIET",
      tagCodes: ["WORK_STUDY", "SPECIALTY"],
      roastsInHouse: true,
    });
  });

  it("xoá trắng nguồn hạt gửi null, xoá ảnh gửi danh sách mới", () => {
    const initial = profileFormFromShop(shop);
    expect(
      profilePayload(initial, { ...initial, beanOriginNote: "  ", galleryImages: [] })
    ).toEqual({ beanOriginNote: null, galleryImages: [] });
  });
});

describe("MultiChipSelector", () => {
  const options = ["A", "B", "C", "D"].map((v) => ({ value: v, label: `Chip ${v}` }));

  it("giữ thứ tự chọn và chặn khi đã đủ số lượng", async () => {
    const onChange = jest.fn();
    const onLimit = jest.fn();
    await render(
      <MultiChipSelector
        options={options}
        values={["C", "A", "B"]}
        onChange={onChange}
        max={3}
        onLimit={onLimit}
        ordered
      />
    );

    await fireEvent.press(screen.getByLabelText("Chip D"));
    expect(onLimit).toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText("Chip A"));
    expect(onChange).toHaveBeenCalledWith(["C", "B"]);
    // Order badges: C is first.
    expect(screen.getByText("1")).toBeOnTheScreen();
  });
});

describe("Trang quán: các section hồ sơ", () => {
  it("ẩn điểm mạnh và cà phê khi chủ quán chưa điền", async () => {
    await render(
      <>
        <ShopStrengths codes={[]} />
        <ShopCoffeeProfile brewMethods={[]} roastsInHouse={false} beanOriginNote={null} />
      </>
    );
    expect(screen.queryByText("Điểm mạnh của quán")).toBeNull();
    expect(screen.queryByText("Cà phê")).toBeNull();
  });

  it("hiện điểm mạnh theo thứ tự, bỏ qua mã lạ", async () => {
    await render(<ShopStrengths codes={["QUIET_SPACE", "MA_MOI", "FAST_WIFI"]} />);
    expect(screen.getByText("Không gian yên tĩnh")).toBeOnTheScreen();
    expect(screen.getByText("Wi-Fi mạnh")).toBeOnTheScreen();
    expect(screen.queryByText("MA_MOI")).toBeNull();
  });

  it("cà phê và tiện nghi hiện đúng nhãn tiếng Việt", async () => {
    await render(
      <>
        <ShopCoffeeProfile brewMethods={["POUR_OVER"]} roastsInHouse beanOriginNote="Cầu Đất" />
        <ShopAmenities
          shop={{
            noiseLevel: "QUIET",
            wifiQuality: "GOOD",
            hasAc: true,
            hasCarParking: false,
            isPetFriendly: true,
            parkingInfo: "Đầu ngõ",
          }}
        />
      </>
    );
    expect(screen.getByText("Pour over")).toBeOnTheScreen();
    expect(screen.getByText("Quán tự rang hạt")).toBeOnTheScreen();
    expect(screen.getByText("Nguồn hạt: Cầu Đất")).toBeOnTheScreen();
    expect(screen.getByText("Độ ồn: Yên tĩnh")).toBeOnTheScreen();
    expect(screen.getByText("Chỉ gửi xe máy")).toBeOnTheScreen();
    expect(screen.getByText("Đón thú cưng")).toBeOnTheScreen();
    expect(screen.getByText("Gửi xe: Đầu ngõ")).toBeOnTheScreen();
  });
});

describe("ShopProfileProgressCard", () => {
  it("hiện % và các mục còn thiếu", async () => {
    const onEdit = jest.fn();
    await render(
      <ShopProfileProgressCard
        completeness={{ percent: 71, missing: ["COVER_IMAGE", "BEAN_ORIGIN"] }}
        onEdit={onEdit}
      />
    );
    expect(screen.getByText("71%")).toBeOnTheScreen();
    expect(screen.getByText("Còn thiếu: Ảnh bìa, Nguồn hạt.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button"));
    expect(onEdit).toHaveBeenCalled();
  });
});

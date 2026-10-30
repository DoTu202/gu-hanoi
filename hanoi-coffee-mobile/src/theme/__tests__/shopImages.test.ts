import { getShopGalleryImages, usableShopImage } from "../shopImages";

const CLOUDINARY = "https://res.cloudinary.com/gu-hanoi/image/upload/v1/hanoi-coffee/a.jpg";
const INSTAGRAM = "https://instagram.fhan14-2.fna.fbcdn.net/v/t51/a.jpg?oe=6AE20000";

describe("usableShopImage", () => {
  it("giữ link ảnh http(s) bình thường", () => {
    expect(usableShopImage(CLOUDINARY)).toBe(CLOUDINARY);
  });

  it.each([
    ["rỗng", undefined],
    ["null", null],
    ["không phải URL", "anh-quan.jpg"],
    ["Instagram CDN", INSTAGRAM],
    ["cdninstagram", "https://scontent.cdninstagram.com/a.jpg"],
  ])("trả null khi %s", (_label, url) => {
    expect(usableShopImage(url)).toBeNull();
  });

  it("không nhầm host chỉ chứa chữ fbcdn", () => {
    const url = "https://fbcdn.net.example.com/a.jpg";
    expect(usableShopImage(url)).toBe(url);
  });
});

describe("getShopGalleryImages", () => {
  it("bỏ link hỏng, thêm ảnh bìa, không trùng", () => {
    expect(getShopGalleryImages([CLOUDINARY, INSTAGRAM], CLOUDINARY)).toEqual([CLOUDINARY]);
  });

  it("rỗng khi không có ảnh dùng được", () => {
    expect(getShopGalleryImages([INSTAGRAM], null)).toEqual([]);
  });
});

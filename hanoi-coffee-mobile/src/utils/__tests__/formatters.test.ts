import {
  buildUniqueShopSlug,
  computeWeightedEditorialScore,
  extractInitials,
  formatCurrencyVnd,
  formatHourAndDay,
  formatMessageTime,
  formatShortDate,
  formatShortPriceRange,
  isTemporarilyClosed,
  slugifyVietnamese,
} from "../formatters";

describe("slugifyVietnamese", () => {
  it.each([
    ["Cà Phê Đường Tàu", "ca-phe-duong-tau"],
    ["  Nomi   Specialty!! Coffee ", "nomi-specialty-coffee"],
    ["Hoàn Kiếm", "hoan-kiem"],
    ["Ổ Cắm & Wi-Fi", "o-cam-wi-fi"],
    ["---", ""],
  ])("%s → %s", (input, expected) => {
    expect(slugifyVietnamese(input)).toBe(expected);
  });
});

describe("buildUniqueShopSlug", () => {
  it("ghép tên + quận + 4 số cuối của thời gian, chỉ có ký tự hợp lệ cho backend", () => {
    jest.spyOn(Date, "now").mockReturnValue(1761234567890);
    expect(buildUniqueShopSlug("Gu Cà Phê", "Ba Đình")).toBe("gu-ca-phe-ba-dinh-7890");
    jest.restoreAllMocks();
  });
});

describe("computeWeightedEditorialScore", () => {
  it("45% đồ uống, 35% phục vụ, 20% không gian", () => {
    expect(computeWeightedEditorialScore(8, 6, 10)).toBe("7.7");
    expect(computeWeightedEditorialScore("10", "10", "10")).toBe("10.0");
  });

  it("giá trị không phải số được coi là 0", () => {
    expect(computeWeightedEditorialScore("abc", "", 10)).toBe("2.0");
  });
});

describe("formatShortPriceRange", () => {
  it("đổi sang nghìn đồng, làm tròn", () => {
    expect(formatShortPriceRange(35000, 64500)).toBe("35k – 65k");
  });

  it("thiếu giá thì dùng khoảng mặc định 40k – 75k", () => {
    expect(formatShortPriceRange(null, undefined)).toBe("40k – 75k");
  });
});

describe("formatCurrencyVnd", () => {
  it("định dạng theo vi-VN", () => {
    expect(formatCurrencyVnd(45000)).toMatch(/^45[.,\s]000đ$/);
  });

  it("không có giá thì hiện Best-seller", () => {
    expect(formatCurrencyVnd(null)).toBe("Best-seller");
  });
});

describe("extractInitials", () => {
  it.each([
    ["Nguyễn Minh Hoàng", "NM"],
    ["  an  ", "A"],
    ["", "GH"],
    [null, "GH"],
  ])("%s → %s", (name, expected) => {
    expect(extractInitials(name)).toBe(expected);
  });

  it("dùng fallback tuỳ chỉnh", () => {
    expect(extractInitials("   ", "??")).toBe("??");
  });
});

describe("định dạng thời gian", () => {
  // Giờ máy: dựng mốc từ các thành phần local để test không phụ thuộc múi giờ.
  const local = new Date(2026, 9, 28, 9, 5).toISOString();

  it("formatMessageTime: HH:mm, chuỗi lạ giữ nguyên, rỗng là Vừa xong", () => {
    expect(formatMessageTime(local)).toBe("09:05");
    expect(formatMessageTime("hôm qua")).toBe("hôm qua");
    expect(formatMessageTime(undefined)).toBe("Vừa xong");
  });

  it("formatShortDate: dd/MM/yyyy", () => {
    expect(formatShortDate(local)).toBe("28/10/2026");
    expect(formatShortDate(null)).toBe("");
    expect(formatShortDate("x")).toBe("x");
  });

  it("formatHourAndDay: HH:mm dd/MM", () => {
    expect(formatHourAndDay(local)).toBe("09:05 28/10");
    expect(formatHourAndDay(undefined)).toBe("");
  });
});

describe("isTemporarilyClosed", () => {
  const now = Date.parse("2026-10-28T00:00:00Z");

  it("chỉ đúng khi mốc mở lại ở tương lai", () => {
    expect(isTemporarilyClosed("2026-10-28T02:00:00Z", now)).toBe(true);
    expect(isTemporarilyClosed("2026-10-27T23:00:00Z", now)).toBe(false);
    expect(isTemporarilyClosed(null, now)).toBe(false);
    expect(isTemporarilyClosed("không phải ngày", now)).toBe(false);
  });
});

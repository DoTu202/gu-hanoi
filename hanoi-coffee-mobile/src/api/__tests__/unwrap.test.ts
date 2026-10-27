import { onSessionExpired, emitSessionExpired } from "../sessionEvents";
import { getApiErrorMessage, getApiMessage, unwrapList } from "../unwrap";

describe("unwrapList", () => {
  it("nhận cả { data: [] } lẫn mảng trực tiếp", () => {
    expect(unwrapList([1, 2])).toEqual([1, 2]);
    expect(unwrapList({ data: [3] })).toEqual([3]);
  });

  it("body không phải danh sách thì trả mảng rỗng", () => {
    expect(unwrapList(null)).toEqual([]);
    expect(unwrapList({ data: { items: [] } })).toEqual([]);
    expect(unwrapList("lỗi")).toEqual([]);
  });
});

describe("getApiMessage", () => {
  it("lấy message hoặc dùng fallback", () => {
    expect(getApiMessage({ message: "Đã lưu" }, "x")).toBe("Đã lưu");
    expect(getApiMessage({ message: "" }, "Mặc định")).toBe("Mặc định");
    expect(getApiMessage(undefined, "Mặc định")).toBe("Mặc định");
  });
});

describe("getApiErrorMessage", () => {
  const axiosError = (message: unknown) => ({ response: { data: { message } } });

  it("lỗi validation dạng mảng được nối bằng xuống dòng", () => {
    expect(getApiErrorMessage(axiosError(["Email sai", "Mật khẩu ngắn"]), "x")).toBe(
      "Email sai\nMật khẩu ngắn"
    );
  });

  it("lỗi chuỗi giữ nguyên; lỗi mạng (không có response) dùng fallback", () => {
    expect(getApiErrorMessage(axiosError("Không tìm thấy"), "x")).toBe("Không tìm thấy");
    expect(getApiErrorMessage(new Error("Network Error"), "Mất kết nối")).toBe("Mất kết nối");
  });
});

describe("sessionEvents", () => {
  it("gọi mọi listener và huỷ đăng ký được", () => {
    const a = jest.fn();
    const b = jest.fn();
    const offA = onSessionExpired(a);
    const offB = onSessionExpired(b);

    emitSessionExpired();
    offA();
    emitSessionExpired();

    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(2);
    offB();
  });
});

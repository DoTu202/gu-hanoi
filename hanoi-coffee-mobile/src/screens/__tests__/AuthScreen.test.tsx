import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useAuth } from "../../context/AuthContext";
import { AuthScreen } from "../auth/AuthScreen";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));

const login = jest.fn();
const register = jest.fn();
(useAuth as jest.Mock).mockReturnValue({ login, register });
const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});

beforeEach(() => {
  login.mockReset().mockResolvedValue(undefined);
  register.mockReset().mockResolvedValue(undefined);
  alertSpy.mockClear();
});

const openForm = async (entry: "Đăng nhập" | "Tạo tài khoản mới") => {
  await render(<AuthScreen />);
  await fireEvent.press(screen.getByText(entry));
};
const type = async (placeholder: string, text: string) =>
  fireEvent.changeText(screen.getByPlaceholderText(placeholder), text);
const submit = async (label: string) =>
  fireEvent.press(screen.getByRole("button", { name: label }));

describe("AuthScreen", () => {
  it("màn chào mở được cả form đăng nhập và đăng ký", async () => {
    await openForm("Đăng nhập");
    expect(screen.getByText("Chào mừng trở lại")).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText("Quay lại màn chào"));
    await fireEvent.press(screen.getByText("Tạo tài khoản mới"));
    expect(screen.getByText("Hoàn tất đăng ký")).toBeOnTheScreen();
  });

  it("đăng nhập: thiếu email/mật khẩu thì báo lỗi, không gọi API", async () => {
    await openForm("Đăng nhập");
    await type("ban@email.com", "   ");
    await submit("Đăng nhập");

    expect(alertSpy).toHaveBeenCalledWith("Thiếu thông tin", expect.stringContaining("Email"));
    expect(login).not.toHaveBeenCalled();
  });

  it("đăng nhập: gửi email đã cắt khoảng trắng", async () => {
    await openForm("Đăng nhập");
    await type("ban@email.com", "  user@hanoicoffee.vn ");
    await type("••••••••", "Password@123");
    await submit("Đăng nhập");

    expect(login).toHaveBeenCalledWith("user@hanoicoffee.vn", "Password@123");
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it("đăng nhập lỗi: hiện thông báo validation dạng mảng của backend", async () => {
    login.mockRejectedValue({ response: { data: { message: ["Email sai", "Thiếu mật khẩu"] } } });
    await openForm("Đăng nhập");
    await type("ban@email.com", "x@y.vn");
    await type("••••••••", "123456");
    await submit("Đăng nhập");

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith("Đăng nhập chưa thành công", "Email sai\nThiếu mật khẩu")
    );
  });

  it("đăng nhập lỗi mạng: nhắc kiểm tra backend", async () => {
    login.mockRejectedValue(new Error("Network Error"));
    await openForm("Đăng nhập");
    await type("ban@email.com", "x@y.vn");
    await type("••••••••", "123456");
    await submit("Đăng nhập");

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        "Đăng nhập chưa thành công",
        expect.stringContaining("Không thể kết nối tới Backend")
      )
    );
  });

  it("đăng ký: kiểm tra họ tên, tên quán (chủ quán) và độ dài mật khẩu", async () => {
    await openForm("Tạo tài khoản mới");
    await type("ban@email.com", "new@gu.vn");
    await type("••••••••", "123");

    await submit("Hoàn tất đăng ký");
    expect(alertSpy).toHaveBeenLastCalledWith("Thiếu thông tin", expect.stringContaining("Họ và tên"));

    await type("Nguyễn Minh Hoàng", "Gu Owner");
    await fireEvent.press(screen.getByText("Chủ quán"));
    await submit("Hoàn tất đăng ký");
    expect(alertSpy).toHaveBeenLastCalledWith("Thiếu thông tin", expect.stringContaining("Tên quán"));

    await type("VD: Nomi Specialty Coffee", "Nomi");
    await submit("Hoàn tất đăng ký");
    expect(alertSpy).toHaveBeenLastCalledWith("Mật khẩu chưa hợp lệ", expect.any(String));
    expect(register).not.toHaveBeenCalled();
  });

  it("đăng ký chủ quán gửi đủ vai trò và tên quán", async () => {
    await openForm("Tạo tài khoản mới");
    await type("Nguyễn Minh Hoàng", " Gu Owner ");
    await fireEvent.press(screen.getByText("Chủ quán"));
    await type("VD: Nomi Specialty Coffee", " Nomi ");
    await type("ban@email.com", "owner@gu.vn");
    await type("••••••••", "Test1234!");
    await submit("Hoàn tất đăng ký");

    expect(register).toHaveBeenCalledWith({
      email: "owner@gu.vn",
      password: "Test1234!",
      fullName: "Gu Owner",
      role: "SHOP_OWNER",
      businessName: "Nomi",
    });
  });

  it("người dùng thường không gửi businessName", async () => {
    await openForm("Tạo tài khoản mới");
    await type("Nguyễn Minh Hoàng", "Gu User");
    await type("ban@email.com", "u@gu.vn");
    await type("••••••••", "Test1234!");
    await submit("Hoàn tất đăng ký");

    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({ role: "USER", businessName: undefined })
    );
  });

  describe("bản phát hành", () => {
    const globalWithDev = globalThis as unknown as { __DEV__: boolean };
    beforeEach(() => {
      globalWithDev.__DEV__ = false;
    });
    afterEach(() => {
      globalWithDev.__DEV__ = true;
    });

    it("không hiện tài khoản demo", async () => {
      await openForm("Đăng nhập");
      expect(screen.queryByText("Dùng thử bằng tài khoản demo")).toBeNull();
    });

    it("lỗi mạng không lộ URL hay tên server", async () => {
      login.mockRejectedValue(new Error("Network Error"));
      await openForm("Đăng nhập");
      await type("ban@email.com", "x@y.vn");
      await type("••••••••", "123456");
      await submit("Đăng nhập");

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          "Đăng nhập chưa thành công",
          "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại."
        )
      );
    });
  });

  it("đăng nhập nhanh bằng tài khoản demo", async () => {
    await openForm("Đăng nhập");
    await fireEvent.press(screen.getByText("Dùng thử bằng tài khoản demo"));
    await fireEvent.press(screen.getByText("Khách hàng"));

    expect(login).toHaveBeenCalledWith("user@hanoicoffee.vn", "Password@123");
  });
});

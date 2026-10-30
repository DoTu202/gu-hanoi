import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useAuth } from "../../context/AuthContext";
import { AuthScreen } from "../auth/AuthScreen";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
const mockNavigate = jest.fn();
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const EMAIL = "tudm202@email.com";
const PASSWORD = "••••••••••••••";
const FULL_NAME = "Tú Đỗ Minh";
const SHOP_NAME = "VD: Specialty Coffee";

jest.mock("../../auth/googleSignIn", () => ({
  isGoogleSignInAvailable: jest.fn(() => false),
  signInWithGoogle: jest.fn(),
}));
const google = jest.requireMock("../../auth/googleSignIn") as {
  isGoogleSignInAvailable: jest.Mock;
  signInWithGoogle: jest.Mock;
};

const login = jest.fn();
const register = jest.fn();
const loginWithGoogle = jest.fn();
(useAuth as jest.Mock).mockReturnValue({ login, register, loginWithGoogle });
const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});

beforeEach(() => {
  google.isGoogleSignInAvailable.mockReturnValue(false);
  google.signInWithGoogle.mockReset().mockResolvedValue("google-id-token");
  loginWithGoogle.mockReset().mockResolvedValue(undefined);
  login.mockReset().mockResolvedValue(undefined);
  register.mockReset().mockImplementation(async (p: { email: string }) => ({ email: p.email }));
  mockNavigate.mockReset();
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
    await type(EMAIL, "   ");
    await submit("Đăng nhập");

    expect(alertSpy).toHaveBeenCalledWith("Thiếu thông tin", expect.stringContaining("Email"));
    expect(login).not.toHaveBeenCalled();
  });

  it("đăng nhập: gửi email đã cắt khoảng trắng", async () => {
    await openForm("Đăng nhập");
    await type(EMAIL, "  user@hanoicoffee.vn ");
    await type(PASSWORD, "Password@123");
    await submit("Đăng nhập");

    expect(login).toHaveBeenCalledWith("user@hanoicoffee.vn", "Password@123");
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it("đăng nhập lỗi: hiện thông báo validation dạng mảng của backend", async () => {
    login.mockRejectedValue({ response: { data: { message: ["Email sai", "Thiếu mật khẩu"] } } });
    await openForm("Đăng nhập");
    await type(EMAIL, "x@y.vn");
    await type(PASSWORD, "123456");
    await submit("Đăng nhập");

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith("Đăng nhập chưa thành công", "Email sai\nThiếu mật khẩu")
    );
  });

  it("đăng nhập lỗi mạng: nhắc kiểm tra backend", async () => {
    login.mockRejectedValue(new Error("Network Error"));
    await openForm("Đăng nhập");
    await type(EMAIL, "x@y.vn");
    await type(PASSWORD, "123456");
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
    await type(EMAIL, "new@gu.vn");
    await type(PASSWORD, "123");

    await submit("Hoàn tất đăng ký");
    expect(alertSpy).toHaveBeenLastCalledWith("Thiếu thông tin", expect.stringContaining("Họ và tên"));

    await type(FULL_NAME, "Gu Owner");
    await fireEvent.press(screen.getByText("Chủ quán"));
    await submit("Hoàn tất đăng ký");
    expect(alertSpy).toHaveBeenLastCalledWith("Thiếu thông tin", expect.stringContaining("Tên quán"));

    await type(SHOP_NAME, "Nomi");
    await submit("Hoàn tất đăng ký");
    expect(alertSpy).toHaveBeenLastCalledWith("Mật khẩu chưa hợp lệ", expect.any(String));
    expect(register).not.toHaveBeenCalled();
  });

  it("đăng ký chủ quán gửi đủ vai trò và tên quán", async () => {
    await openForm("Tạo tài khoản mới");
    await type(FULL_NAME, " Gu Owner ");
    await fireEvent.press(screen.getByText("Chủ quán"));
    await type(SHOP_NAME, " Nomi ");
    await type(EMAIL, "owner@gu.vn");
    await type(PASSWORD, "Test1234!");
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
    await type(FULL_NAME, "Gu User");
    await type(EMAIL, "u@gu.vn");
    await type(PASSWORD, "Test1234!");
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
      await type(EMAIL, "x@y.vn");
      await type(PASSWORD, "123456");
      await submit("Đăng nhập");

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          "Đăng nhập chưa thành công",
          "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại."
        )
      );
    });
  });

  it("đăng nhập nhanh bằng tài khoản demo (chỉ bản dev)", async () => {
    await openForm("Đăng nhập");
    await fireEvent.press(screen.getByText("Dùng thử bằng tài khoản demo"));
    await fireEvent.press(screen.getByText("Khách hàng"));

    expect(login).toHaveBeenCalledWith("user@hanoicoffee.vn", "Password@123");
  });

  it("Quên mật khẩu: chỉ có ở form đăng nhập và mang theo email đã nhập", async () => {
    await openForm("Đăng nhập");
    await type(EMAIL, " me@gu.vn ");
    await fireEvent.press(screen.getByText("Quên mật khẩu?"));
    expect(mockNavigate).toHaveBeenCalledWith("ForgotPassword", { email: "me@gu.vn" });

    await fireEvent.press(screen.getByText("Đăng ký ngay"));
    expect(screen.queryByText("Quên mật khẩu?")).toBeNull();
  });

  describe("đăng nhập Google", () => {
    beforeEach(() => google.isGoogleSignInAvailable.mockReturnValue(true));

    it("không hiện nút khi không dùng được (Expo Go, iOS, thiếu client ID)", async () => {
      google.isGoogleSignInAvailable.mockReturnValue(false);
      await openForm("Đăng nhập");
      expect(screen.queryByText("Tiếp tục với Google")).toBeNull();
    });

    it("đăng nhập: gửi ID token, không kèm vai trò", async () => {
      await openForm("Đăng nhập");
      await submit("Tiếp tục với Google");
      await waitFor(() => expect(loginWithGoogle).toHaveBeenCalledWith("google-id-token", undefined, ""));
    });

    it("người dùng huỷ chọn tài khoản thì không làm gì", async () => {
      google.signInWithGoogle.mockResolvedValue(null);
      await openForm("Đăng nhập");
      await submit("Tiếp tục với Google");
      await waitFor(() => expect(google.signInWithGoogle).toHaveBeenCalled());
      expect(loginWithGoogle).not.toHaveBeenCalled();
      expect(alertSpy).not.toHaveBeenCalled();
    });

    it("đăng ký chủ quán bằng Google cần tên quán, rồi gửi kèm vai trò", async () => {
      await openForm("Tạo tài khoản mới");
      await fireEvent.press(screen.getByText("Chủ quán"));
      await submit("Tiếp tục với Google");
      expect(alertSpy).toHaveBeenLastCalledWith("Thiếu thông tin", expect.stringContaining("Tên quán"));
      expect(google.signInWithGoogle).not.toHaveBeenCalled();

      await type(SHOP_NAME, "Nomi");
      await submit("Tiếp tục với Google");
      await waitFor(() =>
        expect(loginWithGoogle).toHaveBeenCalledWith("google-id-token", "SHOP_OWNER", "Nomi")
      );
    });

    it("server từ chối thì hiện lời nhắn của server", async () => {
      loginWithGoogle.mockRejectedValue({
        response: { data: { message: "Email này đã liên kết với một tài khoản Google khác." } },
      });
      await openForm("Đăng nhập");
      await submit("Tiếp tục với Google");
      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          "Chưa đăng nhập được bằng Google",
          "Email này đã liên kết với một tài khoản Google khác."
        )
      );
    });
  });

  describe("xác minh email", () => {
    it("đăng ký xong thì sang màn nhập mã với đúng email", async () => {
      await openForm("Tạo tài khoản mới");
      await type(FULL_NAME, "Gu User");
      await type(EMAIL, "u@gu.vn");
      await type(PASSWORD, "Test1234!");
      await submit("Hoàn tất đăng ký");

      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("VerifyEmail", { email: "u@gu.vn" }));
    });

    it("đăng nhập tài khoản chưa xác minh: sang màn nhập mã, không báo lỗi", async () => {
      login.mockRejectedValue({
        response: { status: 403, data: { error: "EMAIL_NOT_VERIFIED", email: "u@gu.vn", message: "…" } },
      });
      await openForm("Đăng nhập");
      await type(EMAIL, "U@gu.vn");
      await type(PASSWORD, "Test1234!");
      await submit("Đăng nhập");

      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("VerifyEmail", { email: "u@gu.vn" }));
      expect(alertSpy).not.toHaveBeenCalled();
    });

    it("403 khác (không phải chưa xác minh) vẫn hiện lỗi", async () => {
      login.mockRejectedValue({ response: { status: 403, data: { message: "Bị khoá" } } });
      await openForm("Đăng nhập");
      await type(EMAIL, "u@gu.vn");
      await type(PASSWORD, "Test1234!");
      await submit("Đăng nhập");

      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Đăng nhập chưa thành công", "Bị khoá"));
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});

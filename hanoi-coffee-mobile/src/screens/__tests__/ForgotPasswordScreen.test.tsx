import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useAuth } from "../../context/AuthContext";
import { ForgotPasswordScreen } from "../auth/ForgotPasswordScreen";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
const mockGoBack = jest.fn();
let mockParams: { email?: string } | undefined;
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({ params: mockParams }),
}));

const requestPasswordReset = jest.fn();
const resetPassword = jest.fn();
(useAuth as jest.Mock).mockReturnValue({ requestPasswordReset, resetPassword });
const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});

beforeEach(() => {
  mockParams = undefined;
  requestPasswordReset.mockReset().mockResolvedValue("Đã gửi");
  resetPassword.mockReset().mockResolvedValue(undefined);
  alertSpy.mockClear();
});

const press = async (label: string) => fireEvent.press(screen.getByText(label));
const type = async (placeholder: string, text: string, index = 0) =>
  fireEvent.changeText(screen.getAllByPlaceholderText(placeholder)[index], text);

const goToCodeStep = async () => {
  mockParams = { email: "me@gu.vn" };
  await render(<ForgotPasswordScreen />);
  await press("Gửi mã xác nhận");
  await waitFor(() => expect(screen.getByText("Nhập mã xác nhận")).toBeOnTheScreen());
};

describe("ForgotPasswordScreen", () => {
  it("điền sẵn email từ màn đăng nhập và gửi mã", async () => {
    await goToCodeStep();
    expect(requestPasswordReset).toHaveBeenCalledWith("me@gu.vn");
    expect(screen.getByText(/me@gu\.vn đã đăng ký/)).toBeOnTheScreen();
  });

  it("email sai định dạng thì báo lỗi, không gọi API", async () => {
    await render(<ForgotPasswordScreen />);
    await type("ban@email.com", "khong-phai-email");
    await press("Gửi mã xác nhận");

    expect(alertSpy).toHaveBeenCalledWith("Email chưa hợp lệ", expect.any(String));
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it("server lỗi (vd. 503) thì hiện thông báo của server và ở lại bước email", async () => {
    requestPasswordReset.mockRejectedValue({
      response: { data: { message: "Chức năng quên mật khẩu tạm thời chưa hoạt động." } },
    });
    mockParams = { email: "me@gu.vn" };
    await render(<ForgotPasswordScreen />);
    await press("Gửi mã xác nhận");

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        "Chưa gửi được mã",
        "Chức năng quên mật khẩu tạm thời chưa hoạt động."
      )
    );
    expect(screen.getByText("Quên mật khẩu")).toBeOnTheScreen();
  });

  it("kiểm tra mã 6 số, mật khẩu mạnh và nhập lại khớp trước khi gửi", async () => {
    await goToCodeStep();

    await type("6 chữ số", "12a3");
    await press("Đặt mật khẩu mới");
    expect(alertSpy).toHaveBeenLastCalledWith("Mã chưa đúng", expect.any(String));

    await type("6 chữ số", "123456");
    await type("••••••••", "12345678");
    await press("Đặt mật khẩu mới");
    expect(alertSpy).toHaveBeenLastCalledWith("Mật khẩu mới chưa hợp lệ", expect.any(String));

    await type("••••••••", "MatKhauMoi9");
    await type("••••••••", "MatKhauKhac9", 1);
    await press("Đặt mật khẩu mới");
    expect(alertSpy).toHaveBeenLastCalledWith("Chưa khớp", expect.any(String));
    expect(resetPassword).not.toHaveBeenCalled();

    await type("••••••••", "MatKhauMoi9", 1);
    await press("Đặt mật khẩu mới");
    expect(resetPassword).toHaveBeenCalledWith("me@gu.vn", "123456", "MatKhauMoi9");
  });

  it("ô mã chỉ nhận chữ số", async () => {
    await goToCodeStep();
    await type("6 chữ số", "1 2-3a4");
    expect(screen.getByPlaceholderText("6 chữ số").props.value).toBe("1234");
  });

  it("sai mã: hiện lỗi của server", async () => {
    resetPassword.mockRejectedValue({
      response: { data: { message: "Mã xác nhận không đúng hoặc đã hết hạn." } },
    });
    await goToCodeStep();
    await type("6 chữ số", "123456");
    await type("••••••••", "MatKhauMoi9");
    await type("••••••••", "MatKhauMoi9", 1);
    await press("Đặt mật khẩu mới");

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        "Chưa đặt lại được mật khẩu",
        "Mã xác nhận không đúng hoặc đã hết hạn."
      )
    );
  });

  it("nút quay lại ở bước nhập mã trở về bước email", async () => {
    await goToCodeStep();
    await fireEvent.press(screen.getByLabelText("Quay lại"));
    expect(screen.getByText("Quên mật khẩu")).toBeOnTheScreen();
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  // Real timers: jest fake timers made the following tests hang in this file.
  it("đang đếm ngược thì chưa gửi lại được mã, đồng hồ đếm lùi từng giây", async () => {
    await goToCodeStep();
    expect(screen.getByText("Gửi lại mã sau 60 giây")).toBeOnTheScreen();

    await press("Gửi lại mã sau 60 giây");
    expect(requestPasswordReset).toHaveBeenCalledTimes(1);

    await waitFor(() => expect(screen.getByText("Gửi lại mã sau 59 giây")).toBeOnTheScreen(), {
      timeout: 2500,
    });
  });
});

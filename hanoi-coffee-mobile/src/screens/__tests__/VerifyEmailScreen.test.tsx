import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useAuth } from "../../context/AuthContext";
import { VerifyEmailScreen } from "../auth/VerifyEmailScreen";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
const mockGoBack = jest.fn();
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({ params: { email: "new@gu.vn" } }),
}));

const verifyEmail = jest.fn();
const resendVerification = jest.fn();
(useAuth as jest.Mock).mockReturnValue({ verifyEmail, resendVerification });
const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});

beforeEach(() => {
  verifyEmail.mockReset().mockResolvedValue(undefined);
  resendVerification.mockReset().mockResolvedValue(undefined);
  alertSpy.mockClear();
  mockGoBack.mockClear();
});

const typeCode = async (value: string) =>
  fireEvent.changeText(screen.getByPlaceholderText("6 chữ số"), value);

describe("VerifyEmailScreen", () => {
  it("nói rõ mã đã gửi tới email nào", async () => {
    await render(<VerifyEmailScreen />);
    expect(screen.getByText(/new@gu\.vn/)).toBeOnTheScreen();
  });

  it("mã chưa đủ 6 số thì báo, không gọi API", async () => {
    await render(<VerifyEmailScreen />);
    await typeCode("123");
    await fireEvent.press(screen.getByText("Xác minh và vào app"));
    expect(alertSpy).toHaveBeenCalledWith("Mã chưa đúng", expect.any(String));
    expect(verifyEmail).not.toHaveBeenCalled();
  });

  it("gửi email và mã (chỉ giữ chữ số)", async () => {
    await render(<VerifyEmailScreen />);
    await typeCode("12 34-56");
    await fireEvent.press(screen.getByText("Xác minh và vào app"));
    expect(verifyEmail).toHaveBeenCalledWith("new@gu.vn", "123456");
  });

  it("mã sai thì hiện lời nhắn của server", async () => {
    verifyEmail.mockRejectedValue({
      response: { data: { message: "Mã xác nhận không đúng hoặc đã hết hạn." } },
    });
    await render(<VerifyEmailScreen />);
    await typeCode("123456");
    await fireEvent.press(screen.getByText("Xác minh và vào app"));
    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        "Chưa xác minh được",
        "Mã xác nhận không đúng hoặc đã hết hạn."
      )
    );
  });

  it("vừa vào màn thì chưa gửi lại mã được (mã vừa được gửi)", async () => {
    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByText("Gửi lại mã sau 60 giây"));
    expect(resendVerification).not.toHaveBeenCalled();
  });

  it("quay lại màn đăng ký để sửa email", async () => {
    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByLabelText("Quay lại"));
    expect(mockGoBack).toHaveBeenCalled();
  });
});

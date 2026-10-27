import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ChatComposer } from "../chat/ChatComposer";
import { PrimaryButton } from "../ui/PrimaryButton";
import { SegmentedControl } from "../ui/SegmentedControl";

describe("PrimaryButton", () => {
  it("bấm thì gọi onPress", async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Lưu" onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Lưu" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("đang loading thì ẩn nhãn, báo bận và không bấm được (tránh gửi trùng)", async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Gửi" onPress={onPress} loading />);
    const button = screen.getByRole("button");

    expect(screen.queryByText("Gửi")).toBeNull();
    expect(button).toBeDisabled();
    expect(button).toBeBusy();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("disabled thì không bấm được", async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Duyệt" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole("button", { name: "Duyệt" }));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe("SegmentedControl", () => {
  const options = [
    { value: "LOGIN" as const, label: "Đăng nhập" },
    { value: "REGISTER" as const, label: "Đăng ký" },
  ];

  it("đánh dấu tab đang chọn và đổi tab khi bấm", async () => {
    const onChange = jest.fn();
    await render(<SegmentedControl options={options} value="LOGIN" onChange={onChange} />);

    expect(screen.getByRole("tab", { name: "Đăng nhập" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Đăng ký" })).not.toBeSelected();

    await fireEvent.press(screen.getByRole("tab", { name: "Đăng ký" }));
    expect(onChange).toHaveBeenCalledWith("REGISTER");
  });
});

describe("ChatComposer", () => {
  it("nhập và gửi bằng nút hoặc phím Gửi", async () => {
    const onChangeText = jest.fn();
    const onSend = jest.fn();
    await render(
      <ChatComposer value="Chào" onChangeText={onChangeText} onSend={onSend} placeholder="Nhắn quán…" busy={false} />
    );

    await fireEvent.changeText(screen.getByPlaceholderText("Nhắn quán…"), "Chào quán");
    expect(onChangeText).toHaveBeenCalledWith("Chào quán");

    await fireEvent.press(screen.getByLabelText("Gửi tin nhắn"));
    await fireEvent(screen.getByPlaceholderText("Nhắn quán…"), "submitEditing");
    expect(onSend).toHaveBeenCalledTimes(2);
  });

  it("đang chờ phản hồi thì khoá nút gửi", async () => {
    const onSend = jest.fn();
    await render(
      <ChatComposer value="x" onChangeText={jest.fn()} onSend={onSend} placeholder="Nhắn" busy />
    );
    await fireEvent.press(screen.getByLabelText("Gửi tin nhắn"));
    expect(onSend).not.toHaveBeenCalled();
  });
});

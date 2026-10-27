import { act, renderHook } from "@testing-library/react-native";
import { useDebounce } from "../useDebounce";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("useDebounce", () => {
  it("chỉ cập nhật sau khi ngừng gõ đủ thời gian", async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: string }) => useDebounce(value, 300),
      { initialProps: { value: "c" } }
    );
    expect(result.current).toBe("c");

    await rerender({ value: "ca" });
    await act(async () => jest.advanceTimersByTime(200));
    await rerender({ value: "cafe" });
    await act(async () => jest.advanceTimersByTime(200));
    expect(result.current).toBe("c");

    await act(async () => jest.advanceTimersByTime(100));
    expect(result.current).toBe("cafe");
  });
});

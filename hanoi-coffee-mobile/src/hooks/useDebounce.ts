import { useEffect, useState } from "react";

/**
 * Custom Hook: Trì hoãn cập nhật giá trị (Debounce) để tránh gọi API liên tục khi gõ phím.
 * Tuân thủ chuẩn React Docs: Tách hiệu ứng hẹn giờ (Timer Effect) thành Hook độc lập, thuần khiết.
 */
export function useDebounce<T>(value: T, delayMs: number = 320): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}

/**
 * Kênh sự kiện "phiên đăng nhập hết hạn" giữa tầng HTTP (axios interceptor) và tầng UI (AuthProvider).
 * Interceptor không import được React context, nên phát sự kiện qua đây.
 */
type Listener = () => void;

const listeners = new Set<Listener>();

/** Đăng ký lắng nghe; trả về hàm huỷ đăng ký (dùng trong cleanup của useEffect). */
export function onSessionExpired(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitSessionExpired(): void {
  listeners.forEach((listener) => listener());
}

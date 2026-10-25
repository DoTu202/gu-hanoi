/**
 * Helpers chuẩn hóa response từ backend NestJS.
 * Backend trả về khi thì `{ data: [...] }`, khi thì mảng trực tiếp; lỗi validation có thể là `string[]`.
 */

/** Body của các mutation chỉ trả về thông báo. */
export interface ApiMessageBody {
  message?: string;
}

/** Lấy danh sách từ body `{ data: T[] }` hoặc `T[]`, luôn trả về mảng. */
export function unwrapList<T>(body: unknown): T[] {
  const payload = (body as { data?: unknown } | null)?.data ?? body;
  return Array.isArray(payload) ? (payload as T[]) : [];
}

/** Lấy `message` từ body thành công, hoặc fallback. */
export function getApiMessage(body: unknown, fallback: string): string {
  const message = (body as ApiMessageBody | null)?.message;
  return typeof message === "string" && message ? message : fallback;
}

/** Lấy thông báo lỗi từ AxiosError (`response.data.message` có thể là string hoặc string[]). */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message;
  if (Array.isArray(message)) return message.join("\n");
  return typeof message === "string" && message ? message : fallback;
}

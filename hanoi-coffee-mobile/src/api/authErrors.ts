/** `error` của lỗi 403 khi đăng nhập đúng mật khẩu nhưng email chưa xác minh (server đã gửi mã). */
export const EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED";

export function isEmailNotVerifiedError(error: unknown): boolean {
  const res = (error as { response?: { status?: number; data?: { error?: unknown } } })?.response;
  return res?.status === 403 && res.data?.error === EMAIL_NOT_VERIFIED;
}

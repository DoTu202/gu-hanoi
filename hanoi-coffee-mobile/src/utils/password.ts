/** Cùng quy tắc với backend (`StrongPassword`): 8–72 ký tự, có cả chữ và số. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_HINT = `Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự, gồm cả chữ và số`;

/** Lý do mật khẩu mới chưa đạt, hoặc `null` nếu hợp lệ. Chỉ dùng cho mật khẩu mới, không cho đăng nhập. */
export function getPasswordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Mật khẩu cần có tối thiểu ${PASSWORD_MIN_LENGTH} ký tự.`;
  }
  if (password.length > 72) return "Mật khẩu tối đa 72 ký tự.";
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return "Mật khẩu cần có cả chữ và số.";
  }
  return null;
}

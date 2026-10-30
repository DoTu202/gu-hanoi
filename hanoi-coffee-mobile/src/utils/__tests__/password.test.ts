import { getPasswordProblem } from "../password";

describe("getPasswordProblem", () => {
  it.each([
    ["Test1234!", null],
    ["càphê2026", null],
    ["Ab1", "Mật khẩu cần có tối thiểu 8 ký tự."],
    ["chiCoChuThoi", "Mật khẩu cần có cả chữ và số."],
    ["12345678", "Mật khẩu cần có cả chữ và số."],
    ["a1".repeat(37), "Mật khẩu tối đa 72 ký tự."],
  ])("%s → %s", (password, expected) => {
    expect(getPasswordProblem(password)).toBe(expected);
  });
});

import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';

const contextFor = (request: object) =>
  ({
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => request }),
  }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  const guardWith = (roles: UserRole[] | undefined) => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(roles),
    } as unknown as Reflector;
    return new RolesGuard(reflector);
  };

  it('route không có @Roles cho mọi người dùng đã đăng nhập đi qua', () => {
    expect(
      guardWith(undefined).canActivate(
        contextFor({ user: { role: UserRole.USER } }),
      ),
    ).toBe(true);
    expect(
      guardWith([]).canActivate(contextFor({ user: { role: UserRole.USER } })),
    ).toBe(true);
  });

  it('cho qua khi vai trò nằm trong danh sách', () => {
    const guard = guardWith([UserRole.SHOP_OWNER, UserRole.ADMIN]);
    expect(
      guard.canActivate(contextFor({ user: { role: UserRole.ADMIN } })),
    ).toBe(true);
  });

  it('chặn vai trò không đủ quyền và request không có user', () => {
    const guard = guardWith([UserRole.ADMIN]);
    expect(() =>
      guard.canActivate(contextFor({ user: { role: UserRole.SHOP_OWNER } })),
    ).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextFor({}))).toThrow(/GUEST/);
  });
});

describe('JwtAuthGuard.handleRequest', () => {
  const guard = new JwtAuthGuard();

  it('trả về user khi hợp lệ', () => {
    const user = { id: 'u1' };
    expect(guard.handleRequest(null, user)).toBe(user);
  });

  it('không có user → 401; có lỗi thì ném lại lỗi gốc', () => {
    expect(() => guard.handleRequest(null, false)).toThrow(
      UnauthorizedException,
    );
    const original = new UnauthorizedException('Tài khoản đã bị khoá');
    expect(() => guard.handleRequest(original, false)).toThrow(original);
  });
});

describe('OptionalJwtAuthGuard', () => {
  const guard = new OptionalJwtAuthGuard();

  it('không yêu cầu cá nhân hoá thì bỏ qua token, kể cả token hỏng', () => {
    const ctx = contextFor({
      query: {},
      headers: { authorization: 'Bearer expired' },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('yêu cầu cá nhân hoá nhưng không gửi token thì vẫn ẩn danh', () => {
    const ctx = contextFor({ query: { personalized: 'true' }, headers: {} });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('yêu cầu cá nhân hoá kèm token thì mới xác thực JWT', () => {
    const parent = vi
      .spyOn(JwtAuthGuard.prototype, 'canActivate')
      .mockReturnValue(true as never);
    const ctx = contextFor({
      query: { personalized: 'true' },
      headers: { authorization: 'Bearer x' },
    });
    expect(guard.canActivate(ctx)).toBe(true);
    expect(parent).toHaveBeenCalledWith(ctx);
    parent.mockRestore();
  });
});

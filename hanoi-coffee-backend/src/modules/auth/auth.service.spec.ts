import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { ModerationStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const mockTx = {
  user: { update: vi.fn() },
  userTasteProfile: { deleteMany: vi.fn() },
  userShopInteraction: { deleteMany: vi.fn() },
  chatConversation: { deleteMany: vi.fn() },
  deviceToken: { deleteMany: vi.fn() },
  notification: { deleteMany: vi.fn() },
  coffeeShop: { updateMany: vi.fn() },
  shopModerationRequest: { findMany: vi.fn(), updateMany: vi.fn() },
  moderationAuditLog: { createMany: vi.fn() },
};

const mockPrisma = {
  user: { findUnique: vi.fn(), update: vi.fn() },
  $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
};

const mockJwt = { signAsync: vi.fn().mockResolvedValue('signed.jwt.token') };

describe('AuthService', () => {
  let service: AuthService;
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await bcrypt.hash('Correct123!', 4);
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    mockTx.shopModerationRequest.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  const userRow = (overrides: Record<string, unknown> = {}) => ({
    id: 'user-1',
    email: 'u@test.vn',
    role: UserRole.USER,
    passwordHash,
    ...overrides,
  });

  describe('changePassword()', () => {
    it('ném BadRequestException (không phải 401) khi mật khẩu hiện tại sai', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userRow());

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'Wrong123!',
          newPassword: 'NewPass123!',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi mật khẩu mới trùng mật khẩu cũ', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userRow());

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'Correct123!',
          newPassword: 'Correct123!',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('đổi mật khẩu, thu hồi refresh token cũ và trả token mới', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userRow());

      const result = await service.changePassword('user-1', {
        currentPassword: 'Correct123!',
        newPassword: 'NewPass123!',
      });

      const firstUpdate = mockPrisma.user.update.mock.calls[0][0].data;
      expect(await bcrypt.compare('NewPass123!', firstUpdate.passwordHash)).toBe(true);
      expect(firstUpdate.hashedRefreshToken).toBeNull();
      expect(firstUpdate.passwordChangedAt.getMilliseconds()).toBe(0);
      expect(result.accessToken).toBe('signed.jwt.token');
    });
  });

  describe('deleteMyAccount()', () => {
    it('ném ForbiddenException với tài khoản ADMIN', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ role: UserRole.ADMIN }),
      );

      await expect(
        service.deleteMyAccount('user-1', { password: 'Correct123!' }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('ẩn danh dữ liệu cá nhân và huỷ đơn đang mở kèm audit log', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ role: UserRole.SHOP_OWNER }),
      );
      mockTx.shopModerationRequest.findMany.mockResolvedValue([
        { id: 'req-1', status: ModerationStatus.PENDING },
      ]);

      const result = await service.deleteMyAccount('user-1', {
        password: 'Correct123!',
      });

      expect(result.success).toBe(true);
      const data = mockTx.user.update.mock.calls[0][0].data;
      expect(data).toMatchObject({
        email: 'deleted-user-1@deleted.hanoicoffee.local',
        passwordHash: null,
        isActive: false,
      });
      expect(data.deletedAt).toBeInstanceOf(Date);
      expect(mockTx.userShopInteraction.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      });
      expect(mockTx.coffeeShop.updateMany).toHaveBeenCalledWith({
        where: { ownerId: 'user-1' },
        data: { ownerId: null },
      });
      expect(mockTx.moderationAuditLog.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            requestId: 'req-1',
            newStatus: ModerationStatus.CANCELLED,
          }),
        ],
      });
    });
  });

  describe('updateMyProfile()', () => {
    it('ném BadRequestException khi không có trường nào', async () => {
      await expect(service.updateMyProfile('user-1', {})).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});

describe('JwtStrategy', () => {
  const strategy = new JwtStrategy(mockPrisma as unknown as PrismaService);
  const changedAt = new Date('2026-10-26T10:00:00.000Z');
  const payload = { sub: 'user-1', email: 'u@test.vn', role: 'USER' };

  beforeEach(() => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'u@test.vn',
      fullName: 'U',
      role: UserRole.USER,
      isActive: true,
      passwordChangedAt: changedAt,
    });
  });

  it('từ chối access token cấp trước lần đổi mật khẩu', async () => {
    await expect(
      strategy.validate({ ...payload, iat: changedAt.getTime() / 1000 - 1 }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('chấp nhận token cấp cùng giây đổi mật khẩu và không lộ passwordChangedAt', async () => {
    const user = await strategy.validate({
      ...payload,
      iat: changedAt.getTime() / 1000,
    });

    expect(user.id).toBe('user-1');
    expect(user).not.toHaveProperty('passwordChangedAt');
  });
});

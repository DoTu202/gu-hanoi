import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserRole } from '@prisma/client';
import { UsersService } from './users.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const mockPrisma = {
  user: { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
};

const target = (overrides: Record<string, unknown> = {}) => ({
  id: 'user-2',
  role: UserRole.SHOP_OWNER,
  deletedAt: null,
  _count: { ownedShops: 0, reviews: 0 },
  ...overrides,
});

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();
    service = module.get<UsersService>(UsersService);
  });

  describe('listUsers()', () => {
    it('mặc định ẩn tài khoản đã xoá', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);

      await service.listUsers({});

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { deletedAt: null }, take: 21 }),
      );
    });
  });

  describe('setUserStatus()', () => {
    it('ném ForbiddenException khi admin tự khoá chính mình', async () => {
      await expect(
        service.setUserStatus('admin-1', 'admin-1', { isActive: false }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('ném ConflictException với tài khoản đã bị xoá', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        target({ deletedAt: new Date() }),
      );

      await expect(
        service.setUserStatus('admin-1', 'user-2', { isActive: true }),
      ).rejects.toThrow(ConflictException);
    });

    it('khoá tài khoản thì thu hồi luôn refresh token', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(target());

      await service.setUserStatus('admin-1', 'user-2', { isActive: false });

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { isActive: false, hashedRefreshToken: null },
        }),
      );
    });
  });

  describe('setUserRole()', () => {
    it('ném ConflictException khi hạ chủ quán đang sở hữu quán về USER', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        target({ _count: { ownedShops: 2, reviews: 0 } }),
      );

      await expect(
        service.setUserRole('admin-1', 'user-2', { role: UserRole.USER }),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });

    it('đổi vai trò khi hợp lệ', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        target({ role: UserRole.USER }),
      );
      mockPrisma.user.update.mockResolvedValue({ id: 'user-2', role: UserRole.SHOP_OWNER });

      const result = await service.setUserRole('admin-1', 'user-2', {
        role: UserRole.SHOP_OWNER,
      });

      expect(result.role).toBe(UserRole.SHOP_OWNER);
    });
  });
});

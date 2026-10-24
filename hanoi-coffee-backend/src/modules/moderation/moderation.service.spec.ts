import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ModerationService } from './moderation.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  ModerationRequestType,
  ModerationStatus,
  ShopOriginType,
  ShopStatus,
} from '@prisma/client';

// ─── Mock PrismaService ───────────────────────────────────────────────────────
const mockTx = {
  coffeeShop: { create: vi.fn(), update: vi.fn() },
  user: { update: vi.fn() },
  shopModerationRequest: { update: vi.fn() },
  moderationAuditLog: { create: vi.fn() },
  $executeRaw: vi.fn(),
};

const mockPrisma = {
  coffeeShop: { findUnique: vi.fn() },
  shopModerationRequest: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
};

describe('ModerationService', () => {
  let service: ModerationService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModerationService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ModerationService>(ModerationService);
  });

  // ─── submitNewShop ─────────────────────────────────────────────────────────
  describe('submitNewShop()', () => {
    const dto = {
      name: 'Test Café',
      slug: 'test-cafe',
      addressLine: '15 Ngõ Huyện',
      district: 'Hoàn Kiếm',
      lat: 21.0285,
      lng: 105.8504,
      openTime: '07:30',
      closeTime: '22:00',
      priceMin: 35000,
      priceMax: 65000,
      shortSummary: 'Quán test',
    };

    it('tạo đơn đăng ký quán mới thành công', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null); // slug does not exist yet
      mockPrisma.shopModerationRequest.create.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.PENDING,
        requestType: ModerationRequestType.NEW_SHOP_SUBMISSION,
      });

      const result = await service.submitNewShop('user-1', dto);

      expect(result.status).toBe(ModerationStatus.PENDING);
      expect(mockPrisma.shopModerationRequest.create).toHaveBeenCalledOnce();
    });

    it('ném BadRequestException khi slug đã tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({ id: 'existing-shop' });

      await expect(service.submitNewShop('user-1', dto))
        .rejects.toThrow(BadRequestException);
    });
  });

  // ─── submitClaimShop ───────────────────────────────────────────────────────
  describe('submitClaimShop()', () => {
    const dto = { proofNote: 'Tôi là chủ quán. FB: https://fb.com/test' };

    it('tạo đơn claim thành công khi quán tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({ id: 'shop-1' });
      mockPrisma.shopModerationRequest.create.mockResolvedValue({
        id: 'req-2',
        status: ModerationStatus.PENDING,
        requestType: ModerationRequestType.CLAIM_EXISTING_SHOP,
      });

      const result = await service.submitClaimShop('user-1', 'shop-1', dto);
      expect(result.requestType).toBe(ModerationRequestType.CLAIM_EXISTING_SHOP);
    });

    it('ném NotFoundException khi shopId không tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null);

      await expect(service.submitClaimShop('user-1', 'invalid-id', dto))
        .rejects.toThrow(NotFoundException);
    });
  });

  // ─── getMyRequests ─────────────────────────────────────────────────────────
  describe('getMyRequests()', () => {
    it('trả về danh sách đơn của user', async () => {
      const mockRequests = [
        { id: 'req-1', status: ModerationStatus.PENDING },
        { id: 'req-2', status: ModerationStatus.APPROVED },
      ];
      mockPrisma.shopModerationRequest.findMany.mockResolvedValue(mockRequests);

      const result = await service.getMyRequests('user-1');
      expect(result).toHaveLength(2);
    });
  });

  // ─── approveRequest ────────────────────────────────────────────────────────
  describe('approveRequest()', () => {
    const approvDto = {
      drinkScore: 8,
      serviceScore: 7,
      spaceScore: 9,
      editorialMarkdown: '## Quán tốt\nChất lượng cao.',
    };

    it('ném NotFoundException khi request không tồn tại', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(null);

      await expect(service.approveRequest('invalid-req', 'admin-1', approvDto))
        .rejects.toThrow(NotFoundException);
    });

    it('ném NotFoundException khi request không còn PENDING', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.APPROVED, // already processed
      });

      await expect(service.approveRequest('req-1', 'admin-1', approvDto))
        .rejects.toThrow(NotFoundException);
    });

    it('duyệt NEW_SHOP_SUBMISSION thành công và chạy transaction', async () => {
      const pendingRequest = {
        id: 'req-1',
        status: ModerationStatus.PENDING,
        requestType: ModerationRequestType.NEW_SHOP_SUBMISSION,
        requesterId: 'user-1',
        targetShopId: null,
        submittedPayload: {
          name: 'Test Café', slug: 'test-cafe',
          addressLine: '15 Ngõ Huyện', district: 'Hoàn Kiếm',
          lat: 21.0285, lng: 105.8504,
          openTime: '07:30', closeTime: '22:00',
          priceMin: 35000, priceMax: 65000,
          shortSummary: 'Quán test',
        },
      };
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(pendingRequest);
      mockTx.coffeeShop.create.mockResolvedValue({ id: 'new-shop-1' });
      mockTx.$executeRaw.mockResolvedValue(1);
      mockTx.shopModerationRequest.update.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.APPROVED,
      });
      mockTx.moderationAuditLog.create.mockResolvedValue({});

      const result = await service.approveRequest('req-1', 'admin-1', approvDto);

      expect(result.status).toBe(ModerationStatus.APPROVED);
      expect(mockTx.coffeeShop.create).toHaveBeenCalledOnce();
      expect(mockTx.moderationAuditLog.create).toHaveBeenCalledOnce();
    });
  });

  // ─── rejectRequest ─────────────────────────────────────────────────────────
  describe('rejectRequest()', () => {
    it('từ chối đơn thành công kèm lý do', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.PENDING,
      });
      mockTx.shopModerationRequest.update.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.REJECTED,
      });
      mockTx.moderationAuditLog.create.mockResolvedValue({});

      const result = await service.rejectRequest('req-1', 'admin-1', {
        rejectionReason: 'Tọa độ GPS không chính xác.',
      });

      expect(result.status).toBe(ModerationStatus.REJECTED);
    });

    it('ném NotFoundException khi request không tồn tại', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(null);

      await expect(
        service.rejectRequest('bad-id', 'admin-1', { rejectionReason: 'Lý do' })
      ).rejects.toThrow(NotFoundException);
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ModerationService } from './moderation.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
const mockCache = {
  getOrSetShops: vi.fn((_key: string, _ttl: number, loader: () => Promise<unknown>) => loader()),
  invalidateShops: vi.fn(),
};
import { NotificationsService } from '../notifications/notifications.service.js';

const mockNotifications = { notify: vi.fn(), notifyAdmins: vi.fn() };
import {
  ModerationRequestType,
  ModerationStatus,
  ShopOriginType,
  ShopStatus,
  UserRole,
} from '@prisma/client';

const mockTx = {
  coffeeShop: {
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
  },
  user: { update: vi.fn() },
  shopModerationRequest: {
    update: vi.fn(),
    updateMany: vi.fn(),
    findUniqueOrThrow: vi.fn(),
  },
  moderationAuditLog: { create: vi.fn() },
  styleTag: { findMany: vi.fn() },
  coffeeShopTag: { createMany: vi.fn(), deleteMany: vi.fn() },
  shopMenuItem: { createMany: vi.fn(), deleteMany: vi.fn() },
  experienceReview: { aggregate: vi.fn() },
  $queryRaw: vi.fn(),
  $executeRaw: vi.fn(),
};

const mockPrisma = {
  coffeeShop: { findUnique: vi.fn(), findMany: vi.fn() },
  styleTag: { findMany: vi.fn() },
  shopModerationRequest: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  moderationAuditLog: { findMany: vi.fn() },
  $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
};

describe('ModerationService', () => {
  let service: ModerationService;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockPrisma.shopModerationRequest.findFirst.mockResolvedValue(null);
    mockTx.shopModerationRequest.updateMany.mockResolvedValue({ count: 1 });
    mockTx.coffeeShop.findUnique.mockResolvedValue(null);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModerationService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<ModerationService>(ModerationService);
  });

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
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null);
      mockPrisma.shopModerationRequest.create.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.PENDING,
        requestType: ModerationRequestType.NEW_SHOP_SUBMISSION,
        submittedPayload: dto,
      });

      const result = await service.submitNewShop('user-1', dto);

      expect(result.status).toBe(ModerationStatus.PENDING);
      expect(mockNotifications.notifyAdmins).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'MODERATION_NEW_REQUEST',
          body: 'Đăng ký quán mới "Test Café"',
        }),
      );
      expect(mockPrisma.shopModerationRequest.create).toHaveBeenCalledOnce();
    });

    it('ném BadRequestException khi slug đã tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({ id: 'existing-shop' });

      await expect(service.submitNewShop('user-1', dto))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('submitClaimShop()', () => {
    const dto = { proofNote: 'Tôi là chủ quán. FB: https://fb.com/test' };

    it('tạo đơn claim thành công khi quán tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        id: 'shop-1',
        ownerId: null,
      });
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

    it('ném ConflictException khi quán đã có chủ sở hữu khác', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        id: 'shop-1',
        ownerId: 'owner-b',
      });

      await expect(service.submitClaimShop('owner-a', 'shop-1', dto))
        .rejects.toThrow(ConflictException);
      expect(mockPrisma.shopModerationRequest.create).not.toHaveBeenCalled();
    });

    it('ném ConflictException khi đã có đơn claim đang chờ duyệt', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        id: 'shop-1',
        ownerId: null,
      });
      mockPrisma.shopModerationRequest.findFirst.mockResolvedValue({
        id: 'req-pending',
      });

      await expect(service.submitClaimShop('owner-a', 'shop-1', dto))
        .rejects.toThrow(ConflictException);
    });
  });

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
        status: ModerationStatus.APPROVED,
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
        ...pendingRequest,
        status: ModerationStatus.APPROVED,
      });
      mockTx.moderationAuditLog.create.mockResolvedValue({});

      const result = await service.approveRequest('req-1', 'admin-1', approvDto);

      expect(result.status).toBe(ModerationStatus.APPROVED);
      expect(mockTx.coffeeShop.create).toHaveBeenCalledOnce();
      expect(mockTx.moderationAuditLog.create).toHaveBeenCalledOnce();
      expect(mockNotifications.notify).toHaveBeenCalledWith(
        ['user-1'],
        expect.objectContaining({ type: 'MODERATION_DECISION' }),
      );
    });

    it('ném NotFoundException khi request đã được admin khác duyệt đồng thời', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.PENDING,
        requestType: ModerationRequestType.CLAIM_EXISTING_SHOP,
        requesterId: 'owner-a',
        targetShopId: 'shop-1',
        submittedPayload: {},
      });
      mockTx.shopModerationRequest.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.approveRequest('req-1', 'admin-1', {}))
        .rejects.toThrow(NotFoundException);
      expect(mockTx.coffeeShop.updateMany).not.toHaveBeenCalled();
    });

    it('ném ConflictException khi duyệt claim cho quán đã có chủ khác', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.PENDING,
        requestType: ModerationRequestType.CLAIM_EXISTING_SHOP,
        requesterId: 'owner-a',
        targetShopId: 'shop-1',
        submittedPayload: {},
      });
      mockTx.coffeeShop.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.approveRequest('req-1', 'admin-1', {}))
        .rejects.toThrow(ConflictException);
      expect(mockTx.user.update).not.toHaveBeenCalled();
    });

    it('duyệt UPDATE_SHOP_INFO đổi địa chỉ thì cập nhật cả toạ độ PostGIS', async () => {
      const pendingRequest = {
        id: 'req-1',
        status: ModerationStatus.PENDING,
        requestType: ModerationRequestType.UPDATE_SHOP_INFO,
        requesterId: 'owner-1',
        targetShopId: 'shop-1',
        submittedPayload: {
          addressLine: '20 Ngõ Huyện',
          district: 'Hoàn Kiếm',
          lat: 21.03,
          lng: 105.85,
        },
      };
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(pendingRequest);
      mockTx.coffeeShop.findUnique.mockResolvedValue({
        id: 'shop-1',
        openTime: '07:30',
        closeTime: '22:00',
        priceMin: 30000,
        priceMax: 60000,
      });
      mockTx.shopModerationRequest.update.mockResolvedValue({
        ...pendingRequest,
        status: ModerationStatus.APPROVED,
      });

      await service.approveRequest('req-1', 'admin-1', {});

      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            addressLine: '20 Ngõ Huyện',
            district: 'Hoàn Kiếm',
            latitude: 21.03,
            longitude: 105.85,
          }),
        }),
      );
      expect(mockTx.$executeRaw).toHaveBeenCalled();
      expect(mockCache.invalidateShops).toHaveBeenCalled();
    });
  });

  describe('submitUpdateShopInfo()', () => {
    beforeEach(() => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        id: 'shop-1',
        ownerId: 'owner-1',
      });
    });

    it('ném BadRequestException khi phiếu cập nhật rỗng', async () => {
      await expect(
        service.submitUpdateShopInfo('owner-1', UserRole.SHOP_OWNER, 'shop-1', {}),
      ).rejects.toThrow(BadRequestException);
    });

    it('ném BadRequestException khi chỉ gửi lat mà thiếu lng', async () => {
      await expect(
        service.submitUpdateShopInfo('owner-1', UserRole.SHOP_OWNER, 'shop-1', {
          lat: 21.03,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.shopModerationRequest.create).not.toHaveBeenCalled();
    });
  });

  describe('adminDirectCreateShop()', () => {
    const createDto = {
      name: 'Admin Café',
      slug: 'admin-cafe',
      addressLine: '1 Tràng Tiền',
      district: 'Hoàn Kiếm',
      lat: 21.02,
      lng: 105.85,
      openTime: '07:00',
      closeTime: '22:00',
      priceMin: 30000,
      priceMax: 60000,
      shortSummary: 'Quán test',
      coverImageUrl: 'https://res.cloudinary.com/x/image/upload/c.jpg',
      galleryImages: ['https://res.cloudinary.com/x/image/upload/g1.jpg'],
      parkingInfo: 'Gửi xe trong ngõ',
      tagCodes: ['SPECIALTY', 'WORK_STUDY'],
      drinkScore: 9,
      serviceScore: 8,
      spaceScore: 8,
      editorialMarkdown: '## Test',
    };

    it('lưu ảnh bìa, bộ ảnh, gửi xe và giữ đúng thứ tự phong cách admin chọn', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null);
      // The database returns tags in its own order, not the admin's.
      mockPrisma.styleTag.findMany.mockResolvedValue([
        { id: 2, code: 'WORK_STUDY' },
        { id: 1, code: 'SPECIALTY' },
      ]);
      mockTx.coffeeShop.create.mockResolvedValue({ id: 'shop-new' });

      await service.adminDirectCreateShop('admin-1', createDto);

      expect(mockTx.coffeeShop.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          coverImageUrl: createDto.coverImageUrl,
          galleryImages: createDto.galleryImages,
          parkingInfo: 'Gửi xe trong ngõ',
          overallExperienceScore: 8.4,
        }),
      });
      expect(mockTx.coffeeShopTag.createMany).toHaveBeenCalledWith({
        data: [
          { shopId: 'shop-new', tagId: 1, isPrimaryStyle: true },
          { shopId: 'shop-new', tagId: 2, isPrimaryStyle: false },
        ],
      });
      expect(mockTx.$executeRaw).toHaveBeenCalledOnce(); // PostGIS location
      expect(mockCache.invalidateShops).toHaveBeenCalledOnce();
    });

    it('ném BadRequestException khi mã phong cách không tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null);
      mockPrisma.styleTag.findMany.mockResolvedValue([{ id: 1, code: 'SPECIALTY' }]);

      await expect(
        service.adminDirectCreateShop('admin-1', {
          ...createDto,
          tagCodes: ['SPECIALTY', 'KHONG_CO'],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockTx.coffeeShop.create).not.toHaveBeenCalled();
    });
  });

  describe('adminUpdateShop()', () => {
    const existingShop = { id: 'shop-1', priceMin: 30000, priceMax: 60000, openTime: '07:00', closeTime: '22:00' };

    beforeEach(() => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(existingShop);
      mockTx.coffeeShop.findUniqueOrThrow.mockResolvedValue({ id: 'shop-1' });
    });

    it('ném BadRequestException khi chỉ gửi lat mà thiếu lng', async () => {
      await expect(service.adminUpdateShop('shop-1', { lat: 21.03 })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('ném BadRequestException khi giá thấp nhất lớn hơn giá cao nhất', async () => {
      await expect(
        service.adminUpdateShop('shop-1', { priceMin: 90000 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('ném BadRequestException khi xoá trống trường bắt buộc', async () => {
      await expect(
        service.adminUpdateShop('shop-1', { name: null } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('xoá được ảnh bìa bằng null và cập nhật giờ mở cửa hiển thị', async () => {
      await service.adminUpdateShop('shop-1', {
        coverImageUrl: null as never,
        closeTime: '23:00',
      });

      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith({
        where: { id: 'shop-1' },
        data: expect.objectContaining({
          coverImageUrl: null,
          closeTime: '23:00',
          openingHours: '07:00 - 23:00',
        }),
      });
      expect(mockCache.invalidateShops).toHaveBeenCalledOnce();
    });

    it('đổi toạ độ thì cập nhật cột PostGIS; đổi điểm thì tính lại điểm tổng', async () => {
      mockTx.$queryRaw.mockResolvedValue([{ drink: 9, service: 8, space: 8 }]);
      mockTx.experienceReview.aggregate.mockResolvedValue({
        _avg: { drinkRating: null, serviceRating: null, spaceRating: null },
        _count: { id: 0 },
      });

      await service.adminUpdateShop('shop-1', { lat: 21.03, lng: 105.85, drinkScore: 9 });

      expect(mockTx.$executeRaw).toHaveBeenCalledOnce();
      expect(mockTx.coffeeShop.update).toHaveBeenLastCalledWith({
        where: { id: 'shop-1' },
        data: expect.objectContaining({ overallExperienceScore: 8.4 }),
      });
    });
  });

  describe('listAllShopsForCatalog()', () => {
    const shops = [
      {
        id: 'shop-1',
        owner: { id: 'owner-b', fullName: 'Owner B', email: 'b@test.vn' },
      },
      { id: 'shop-2', owner: null },
    ];

    it('ẩn email chủ quán khi người xem là SHOP_OWNER', async () => {
      mockPrisma.coffeeShop.findMany.mockResolvedValue(shops);

      const result = await service.listAllShopsForCatalog(UserRole.SHOP_OWNER);

      expect(result[0].owner).toEqual({
        id: 'owner-b',
        fullName: 'Owner B',
        email: null,
      });
      expect(result[1].owner).toBeNull();
    });

    it('giữ nguyên email chủ quán khi người xem là ADMIN', async () => {
      mockPrisma.coffeeShop.findMany.mockResolvedValue(shops);

      const result = await service.listAllShopsForCatalog(UserRole.ADMIN);

      expect(result[0].owner?.email).toBe('b@test.vn');
    });
  });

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

  describe('requestRevision()', () => {
    it('chuyển đơn PENDING sang NEEDS_REVISION và ghi audit log', async () => {
      mockTx.shopModerationRequest.findUniqueOrThrow.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.NEEDS_REVISION,
      });

      const result = await service.requestRevision('req-1', 'admin-1', {
        revisionReason: 'Bổ sung ảnh mặt tiền.',
      });

      expect(result.status).toBe(ModerationStatus.NEEDS_REVISION);
      expect(mockTx.shopModerationRequest.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'req-1', status: ModerationStatus.PENDING },
        }),
      );
      expect(mockTx.moderationAuditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          previousStatus: ModerationStatus.PENDING,
          newStatus: ModerationStatus.NEEDS_REVISION,
        }),
      });
    });

    it('ném NotFoundException khi đơn không còn PENDING', async () => {
      mockTx.shopModerationRequest.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.requestRevision('req-1', 'admin-1', { revisionReason: 'x' }),
      ).rejects.toThrow(NotFoundException);
      expect(mockTx.moderationAuditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('resubmitRequest()', () => {
    const revisionRequest = {
      id: 'req-1',
      requesterId: 'owner-a',
      status: ModerationStatus.NEEDS_REVISION,
      requestType: ModerationRequestType.CLAIM_EXISTING_SHOP,
      targetShopId: 'shop-1',
    };

    it('ném NotFoundException khi đơn không thuộc người gửi', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(
        revisionRequest,
      );

      await expect(
        service.resubmitRequest('owner-b', UserRole.SHOP_OWNER, 'req-1', {
          proofNote: 'x',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('ném ConflictException khi đơn không ở trạng thái NEEDS_REVISION', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue({
        ...revisionRequest,
        status: ModerationStatus.PENDING,
      });

      await expect(
        service.resubmitRequest('owner-a', UserRole.SHOP_OWNER, 'req-1', {
          proofNote: 'x',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('ném BadRequestException khi payload không hợp lệ với loại đơn', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(
        revisionRequest,
      );

      await expect(
        service.resubmitRequest('owner-a', UserRole.SHOP_OWNER, 'req-1', {
          proofNote: '',
          unexpectedField: true,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockTx.shopModerationRequest.updateMany).not.toHaveBeenCalled();
    });

    it('lưu payload mới và đưa đơn về PENDING', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(
        revisionRequest,
      );
      mockTx.shopModerationRequest.findUniqueOrThrow.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.PENDING,
      });

      const result = await service.resubmitRequest(
        'owner-a',
        UserRole.SHOP_OWNER,
        'req-1',
        { proofNote: 'Fanpage chính chủ: fb.com/nomi' },
      );

      expect(result.status).toBe(ModerationStatus.PENDING);
      expect(mockTx.shopModerationRequest.updateMany).toHaveBeenCalledWith({
        where: { id: 'req-1', status: ModerationStatus.NEEDS_REVISION },
        data: {
          submittedPayload: { proofNote: 'Fanpage chính chủ: fb.com/nomi' },
          status: ModerationStatus.PENDING,
        },
      });
    });
  });

  describe('cancelRequest()', () => {
    it('rút đơn đang chờ duyệt và ghi audit log', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue({
        requesterId: 'owner-a',
        status: ModerationStatus.PENDING,
      });
      mockTx.shopModerationRequest.findUniqueOrThrow.mockResolvedValue({
        id: 'req-1',
        status: ModerationStatus.CANCELLED,
      });

      const result = await service.cancelRequest('owner-a', 'req-1');

      expect(result.status).toBe(ModerationStatus.CANCELLED);
      expect(mockTx.moderationAuditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          actorId: 'owner-a',
          newStatus: ModerationStatus.CANCELLED,
        }),
      });
    });

    it('ném ConflictException khi đơn đã được duyệt', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue({
        requesterId: 'owner-a',
        status: ModerationStatus.APPROVED,
      });

      await expect(service.cancelRequest('owner-a', 'req-1')).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('getRequestAuditLogs()', () => {
    it('ném NotFoundException khi đơn không tồn tại', async () => {
      mockPrisma.shopModerationRequest.findUnique.mockResolvedValue(null);

      await expect(service.getRequestAuditLogs('req-x')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserRole } from '@prisma/client';
import { MerchantService, SHOP_CHANGE_ACTION } from './merchant.service.js';
import { MAX_MENU_ITEMS } from './dto/merchant.dto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

const mockCache = { getOrSetShops: vi.fn(), invalidateShops: vi.fn() };
const mockNotifications = { notify: vi.fn(), notifyAdmins: vi.fn() };

const mockTx = {
  coffeeShop: { update: vi.fn() },
  coffeeShopTag: { deleteMany: vi.fn(), createMany: vi.fn() },
  shopMenuItem: {
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  shopChangeLog: { create: vi.fn() },
  $executeRaw: vi.fn(),
};

const mockPrisma = {
  coffeeShop: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn() },
  coffeeShopTag: { findMany: vi.fn() },
  styleTag: { findMany: vi.fn() },
  shopMenuItem: { findUnique: vi.fn() },
  experienceReview: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
  },
  userShopInteraction: { findMany: vi.fn() },
  shopChangeLog: { findMany: vi.fn() },
  $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) =>
    cb(mockTx),
  ),
};

const OWNER = { id: 'owner-1', role: UserRole.SHOP_OWNER };
const OTHER_OWNER = { id: 'owner-2', role: UserRole.SHOP_OWNER };
const ADMIN = { id: 'admin-1', role: UserRole.ADMIN };

const baseShop = {
  id: 'shop-1',
  name: 'Nomi Coffee',
  slug: 'nomi-coffee',
  ownerId: 'owner-1',
  openTime: '07:30',
  closeTime: '22:00',
  closedDays: [],
  priceMin: 30000,
  priceMax: 70000,
  wifiPassword: 'old-pass',
  parkingInfo: null,
  hasCarParking: false,
  isPetFriendly: false,
  ownerAnnouncementMarkdown: null,
  coverImageUrl: null,
  galleryImages: [] as string[],
  temporarilyClosedUntil: null as Date | null,
  temporaryClosureNote: null as string | null,
  isOpen247: false,
  noiseLevel: 'MODERATE',
  hasAc: true,
  strengths: [] as string[],
  brewMethods: [] as string[],
  roastsInHouse: false,
  beanOriginNote: null as string | null,
};

describe('MerchantService', () => {
  let service: MerchantService;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockPrisma.coffeeShop.findUnique.mockResolvedValue({ ...baseShop });
    mockPrisma.coffeeShop.findUniqueOrThrow.mockResolvedValue({ ...baseShop });
    mockTx.coffeeShop.update.mockImplementation(({ data }) =>
      Promise.resolve({ ...baseShop, ...data }),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MerchantService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();
    service = module.get(MerchantService);
  });

  describe('quickUpdateShop()', () => {
    it('chặn chủ quán khác', async () => {
      await expect(
        service.quickUpdateShop(OTHER_OWNER, 'shop-1', { wifiPassword: 'x' }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('cho phép ADMIN sửa quán của người khác', async () => {
      await service.quickUpdateShop(ADMIN, 'shop-1', { wifiPassword: 'x' });
      expect(mockTx.coffeeShop.update).toHaveBeenCalled();
    });

    it('404 khi quán không tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null);
      await expect(
        service.quickUpdateShop(OWNER, 'shop-x', { wifiPassword: 'x' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('từ chối body rỗng và null ở trường bắt buộc', async () => {
      await expect(
        service.quickUpdateShop(OWNER, 'shop-1', {}),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.quickUpdateShop(OWNER, 'shop-1', {
          openTime: null as unknown as string,
        }),
      ).rejects.toThrow(/openTime/);
    });

    it('từ chối giá thấp nhất lớn hơn giá cao nhất (so với giá đang lưu)', async () => {
      await expect(
        service.quickUpdateShop(OWNER, 'shop-1', { priceMin: 80000 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('chỉ ghi các trường thực sự đổi, cập nhật openingHours và ghi log', async () => {
      await service.quickUpdateShop(OWNER, 'shop-1', {
        openTime: '08:00',
        wifiPassword: 'old-pass', // unchanged
        parkingInfo: 'Gửi xe trước cửa',
      });

      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'shop-1' },
          data: {
            openTime: '08:00',
            parkingInfo: 'Gửi xe trước cửa',
            openingHours: '08:00 - 22:00',
          },
        }),
      );
      expect(mockTx.shopChangeLog.create).toHaveBeenCalledWith({
        data: {
          shopId: 'shop-1',
          actorId: 'owner-1',
          action: SHOP_CHANGE_ACTION.QUICK_UPDATE,
          changes: {
            openTime: { from: '07:30', to: '08:00' },
            parkingInfo: { from: null, to: 'Gửi xe trước cửa' },
          },
        },
      });
      expect(mockCache.invalidateShops).toHaveBeenCalled();
    });

    it('cho phép xoá trống wifiPassword bằng null', async () => {
      await service.quickUpdateShop(OWNER, 'shop-1', { wifiPassword: null });
      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { wifiPassword: null } }),
      );
    });

    it('không ghi gì khi không có trường nào thay đổi', async () => {
      await service.quickUpdateShop(OWNER, 'shop-1', {
        wifiPassword: 'old-pass',
      });
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
      expect(mockPrisma.coffeeShop.findUniqueOrThrow).toHaveBeenCalled();
      expect(mockCache.invalidateShops).not.toHaveBeenCalled();
    });

    it('hồ sơ quán: lưu tiện nghi, cà phê, điểm mạnh và trả % hoàn thiện', async () => {
      const result = await service.quickUpdateShop(OWNER, 'shop-1', {
        noiseLevel: 'QUIET',
        hasAc: true, // unchanged
        brewMethods: ['POUR_OVER', 'COLD_BREW'],
        roastsInHouse: true,
        beanOriginNote: 'Arabica Cầu Đất',
        strengths: ['ROASTS_IN_HOUSE', 'QUIET_SPACE', 'FAST_WIFI'],
      } as never);

      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            noiseLevel: 'QUIET',
            brewMethods: ['POUR_OVER', 'COLD_BREW'],
            roastsInHouse: true,
            beanOriginNote: 'Arabica Cầu Đất',
            strengths: ['ROASTS_IN_HOUSE', 'QUIET_SPACE', 'FAST_WIFI'],
          },
        }),
      );
      expect(result.profileCompleteness.missing).toEqual([
        'COVER_IMAGE',
        'GALLERY',
        'STYLE_TAGS',
        'MENU',
      ]);
      expect(result.profileCompleteness.percent).toBe(43);
    });

    it('cho phép xoá trống nguồn hạt bằng null', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        ...baseShop,
        beanOriginNote: 'Cầu Đất',
      });
      await service.quickUpdateShop(OWNER, 'shop-1', { beanOriginNote: null });
      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { beanOriginNote: null } }),
      );
    });

    it('mở 24/7 thì giờ mở cửa hiển thị "Mở cửa 24/7"', async () => {
      await service.quickUpdateShop(OWNER, 'shop-1', { isOpen247: true });
      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { isOpen247: true, openingHours: 'Mở cửa 24/7' },
        }),
      );
    });

    it('đổi phong cách: thay tag theo thứ tự (tag đầu là chính) và ghi log', async () => {
      mockPrisma.coffeeShopTag.findMany.mockResolvedValue([
        { tag: { code: 'SPECIALTY' } },
      ]);
      mockPrisma.styleTag.findMany.mockResolvedValue([
        { id: 1, code: 'SPECIALTY' },
        { id: 4, code: 'WORK_STUDY' },
      ]);

      await service.quickUpdateShop(OWNER, 'shop-1', {
        tagCodes: ['WORK_STUDY', 'SPECIALTY'],
      });

      expect(mockTx.coffeeShopTag.deleteMany).toHaveBeenCalledWith({
        where: { shopId: 'shop-1' },
      });
      expect(mockTx.coffeeShopTag.createMany).toHaveBeenCalledWith({
        data: [
          { shopId: 'shop-1', tagId: 4, isPrimaryStyle: true },
          { shopId: 'shop-1', tagId: 1, isPrimaryStyle: false },
        ],
      });
      // tagCodes is not a coffee_shops column.
      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: {} }),
      );
      expect(mockTx.shopChangeLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          changes: {
            tagCodes: {
              from: ['SPECIALTY'],
              to: ['WORK_STUDY', 'SPECIALTY'],
            },
          },
        }),
      });
    });

    it('phong cách giữ nguyên thứ tự thì không ghi gì', async () => {
      mockPrisma.coffeeShopTag.findMany.mockResolvedValue([
        { tag: { code: 'SPECIALTY' } },
        { tag: { code: 'WORK_STUDY' } },
      ]);
      await service.quickUpdateShop(OWNER, 'shop-1', {
        tagCodes: ['SPECIALTY', 'WORK_STUDY'],
      });
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('mã phong cách không tồn tại thì báo 400', async () => {
      mockPrisma.coffeeShopTag.findMany.mockResolvedValue([]);
      mockPrisma.styleTag.findMany.mockResolvedValue([]);
      await expect(
        service.quickUpdateShop(OWNER, 'shop-1', { tagCodes: ['KHONG_CO'] }),
      ).rejects.toThrow(/không hợp lệ/);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('menu', () => {
    it('tạo món mới với giá trị mặc định và ghi log', async () => {
      mockTx.shopMenuItem.count.mockResolvedValue(3);
      mockTx.shopMenuItem.create.mockResolvedValue({
        id: 'item-1',
        name: 'Bạc xỉu',
      });

      await service.createMenuItem(OWNER, 'shop-1', {
        name: 'Bạc xỉu',
        category: 'COFFEE',
      });

      expect(mockTx.$executeRaw).toHaveBeenCalled(); // per-shop lock
      expect(mockTx.shopMenuItem.create).toHaveBeenCalledWith({
        data: {
          shopId: 'shop-1',
          name: 'Bạc xỉu',
          category: 'COFFEE',
          price: null,
          description: null,
          isMustTry: false,
          imageUrl: null,
        },
      });
      expect(mockTx.shopChangeLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: SHOP_CHANGE_ACTION.MENU_CREATE,
          }),
        }),
      );
      expect(mockCache.invalidateShops).toHaveBeenCalled();
    });

    it('chặn khi thực đơn đã đủ số món tối đa', async () => {
      mockTx.shopMenuItem.count.mockResolvedValue(MAX_MENU_ITEMS);
      await expect(
        service.createMenuItem(OWNER, 'shop-1', {
          name: 'X',
          category: 'OTHER',
        }),
      ).rejects.toThrow(ConflictException);
      expect(mockTx.shopMenuItem.create).not.toHaveBeenCalled();
    });

    it('404 khi sửa món thuộc quán khác', async () => {
      mockPrisma.shopMenuItem.findUnique.mockResolvedValue({
        id: 'item-1',
        shopId: 'shop-2',
        name: 'X',
      });
      await expect(
        service.updateMenuItem(OWNER, 'shop-1', 'item-1', { price: 50000 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('không cho đặt tên món thành null nhưng cho xoá giá', async () => {
      await expect(
        service.updateMenuItem(OWNER, 'shop-1', 'item-1', {
          name: null as unknown as string,
        }),
      ).rejects.toThrow(/name/);

      mockPrisma.shopMenuItem.findUnique.mockResolvedValue({
        id: 'item-1',
        shopId: 'shop-1',
        name: 'X',
      });
      mockTx.shopMenuItem.update.mockResolvedValue({ id: 'item-1', name: 'X' });
      await service.updateMenuItem(OWNER, 'shop-1', 'item-1', { price: null });
      expect(mockTx.shopMenuItem.update).toHaveBeenCalledWith({
        where: { id: 'item-1' },
        data: { price: null },
      });
    });

    it('xoá món và ghi log tên món', async () => {
      mockPrisma.shopMenuItem.findUnique.mockResolvedValue({
        id: 'item-1',
        shopId: 'shop-1',
        name: 'Bạc xỉu',
      });
      const result = await service.deleteMenuItem(OWNER, 'shop-1', 'item-1');
      expect(result).toEqual({ deleted: true, itemId: 'item-1' });
      expect(mockTx.shopMenuItem.delete).toHaveBeenCalledWith({
        where: { id: 'item-1' },
      });
      expect(mockTx.shopChangeLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: SHOP_CHANGE_ACTION.MENU_DELETE,
            changes: { itemId: 'item-1', name: 'Bạc xỉu' },
          }),
        }),
      );
    });
  });

  describe('temporary closure', () => {
    const inDays = (days: number) =>
      new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    it('từ chối thời điểm trong quá khứ hoặc quá 90 ngày', async () => {
      await expect(
        service.setTemporaryClosure(OWNER, 'shop-1', { until: inDays(-1) }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.setTemporaryClosure(OWNER, 'shop-1', { until: inDays(91) }),
      ).rejects.toThrow(BadRequestException);
    });

    it('lưu thời điểm, báo người đã lưu quán (trừ chủ quán) khi mới tạm nghỉ', async () => {
      mockPrisma.userShopInteraction.findMany.mockResolvedValue([
        { userId: 'user-1' },
        { userId: 'owner-1' },
      ]);
      const until = inDays(3);

      await service.setTemporaryClosure(OWNER, 'shop-1', {
        until,
        note: '  Sửa chữa  ',
      });

      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            temporarilyClosedUntil: new Date(until),
            temporaryClosureNote: 'Sửa chữa',
          },
        }),
      );
      expect(mockCache.invalidateShops).toHaveBeenCalled();
      expect(mockNotifications.notify).toHaveBeenCalledWith(
        ['user-1'],
        expect.objectContaining({
          type: 'SHOP_TEMPORARILY_CLOSED',
          data: { shopId: 'shop-1', slug: 'nomi-coffee' },
        }),
      );
    });

    it('không báo lại khi chỉ gia hạn một lần tạm nghỉ đang diễn ra', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        ...baseShop,
        temporarilyClosedUntil: new Date(inDays(1)),
      });
      await service.setTemporaryClosure(OWNER, 'shop-1', { until: inDays(5) });
      expect(mockNotifications.notify).not.toHaveBeenCalled();
    });

    it('mở lại quán: xoá thời điểm và ghi log REOPEN', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        ...baseShop,
        temporarilyClosedUntil: new Date(inDays(1)),
        temporaryClosureNote: 'Nghỉ lễ',
      });
      await service.clearTemporaryClosure(OWNER, 'shop-1');
      expect(mockTx.coffeeShop.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { temporarilyClosedUntil: null, temporaryClosureNote: null },
        }),
      );
      expect(mockTx.shopChangeLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: SHOP_CHANGE_ACTION.REOPEN }),
        }),
      );
    });

    it('mở lại khi quán không tạm nghỉ thì không ghi gì', async () => {
      await service.clearTemporaryClosure(OWNER, 'shop-1');
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('review replies', () => {
    const review = {
      id: 'review-1',
      userId: 'user-1',
      shopId: 'shop-1',
      status: 'PUBLISHED',
      ownerReply: null as string | null,
      shop: { name: 'Nomi Coffee', slug: 'nomi-coffee', ownerId: 'owner-1' },
    };

    it('chặn phản hồi đánh giá của quán khác', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(review);
      await expect(
        service.replyToReview(OTHER_OWNER, 'review-1', { content: 'Cảm ơn' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('không phản hồi đánh giá đang bị ẩn', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue({
        ...review,
        status: 'HIDDEN',
      });
      await expect(
        service.replyToReview(OWNER, 'review-1', { content: 'Cảm ơn' }),
      ).rejects.toThrow(ConflictException);
    });

    it('lần phản hồi đầu tiên báo cho tác giả, sửa phản hồi thì không', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(review);
      await service.replyToReview(OWNER, 'review-1', {
        content: 'Cảm ơn bạn!',
      });

      expect(mockPrisma.experienceReview.update).toHaveBeenCalledWith({
        where: { id: 'review-1' },
        data: { ownerReply: 'Cảm ơn bạn!', ownerReplyAt: expect.any(Date) },
      });
      expect(mockCache.invalidateShops).toHaveBeenCalled();
      expect(mockNotifications.notify).toHaveBeenCalledWith(
        ['user-1'],
        expect.objectContaining({
          type: 'REVIEW_OWNER_REPLY',
          data: { reviewId: 'review-1', shopId: 'shop-1', slug: 'nomi-coffee' },
        }),
      );

      mockNotifications.notify.mockClear();
      mockPrisma.experienceReview.findUnique.mockResolvedValue({
        ...review,
        ownerReply: 'Cảm ơn bạn!',
      });
      await service.replyToReview(OWNER, 'review-1', { content: 'Sửa lại' });
      expect(mockNotifications.notify).not.toHaveBeenCalled();
    });

    it('lọc đánh giá chưa phản hồi và trả về số lượng còn chờ', async () => {
      mockPrisma.experienceReview.findMany.mockResolvedValue([
        { id: 'review-1' },
      ]);
      mockPrisma.experienceReview.count.mockResolvedValue(4);

      const result = await service.listShopReviews(OWNER, 'shop-1', {
        unreplied: true,
        limit: 10,
      });

      expect(mockPrisma.experienceReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { shopId: 'shop-1', status: 'PUBLISHED', ownerReply: null },
        }),
      );
      expect(result).toEqual({
        items: [{ id: 'review-1' }],
        nextCursor: null,
        unrepliedCount: 4,
      });
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  REVIEW_AUTO_HIDE_REPORTS,
  ReviewsService,
} from './reviews.service.js';
import { computeShopScores } from './review-scoring.js';
import { UserRole } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
const mockCache = {
  getOrSetShops: vi.fn((_key: string, _ttl: number, loader: () => Promise<unknown>) => loader()),
  invalidateShops: vi.fn(),
};
import { NotificationsService } from '../notifications/notifications.service.js';

const mockNotifications = { notify: vi.fn(), notifyAdmins: vi.fn() };

const mockTx = {
  experienceReview: {
    create: vi.fn(),
    aggregate: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  reviewReport: {
    findUnique: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
    deleteMany: vi.fn(),
  },
  coffeeShop: { update: vi.fn() },
  $queryRaw: vi.fn(),
};

const mockShop = {
  id: 'shop-1',
  status: 'PUBLISHED',
  ownerId: 'owner-1',
  editorialDrinkScore: 8.0,
  editorialServiceScore: 7.5,
  editorialSpaceScore: 8.5,
};

const mockPrisma = {
  coffeeShop: { findUnique: vi.fn() },
  experienceReview: { findUnique: vi.fn(), findMany: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
};

describe('ReviewsService', () => {
  let service: ReviewsService;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockTx.experienceReview.findFirst.mockResolvedValue(null);
    // lockShopForScoring: SELECT editorial scores ... FOR UPDATE
    mockTx.$queryRaw.mockResolvedValue([{ drink: 8.0, service: 7.5, space: 8.5 }]);
    mockTx.experienceReview.aggregate.mockResolvedValue({
      _avg: { drinkRating: 9, serviceRating: 8, spaceRating: 7 },
      _count: { id: 1 },
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
  });

  describe('createExperienceReview()', () => {
    const dto = {
      drinkRating: 9,
      serviceRating: 8,
      spaceRating: 7,
      reviewMarkdown: '## Quán xuất sắc!\nCà phê rất ngon.',
      orderedItems: ['Pour Over Ethiopia'],
      visitPurpose: 'WORK_STUDY',
    };

    it('ném NotFoundException khi shopId không tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null);

      await expect(
        service.createExperienceReview('user-1', 'bad-shop-id', dto)
      ).rejects.toThrow(NotFoundException);
    });

    it('ném NotFoundException khi quán chưa PUBLISHED', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        ...mockShop,
        status: 'PENDING_REVIEW',
      });

      await expect(
        service.createExperienceReview('user-1', 'shop-1', dto),
      ).rejects.toThrow(NotFoundException);
    });

    it('ném ForbiddenException khi chủ quán tự đánh giá quán của mình', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(mockShop);

      await expect(
        service.createExperienceReview('owner-1', 'shop-1', dto),
      ).rejects.toThrow(ForbiddenException);
    });

    it('ném ConflictException khi user đã đánh giá quán trong 24 giờ qua', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(mockShop);
      mockTx.experienceReview.findFirst.mockResolvedValue({ id: 'review-0' });

      await expect(
        service.createExperienceReview('user-1', 'shop-1', dto),
      ).rejects.toThrow(ConflictException);
      expect(mockTx.experienceReview.create).not.toHaveBeenCalled();
    });

    it('tạo review thành công, isVerifiedVisit = false khi không gửi tọa độ', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(mockShop);
      mockTx.experienceReview.create.mockResolvedValue({ id: 'review-1', isVerifiedVisit: false });
      mockTx.experienceReview.aggregate.mockResolvedValue({
        _avg: { drinkRating: 9, serviceRating: 8, spaceRating: 7 },
        _count: { id: 1 },
      });
      mockTx.coffeeShop.update.mockResolvedValue({});

      const result = await service.createExperienceReview('user-1', 'shop-1', dto);

      expect(result.updatedShopMetrics.isVerifiedVisit).toBe(false);
      expect(result.review.id).toBe('review-1');
      expect(mockTx.experienceReview.create).toHaveBeenCalledOnce();
    });

    it('xác thực "Verified Visit" khi user trong bán kính 150m', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(mockShop);
      // PostGIS confirms the location is within range.
      mockPrisma.$queryRaw.mockResolvedValue([{ within_range: true }]);
      mockTx.experienceReview.create.mockResolvedValue({ id: 'review-2', isVerifiedVisit: true });
      mockTx.experienceReview.aggregate.mockResolvedValue({
        _avg: { drinkRating: 9, serviceRating: 8, spaceRating: 7 },
        _count: { id: 2 },
      });
      mockTx.coffeeShop.update.mockResolvedValue({});

      const result = await service.createExperienceReview('user-1', 'shop-1', {
        ...dto,
        userLat: 21.0285,
        userLng: 105.8504,
      });

      expect(result.updatedShopMetrics.isVerifiedVisit).toBe(true);
      expect(mockPrisma.$queryRaw).toHaveBeenCalledOnce();
    });

    it('isVerifiedVisit = false khi user ngoài bán kính 150m', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(mockShop);
      mockPrisma.$queryRaw.mockResolvedValue([{ within_range: false }]);
      mockTx.experienceReview.create.mockResolvedValue({ id: 'review-3', isVerifiedVisit: false });
      mockTx.experienceReview.aggregate.mockResolvedValue({
        _avg: { drinkRating: 8, serviceRating: 7, spaceRating: 8 },
        _count: { id: 1 },
      });
      mockTx.coffeeShop.update.mockResolvedValue({});

      const result = await service.createExperienceReview('user-1', 'shop-1', {
        ...dto,
        userLat: 21.9999, // Far from the shop.
        userLng: 105.9999,
      });

      expect(result.updatedShopMetrics.isVerifiedVisit).toBe(false);
    });

    it('tính toán overallExperienceScore đúng công thức (60% admin + 40% community)', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(mockShop);
      mockTx.experienceReview.create.mockResolvedValue({ id: 'review-4' });
      mockTx.experienceReview.aggregate.mockResolvedValue({
        _avg: { drinkRating: 9, serviceRating: 8, spaceRating: 7 },
        _count: { id: 5 },
      });

      let capturedUpdateData: Record<string, unknown> = {};
      mockTx.coffeeShop.update.mockImplementation(({ data }: { data: Record<string, unknown> }) => {
        capturedUpdateData = data;
        return Promise.resolve({});
      });

      await service.createExperienceReview('user-1', 'shop-1', dto);

      // Allow for rounding to one decimal place.
      expect(capturedUpdateData.overallExperienceScore as number).toBeCloseTo(8.1, 0);
      expect(capturedUpdateData.totalReviewsCount).toBe(5);
    });
  });

  describe('computeShopScores()', () => {
    it('dùng nguyên điểm biên tập khi quán chưa có review nào', () => {
      const scores = computeShopScores(
        { drink: 8, service: 7.5, space: 8.5 },
        { drinkAvg: null, serviceAvg: null, spaceAvg: null, count: 0 },
      );
      // 8*0.45 + 7.5*0.35 + 8.5*0.2 = 7.925
      expect(scores.overallExperienceScore).toBe(7.9);
      expect(scores.totalReviewsCount).toBe(0);
    });
  });

  describe('listShopReviews()', () => {
    it('trả nextCursor khi còn trang sau', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({ status: 'PUBLISHED' });
      mockPrisma.experienceReview.findMany.mockResolvedValue([
        { id: 'r1' },
        { id: 'r2' },
        { id: 'r3' },
      ]);

      const page = await service.listShopReviews('shop-1', { limit: 2 });

      expect(page.items.map((r) => r.id)).toEqual(['r1', 'r2']);
      expect(page.nextCursor).toBe('r2');
      expect(mockPrisma.experienceReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 3,
          where: { shopId: 'shop-1', status: 'PUBLISHED' },
        }),
      );
    });
  });

  describe('updateMyReview()', () => {
    const ownReview = {
      id: 'review-1',
      userId: 'user-1',
      shopId: 'shop-1',
      status: 'PUBLISHED',
    };

    it('ném BadRequestException khi body rỗng', async () => {
      await expect(service.updateMyReview('user-1', 'review-1', {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('ném ForbiddenException khi sửa review của người khác', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(ownReview);

      await expect(
        service.updateMyReview('user-2', 'review-1', { drinkRating: 5 }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('ném ConflictException khi review đang bị ẩn', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue({
        ...ownReview,
        status: 'HIDDEN',
      });

      await expect(
        service.updateMyReview('user-1', 'review-1', { drinkRating: 5 }),
      ).rejects.toThrow(ConflictException);
    });

    it('cập nhật review, đánh dấu updatedAt và tính lại điểm quán', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(ownReview);
      mockTx.experienceReview.update.mockResolvedValue({ id: 'review-1' });

      const result = await service.updateMyReview('user-1', 'review-1', {
        drinkRating: 5,
      });

      expect(mockTx.experienceReview.update).toHaveBeenCalledWith({
        where: { id: 'review-1' },
        data: { drinkRating: 5, updatedAt: expect.any(Date) },
      });
      expect(mockTx.coffeeShop.update).toHaveBeenCalledOnce();
      expect(result.updatedShopMetrics.totalReviewsCount).toBe(1);
    });
  });

  describe('deleteReview()', () => {
    const review = { id: 'review-1', userId: 'user-1', shopId: 'shop-1', status: 'PUBLISHED' };

    it('ném ForbiddenException khi user khác xoá', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(review);

      await expect(
        service.deleteReview('user-2', UserRole.USER, 'review-1'),
      ).rejects.toThrow(ForbiddenException);
      expect(mockTx.experienceReview.delete).not.toHaveBeenCalled();
    });

    it('ADMIN xoá được review bất kỳ và điểm quán được tính lại', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(review);

      const result = await service.deleteReview('admin-1', UserRole.ADMIN, 'review-1');

      expect(result.deleted).toBe(true);
      expect(mockTx.experienceReview.delete).toHaveBeenCalledWith({
        where: { id: 'review-1' },
      });
      expect(mockTx.coffeeShop.update).toHaveBeenCalledOnce();
    });
  });

  describe('reportReview()', () => {
    const review = { id: 'review-1', userId: 'author-1', shopId: 'shop-1', status: 'PUBLISHED' };

    it('ném ForbiddenException khi tự báo cáo review của mình', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(review);

      await expect(
        service.reportReview('author-1', 'review-1', { reason: 'spam' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('ném ConflictException khi đã báo cáo trước đó', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(review);
      mockTx.reviewReport.findUnique.mockResolvedValue({ id: 'report-0' });

      await expect(
        service.reportReview('user-1', 'review-1', { reason: 'spam' }),
      ).rejects.toThrow(ConflictException);
    });

    it(`tự ẩn review khi đủ ${REVIEW_AUTO_HIDE_REPORTS} báo cáo`, async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue(review);
      mockTx.reviewReport.findUnique.mockResolvedValue(null);
      mockTx.reviewReport.count.mockResolvedValue(REVIEW_AUTO_HIDE_REPORTS);

      const result = await service.reportReview('user-1', 'review-1', {
        reason: 'spam',
      });

      expect(result.autoHidden).toBe(true);
      expect(mockNotifications.notify).toHaveBeenCalledWith(
        ['author-1'],
        expect.objectContaining({ type: 'REVIEW_HIDDEN' }),
      );
      expect(mockTx.experienceReview.update).toHaveBeenCalledWith({
        where: { id: 'review-1' },
        data: { status: 'HIDDEN' },
      });
      expect(mockTx.coffeeShop.update).toHaveBeenCalledOnce();
    });
  });

  describe('adminSetReviewStatus()', () => {
    it('khôi phục review thì xoá các báo cáo cũ', async () => {
      mockPrisma.experienceReview.findUnique.mockResolvedValue({
        id: 'review-1',
        userId: 'author-1',
        shopId: 'shop-1',
        status: 'HIDDEN',
      });
      mockTx.experienceReview.update.mockResolvedValue({ id: 'review-1', status: 'PUBLISHED' });

      const result = await service.adminSetReviewStatus('review-1', {
        status: 'PUBLISHED',
      });

      expect(mockTx.reviewReport.deleteMany).toHaveBeenCalledWith({
        where: { reviewId: 'review-1' },
      });
      expect(result.review.status).toBe('PUBLISHED');
    });
  });
});

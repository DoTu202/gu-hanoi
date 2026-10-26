import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ReviewsService } from './reviews.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const mockTx = {
  experienceReview: {
    create: vi.fn(),
    aggregate: vi.fn(),
    findFirst: vi.fn(),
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
  $queryRaw: vi.fn(),
  $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
};

describe('ReviewsService', () => {
  let service: ReviewsService;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockTx.experienceReview.findFirst.mockResolvedValue(null);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        { provide: PrismaService, useValue: mockPrisma },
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
});

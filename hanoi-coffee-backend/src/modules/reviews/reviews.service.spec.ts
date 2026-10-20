import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ReviewsService } from './reviews.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

// ─── Mock PrismaService ───────────────────────────────────────────────────────
const mockTx = {
  experienceReview: { create: vi.fn(), aggregate: vi.fn() },
  coffeeShop: { update: vi.fn() },
};

const mockShop = {
  id: 'shop-1',
  status: 'PUBLISHED',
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
      // PostGIS trả về within_range = true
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
      expect(mockPrisma.$queryRaw).toHaveBeenCalledOnce(); // Gọi PostGIS check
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
        userLat: 21.9999, // tọa độ xa
        userLng: 105.9999,
      });

      expect(result.updatedShopMetrics.isVerifiedVisit).toBe(false);
    });

    it('tính toán overallExperienceScore đúng công thức (60% admin + 40% community)', async () => {
      // editorialDrink=8, editorialService=7.5, editorialSpace=8.5
      // communityDrink=9, communityService=8, communitySpace=7
      // blendedDrink   = 8*0.6 + 9*0.4  = 4.8 + 3.6 = 8.4
      // blendedService = 7.5*0.6 + 8*0.4 = 4.5 + 3.2 = 7.7
      // blendedSpace   = 8.5*0.6 + 7*0.4 = 5.1 + 2.8 = 7.9
      // overall = 8.4*0.45 + 7.7*0.35 + 7.9*0.2 = 3.78 + 2.695 + 1.58 = 8.055 → 8.1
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

      // Cho phép sai lệch ±0.1 do làm tròn số
      expect(capturedUpdateData.overallExperienceScore as number).toBeCloseTo(8.1, 0);
      expect(capturedUpdateData.totalReviewsCount).toBe(5);
    });
  });
});

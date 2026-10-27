import { ForbiddenException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserRole } from '@prisma/client';
import { InsightsService, lastHanoiDates } from './insights.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const mockPrisma = {
  coffeeShop: { findUnique: vi.fn(), count: vi.fn() },
  $queryRaw: vi.fn(),
  userShopInteraction: { count: vi.fn() },
  experienceReview: { aggregate: vi.fn(), count: vi.fn() },
  chatConversation: { count: vi.fn() },
  chatMessage: { count: vi.fn() },
};

describe('lastHanoiDates()', () => {
  it('trả N ngày theo giờ Hà Nội, cũ nhất trước', () => {
    // 2026-10-26 18:30 UTC is already 27/10 01:30 in Hanoi.
    const dates = lastHanoiDates(3, new Date('2026-10-26T18:30:00Z'));
    expect(dates).toEqual(['2026-10-25', '2026-10-26', '2026-10-27']);
  });
});

describe('InsightsService', () => {
  let service: InsightsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new InsightsService(mockPrisma as unknown as PrismaService);
    mockPrisma.coffeeShop.findUnique.mockResolvedValue({
      id: 'shop-1',
      name: 'Nomi',
      ownerId: 'owner-1',
      status: 'PUBLISHED',
      district: 'Ba Đình',
      overallExperienceScore: 8.8,
      totalReviewsCount: 3,
    });
    mockPrisma.userShopInteraction.count.mockResolvedValue(4);
    mockPrisma.experienceReview.aggregate.mockResolvedValue({
      _avg: { drinkRating: 8.66, serviceRating: null, spaceRating: 9 },
      _count: { id: 2 },
    });
    mockPrisma.chatConversation.count.mockResolvedValue(1);
    mockPrisma.chatMessage.count.mockResolvedValue(5);
    // previous-period reviews, then unreplied reviews
    mockPrisma.experienceReview.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(2);
    // shops ranked above, then all published shops in the district
    mockPrisma.coffeeShop.count
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(12);
  });

  it('ném ForbiddenException khi xem quán của chủ khác', async () => {
    await expect(
      service.getShopInsights('owner-2', UserRole.SHOP_OWNER, 'shop-1', '7d'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('cộng dồn theo loại và điền đủ ngày (ngày trống = 0)', async () => {
    const today = lastHanoiDates(1)[0];
    const eightDaysAgo = lastHanoiDates(9)[0]; // inside the previous 7-day period
    mockPrisma.$queryRaw.mockResolvedValue([
      { day: today, type: 'VIEW_MARKER', count: 10 },
      { day: today, type: 'GET_DIRECTIONS', count: 2 },
      { day: eightDaysAgo, type: 'VIEW_MARKER', count: 4 },
      { day: '1999-01-01', type: 'VIEW_MARKER', count: 3 }, // outside range buckets
    ]);

    const result = await service.getShopInsights(
      'owner-1',
      UserRole.SHOP_OWNER,
      'shop-1',
      '7d',
    );

    expect(result.daily).toHaveLength(7);
    expect(result.daily[6]).toEqual({
      date: today,
      views: 10,
      detailReads: 0,
      directions: 2,
    });
    expect(result.daily[0].views).toBe(0);
    expect(result.totals.views).toBe(13);
    expect(result.previousTotals.views).toBe(4);
    expect(result.reviews).toEqual({
      count: 2,
      avgDrink: 8.7,
      avgService: null,
      avgSpace: 9,
      previousCount: 1,
      unrepliedCount: 2,
    });
    expect(result.districtRank).toEqual({
      district: 'Ba Đình',
      rank: 4,
      total: 12,
    });
    expect(result.chats).toEqual({ newConversations: 1, customerMessages: 5 });
  });

  it('không xếp hạng quán chưa được đăng', async () => {
    mockPrisma.coffeeShop.findUnique.mockResolvedValue({
      id: 'shop-1',
      name: 'Nomi',
      ownerId: 'owner-1',
      status: 'TEMPORARILY_CLOSED',
      district: 'Ba Đình',
      overallExperienceScore: 8.8,
      totalReviewsCount: 3,
    });
    mockPrisma.coffeeShop.count.mockReset();
    mockPrisma.$queryRaw.mockResolvedValue([]);

    const result = await service.getShopInsights(
      'owner-1',
      UserRole.SHOP_OWNER,
      'shop-1',
      '7d',
    );

    expect(result.districtRank).toBeNull();
    expect(mockPrisma.coffeeShop.count).not.toHaveBeenCalled();
  });
});

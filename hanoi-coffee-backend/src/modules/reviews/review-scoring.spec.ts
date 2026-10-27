import { NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import {
  computeShopScores,
  lockShopForScoring,
  recalculateShopScores,
} from './review-scoring.js';

const editorial = { drink: 8, service: 7, space: 9 };

describe('computeShopScores', () => {
  it('chưa có đánh giá thì điểm tổng chỉ dựa trên điểm biên tập', () => {
    const scores = computeShopScores(
      { drink: 8, service: 6, space: 10 },
      {
        drinkAvg: null,
        serviceAvg: null,
        spaceAvg: null,
        count: 0,
      },
    );
    // 8*0.45 + 6*0.35 + 10*0.2 = 7.7
    expect(scores).toEqual({
      communityDrinkAvg: 0,
      communityServiceAvg: 0,
      communitySpaceAvg: 0,
      totalReviewsCount: 0,
      overallExperienceScore: 7.7,
    });
  });

  it('trộn 60% biên tập / 40% cộng đồng rồi trọng số 45/35/20', () => {
    const scores = computeShopScores(editorial, {
      drinkAvg: 10,
      serviceAvg: 5,
      spaceAvg: 6,
      count: 4,
    });
    // drink 8.8, service 6.2, space 7.8 → 3.96 + 2.17 + 1.56 = 7.69
    expect(scores.overallExperienceScore).toBe(7.7);
    expect(scores.totalReviewsCount).toBe(4);
  });

  it('làm tròn trung bình cộng đồng về 1 chữ số', () => {
    const scores = computeShopScores(editorial, {
      drinkAvg: 8.666,
      serviceAvg: 7.333,
      spaceAvg: 9.05,
      count: 3,
    });
    expect(scores).toMatchObject({
      communityDrinkAvg: 8.7,
      communityServiceAvg: 7.3,
      communitySpaceAvg: 9.1,
    });
  });
});

describe('lockShopForScoring', () => {
  it('trả về điểm biên tập của quán đã khoá', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([editorial]) };
    await expect(
      lockShopForScoring(tx as unknown as Prisma.TransactionClient, 'shop-1'),
    ).resolves.toEqual(editorial);
  });

  it('quán không tồn tại → 404', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([]) };
    await expect(
      lockShopForScoring(tx as unknown as Prisma.TransactionClient, 'missing'),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('recalculateShopScores', () => {
  it('chỉ tính đánh giá PUBLISHED và lưu điểm mới vào quán', async () => {
    const tx = {
      experienceReview: {
        aggregate: vi.fn().mockResolvedValue({
          _avg: { drinkRating: 10, serviceRating: 5, spaceRating: 6 },
          _count: { id: 4 },
        }),
      },
      coffeeShop: { update: vi.fn() },
    };

    const result = await recalculateShopScores(
      tx as unknown as Prisma.TransactionClient,
      'shop-1',
      editorial,
    );

    expect(tx.experienceReview.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { shopId: 'shop-1', status: 'PUBLISHED' },
      }),
    );
    expect(tx.coffeeShop.update).toHaveBeenCalledWith({
      where: { id: 'shop-1' },
      data: expect.objectContaining({
        overallExperienceScore: 7.7,
        totalReviewsCount: 4,
      }),
    });
    expect(result).toEqual({
      totalReviewsCount: 4,
      overallExperienceScore: 7.7,
    });
  });
});

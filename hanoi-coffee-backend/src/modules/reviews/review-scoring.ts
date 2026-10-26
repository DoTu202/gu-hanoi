import { NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export const REVIEW_STATUS = {
  PUBLISHED: 'PUBLISHED',
  HIDDEN: 'HIDDEN',
} as const;
export type ReviewStatus = (typeof REVIEW_STATUS)[keyof typeof REVIEW_STATUS];

export interface EditorialScores {
  drink: number;
  service: number;
  space: number;
}

export interface CommunityAggregates {
  drinkAvg: number | null;
  serviceAvg: number | null;
  spaceAvg: number | null;
  count: number;
}

const round1 = (value: number) => Number(value.toFixed(1));

// Blend editorial scores (60%) with community averages (40%), then weight
// drinks 45%, service 35%, space 20%. With no published reviews the overall
// score is the editorial score alone (blending in zeros would sink the shop).
export function computeShopScores(
  editorial: EditorialScores,
  community: CommunityAggregates,
) {
  const communityDrinkAvg = round1(community.drinkAvg ?? 0);
  const communityServiceAvg = round1(community.serviceAvg ?? 0);
  const communitySpaceAvg = round1(community.spaceAvg ?? 0);
  const blend = (editorialScore: number, communityAvg: number) =>
    community.count > 0
      ? editorialScore * 0.6 + communityAvg * 0.4
      : editorialScore;

  const overallExperienceScore = round1(
    blend(editorial.drink, communityDrinkAvg) * 0.45 +
      blend(editorial.service, communityServiceAvg) * 0.35 +
      blend(editorial.space, communitySpaceAvg) * 0.2,
  );

  return {
    communityDrinkAvg,
    communityServiceAvg,
    communitySpaceAvg,
    totalReviewsCount: community.count,
    overallExperienceScore,
  };
}

// Locks the shop row for the rest of the transaction so concurrent review
// writes recalculate one after another, and returns its editorial scores.
export async function lockShopForScoring(
  tx: Prisma.TransactionClient,
  shopId: string,
): Promise<EditorialScores> {
  const rows = await tx.$queryRaw<EditorialScores[]>`
    SELECT editorial_drink_score AS drink,
           editorial_service_score AS service,
           editorial_space_score AS space
    FROM coffee_shops
    WHERE id = ${shopId}::uuid
    FOR UPDATE
  `;
  if (!rows?.[0]) {
    throw new NotFoundException('Không tìm thấy quán cà phê.');
  }
  return rows[0];
}

// Recomputes community averages from PUBLISHED reviews and saves them on the shop.
export async function recalculateShopScores(
  tx: Prisma.TransactionClient,
  shopId: string,
  editorial: EditorialScores,
) {
  const aggregates = await tx.experienceReview.aggregate({
    where: { shopId, status: REVIEW_STATUS.PUBLISHED },
    _avg: { drinkRating: true, serviceRating: true, spaceRating: true },
    _count: { id: true },
  });

  const scores = computeShopScores(editorial, {
    drinkAvg: aggregates._avg.drinkRating,
    serviceAvg: aggregates._avg.serviceRating,
    spaceAvg: aggregates._avg.spaceRating,
    count: aggregates._count.id,
  });

  await tx.coffeeShop.update({ where: { id: shopId }, data: scores });

  return {
    totalReviewsCount: scores.totalReviewsCount,
    overallExperienceScore: scores.overallExperienceScore,
  };
}

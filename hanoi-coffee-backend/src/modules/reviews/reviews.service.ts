import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async createExperienceReview(
    userId: string,
    shopId: string,
    dto: CreateReviewDto,
  ) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê cần đánh giá.');
    }

    // Verify the visit location is within 150 meters of the shop.
    let isVerifiedVisit = false;
    if (dto.userLat !== undefined && dto.userLng !== undefined) {
      const checkResult = await this.prisma.$queryRaw<
        { within_range: boolean }[]
      >`
        SELECT ST_DWithin(
          location,
          ST_SetSRID(ST_MakePoint(${dto.userLng}, ${dto.userLat}), 4326)::geography,
          150
        ) AS within_range
        FROM coffee_shops
        WHERE id = ${shopId}::uuid;
      `;
      isVerifiedVisit = Boolean(checkResult[0]?.within_range);
    }

    // Save the review and recalculate shop scores in one transaction.
    return this.prisma.$transaction(async (tx) => {
      const review = await tx.experienceReview.create({
        data: {
          shopId,
          userId,
          drinkRating: dto.drinkRating,
          serviceRating: dto.serviceRating,
          spaceRating: dto.spaceRating,
          orderedItems: dto.orderedItems || [],
          visitPurpose: dto.visitPurpose,
          reviewMarkdown: dto.reviewMarkdown,
          isVerifiedVisit,
        },
      });

      const aggregates = await tx.experienceReview.aggregate({
        where: { shopId, status: 'PUBLISHED' },
        _avg: {
          drinkRating: true,
          serviceRating: true,
          spaceRating: true,
        },
        _count: { id: true },
      });

      const commDrink = Number((aggregates._avg.drinkRating ?? 0).toFixed(1));
      const commService = Number(
        (aggregates._avg.serviceRating ?? 0).toFixed(1),
      );
      const commSpace = Number((aggregates._avg.spaceRating ?? 0).toFixed(1));
      const totalCount = aggregates._count.id;

      // Blend editorial scores (60%) with community averages (40%).
      const blendedDrink = shop.editorialDrinkScore * 0.6 + commDrink * 0.4;
      const blendedService =
        shop.editorialServiceScore * 0.6 + commService * 0.4;
      const blendedSpace = shop.editorialSpaceScore * 0.6 + commSpace * 0.4;

      const newOverallScore = Number(
        (
          blendedDrink * 0.45 +
          blendedService * 0.35 +
          blendedSpace * 0.2
        ).toFixed(1),
      );

      await tx.coffeeShop.update({
        where: { id: shopId },
        data: {
          communityDrinkAvg: commDrink,
          communityServiceAvg: commService,
          communitySpaceAvg: commSpace,
          totalReviewsCount: totalCount,
          overallExperienceScore: newOverallScore,
        },
      });

      return {
        review,
        updatedShopMetrics: {
          totalReviewsCount: totalCount,
          overallExperienceScore: newOverallScore,
          isVerifiedVisit,
        },
      };
    });
  }
}

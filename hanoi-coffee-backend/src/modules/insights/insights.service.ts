import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ShopStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { InsightsRange } from './dto/insights.dto.js';

const RANGE_DAYS: Record<InsightsRange, number> = { '7d': 7, '30d': 30 };
const HANOI_TZ = 'Asia/Ho_Chi_Minh';
const HANOI_OFFSET = '+07:00'; // Vietnam has no daylight saving time.

const TRACKED_TYPES = [
  'VIEW_MARKER',
  'READ_MARKDOWN',
  'GET_DIRECTIONS',
  'SHARE',
  'BOOKMARK',
] as const;
type TrackedType = (typeof TRACKED_TYPES)[number];

// The last `days` calendar dates in Hanoi, oldest first, as YYYY-MM-DD.
export function lastHanoiDates(days: number, now = new Date()): string[] {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone: HANOI_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const today = format.format(now);
  const todayMidnight = new Date(`${today}T00:00:00${HANOI_OFFSET}`);
  return Array.from({ length: days }, (_, i) =>
    format.format(
      new Date(todayMidnight.getTime() - (days - 1 - i) * 24 * 60 * 60 * 1000),
    ),
  );
}

@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async getShopInsights(
    userId: string,
    role: UserRole,
    shopId: string,
    range: InsightsRange,
  ) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
      select: {
        id: true,
        name: true,
        ownerId: true,
        status: true,
        district: true,
        overallExperienceScore: true,
        totalReviewsCount: true,
      },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê.');
    }
    if (role !== UserRole.ADMIN && shop.ownerId !== userId) {
      throw new ForbiddenException('Bạn chỉ xem được thống kê quán của mình.');
    }

    // The range plus the same number of days before it, for the comparison.
    const days = RANGE_DAYS[range];
    const allDates = lastHanoiDates(days * 2);
    const previousDates = new Set(allDates.slice(0, days));
    const dates = allDates.slice(days);
    const from = new Date(`${dates[0]}T00:00:00${HANOI_OFFSET}`);
    const previousFrom = new Date(`${allDates[0]}T00:00:00${HANOI_OFFSET}`);
    const isPublished = shop.status === ShopStatus.PUBLISHED;

    const [
      dailyRows,
      activeBookmarks,
      reviews,
      previousReviewCount,
      unrepliedCount,
      newConversations,
      customerMessages,
      shopsAhead,
      districtShops,
    ] = await Promise.all([
      this.prisma.$queryRaw<{ day: string; type: string; count: number }[]>`
          SELECT to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS day,
                 interaction_type AS type,
                 COUNT(*)::int AS count
          FROM user_shop_interactions
          WHERE shop_id = ${shopId}::uuid AND created_at >= ${previousFrom}
          GROUP BY 1, 2
        `,
      this.prisma.userShopInteraction.count({
        where: { shopId, interactionType: 'BOOKMARK' },
      }),
      this.prisma.experienceReview.aggregate({
        where: { shopId, status: 'PUBLISHED', createdAt: { gte: from } },
        _avg: { drinkRating: true, serviceRating: true, spaceRating: true },
        _count: { id: true },
      }),
      this.prisma.experienceReview.count({
        where: {
          shopId,
          status: 'PUBLISHED',
          createdAt: { gte: previousFrom, lt: from },
        },
      }),
      this.prisma.experienceReview.count({
        where: { shopId, status: 'PUBLISHED', ownerReply: null },
      }),
      this.prisma.chatConversation.count({
        where: { shopId, createdAt: { gte: from } },
      }),
      this.prisma.chatMessage.count({
        where: {
          conversation: { shopId },
          senderRole: 'USER',
          createdAt: { gte: from },
        },
      }),
      isPublished
        ? this.prisma.coffeeShop.count({
            where: {
              status: ShopStatus.PUBLISHED,
              district: shop.district,
              overallExperienceScore: { gt: shop.overallExperienceScore },
            },
          })
        : 0,
      isPublished
        ? this.prisma.coffeeShop.count({
            where: { status: ShopStatus.PUBLISHED, district: shop.district },
          })
        : 0,
    ]);

    const emptyCounts = (): Record<TrackedType, number> =>
      Object.fromEntries(TRACKED_TYPES.map((t) => [t, 0])) as Record<
        TrackedType,
        number
      >;
    const totals = emptyCounts();
    const previous = emptyCounts();
    const byDay = new Map(dates.map((d) => [d, emptyCounts()]));
    for (const row of dailyRows) {
      if (!(TRACKED_TYPES as readonly string[]).includes(row.type)) continue;
      const type = row.type as TrackedType;
      if (previousDates.has(row.day)) {
        previous[type] += row.count;
        continue;
      }
      totals[type] += row.count;
      const day = byDay.get(row.day);
      if (day) day[type] += row.count;
    }
    const toTotals = (counts: Record<TrackedType, number>) => ({
      views: counts.VIEW_MARKER,
      detailReads: counts.READ_MARKDOWN,
      directions: counts.GET_DIRECTIONS,
      shares: counts.SHARE,
      newBookmarks: counts.BOOKMARK,
    });

    const round1 = (v: number | null) =>
      v === null ? null : Math.round(v * 10) / 10;
    return {
      shopId: shop.id,
      shopName: shop.name,
      range,
      from,
      totals: toTotals(totals),
      // Same metrics for the period of equal length just before `from`.
      previousTotals: toTotals(previous),
      activeBookmarks,
      daily: dates.map((date) => {
        const day = byDay.get(date)!;
        return {
          date,
          views: day.VIEW_MARKER,
          detailReads: day.READ_MARKDOWN,
          directions: day.GET_DIRECTIONS,
        };
      }),
      reviews: {
        count: reviews._count.id,
        avgDrink: round1(reviews._avg.drinkRating),
        avgService: round1(reviews._avg.serviceRating),
        avgSpace: round1(reviews._avg.spaceRating),
        previousCount: previousReviewCount,
        // All published reviews still waiting for an owner reply, not just this range.
        unrepliedCount,
      },
      chats: { newConversations, customerMessages },
      score: {
        overallExperienceScore: shop.overallExperienceScore,
        totalReviewsCount: shop.totalReviewsCount,
      },
      // Position by overall score among published shops in the same district
      // (ties share a rank); null while the shop itself is not published.
      districtRank: isPublished
        ? {
            district: shop.district,
            rank: shopsAhead + 1,
            total: districtShops,
          }
        : null,
    };
  }
}

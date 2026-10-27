import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
import {
  AdminReportedReviewsQueryDto,
  AdminUpdateReviewStatusDto,
  CreateReviewDto,
  ReportReviewDto,
  UpdateReviewDto,
} from './dto/create-review.dto.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import {
  DEFAULT_PAGE_SIZE,
  cursorPageArgs,
  toCursorPage,
} from '../../common/pagination/cursor-pagination.js';
import {
  REVIEW_STATUS,
  lockShopForScoring,
  recalculateShopScores,
} from './review-scoring.js';

const REVIEW_COOLDOWN_MS = 24 * 60 * 60 * 1000;
// A published review is hidden automatically once this many users report it.
export const REVIEW_AUTO_HIDE_REPORTS = 3;

const REVIEW_AUTHOR_SELECT = {
  select: { id: true, fullName: true, avatarUrl: true },
} as const;

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly cache: CacheService,
  ) {}

  private async notifyReviewHidden(authorId: string, reviewId: string) {
    await this.notifications.notify([authorId], {
      type: 'REVIEW_HIDDEN',
      title: 'Đánh giá của bạn đang bị ẩn',
      body: 'Bài đánh giá nhận nhiều báo cáo vi phạm nên tạm ẩn để Admin kiểm tra.',
      data: { reviewId },
    });
  }

  async createExperienceReview(
    userId: string,
    shopId: string,
    dto: CreateReviewDto,
  ) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
    });
    if (!shop || shop.status !== 'PUBLISHED') {
      throw new NotFoundException('Không tìm thấy quán cà phê cần đánh giá.');
    }
    if (shop.ownerId === userId) {
      throw new ForbiddenException(
        'Chủ quán không thể tự đánh giá quán của mình.',
      );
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
    const created = await this.prisma.$transaction(async (tx) => {
      const editorial = await lockShopForScoring(tx, shopId);

      const recentReview = await tx.experienceReview.findFirst({
        where: {
          shopId,
          userId,
          createdAt: { gte: new Date(Date.now() - REVIEW_COOLDOWN_MS) },
        },
        select: { id: true },
      });
      if (recentReview) {
        throw new ConflictException(
          'Bạn đã đánh giá quán này trong 24 giờ qua. Vui lòng quay lại sau nhé!',
        );
      }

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
          photos: dto.photos ?? [],
          isVerifiedVisit,
        },
      });

      const metrics = await recalculateShopScores(tx, shopId, editorial);

      return {
        review,
        updatedShopMetrics: { ...metrics, isVerifiedVisit },
      };
    });
    await this.cache.invalidateShops();
    return created;
  }

  async listShopReviews(shopId: string, page: CursorPaginationQueryDto) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
      select: { status: true },
    });
    if (!shop || shop.status !== 'PUBLISHED') {
      throw new NotFoundException('Không tìm thấy quán cà phê.');
    }

    const limit = page.limit ?? DEFAULT_PAGE_SIZE;
    const rows = await this.prisma.experienceReview.findMany({
      ...cursorPageArgs(limit, page.cursor),
      where: { shopId, status: REVIEW_STATUS.PUBLISHED },
      include: { user: REVIEW_AUTHOR_SELECT },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return toCursorPage(rows, limit, (review) => review.id);
  }

  // The author sees their HIDDEN reviews too, with the status, so they know why.
  async listMyReviews(userId: string, page: CursorPaginationQueryDto) {
    const limit = page.limit ?? DEFAULT_PAGE_SIZE;
    const rows = await this.prisma.experienceReview.findMany({
      ...cursorPageArgs(limit, page.cursor),
      where: { userId },
      include: {
        shop: {
          select: { id: true, name: true, slug: true, coverImageUrl: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return toCursorPage(rows, limit, (review) => review.id);
  }

  async updateMyReview(userId: string, reviewId: string, dto: UpdateReviewDto) {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Không có nội dung nào cần cập nhật.');
    }

    const review = await this.findReviewOrThrow(reviewId);
    if (review.userId !== userId) {
      throw new ForbiddenException(
        'Bạn chỉ có thể sửa đánh giá của chính mình.',
      );
    }
    if (review.status === REVIEW_STATUS.HIDDEN) {
      throw new ConflictException(
        'Đánh giá này đang bị ẩn do vi phạm nên không thể chỉnh sửa.',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const editorial = await lockShopForScoring(tx, review.shopId);
      const updated = await tx.experienceReview.update({
        where: { id: reviewId },
        data: {
          drinkRating: dto.drinkRating,
          serviceRating: dto.serviceRating,
          spaceRating: dto.spaceRating,
          orderedItems: dto.orderedItems,
          visitPurpose: dto.visitPurpose,
          reviewMarkdown: dto.reviewMarkdown,
          photos: dto.photos,
          updatedAt: new Date(),
        },
      });
      const metrics = await recalculateShopScores(tx, review.shopId, editorial);
      return { review: updated, updatedShopMetrics: metrics };
    });
    await this.cache.invalidateShops();
    return result;
  }

  async deleteReview(actorId: string, actorRole: UserRole, reviewId: string) {
    const review = await this.findReviewOrThrow(reviewId);
    if (actorRole !== UserRole.ADMIN && review.userId !== actorId) {
      throw new ForbiddenException(
        'Bạn chỉ có thể xoá đánh giá của chính mình.',
      );
    }

    const deleted = await this.prisma.$transaction(async (tx) => {
      const editorial = await lockShopForScoring(tx, review.shopId);
      await tx.experienceReview.delete({ where: { id: reviewId } });
      const metrics = await recalculateShopScores(tx, review.shopId, editorial);
      return { deleted: true, reviewId, updatedShopMetrics: metrics };
    });
    await this.cache.invalidateShops();
    return deleted;
  }

  async reportReview(
    reporterId: string,
    reviewId: string,
    dto: ReportReviewDto,
  ) {
    const review = await this.findReviewOrThrow(reviewId);
    if (review.status !== REVIEW_STATUS.PUBLISHED) {
      throw new NotFoundException('Không tìm thấy đánh giá.');
    }
    if (review.userId === reporterId) {
      throw new ForbiddenException(
        'Bạn không thể báo cáo đánh giá của chính mình.',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const editorial = await lockShopForScoring(tx, review.shopId);

      const existing = await tx.reviewReport.findUnique({
        where: { uq_review_report: { reviewId, reporterId } },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException('Bạn đã báo cáo đánh giá này trước đó.');
      }
      await tx.reviewReport.create({
        data: { reviewId, reporterId, reason: dto.reason },
      });

      const reportCount = await tx.reviewReport.count({ where: { reviewId } });
      const autoHidden = reportCount >= REVIEW_AUTO_HIDE_REPORTS;
      if (autoHidden) {
        await tx.experienceReview.update({
          where: { id: reviewId },
          data: { status: REVIEW_STATUS.HIDDEN },
        });
        await recalculateShopScores(tx, review.shopId, editorial);
      }

      return { reported: true, reviewId, autoHidden };
    });

    if (result.autoHidden) {
      await this.cache.invalidateShops();
      await this.notifyReviewHidden(review.userId, reviewId);
    }
    return result;
  }

  async listReportedReviews(query: AdminReportedReviewsQueryDto) {
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    const rows = await this.prisma.experienceReview.findMany({
      ...cursorPageArgs(limit, query.cursor),
      where: {
        reports: { some: {} },
        ...(query.status && { status: query.status }),
      },
      include: {
        user: REVIEW_AUTHOR_SELECT,
        shop: { select: { id: true, name: true, slug: true } },
        reports: {
          orderBy: { createdAt: 'desc' },
          include: { reporter: { select: { id: true, fullName: true } } },
        },
        _count: { select: { reports: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return toCursorPage(rows, limit, (review) => review.id);
  }

  async adminSetReviewStatus(
    reviewId: string,
    dto: AdminUpdateReviewStatusDto,
  ) {
    const review = await this.findReviewOrThrow(reviewId);

    const result = await this.prisma.$transaction(async (tx) => {
      const editorial = await lockShopForScoring(tx, review.shopId);
      // Restoring a review means the admin dismissed its reports; otherwise
      // the next report would hide it again immediately.
      if (dto.status === REVIEW_STATUS.PUBLISHED) {
        await tx.reviewReport.deleteMany({ where: { reviewId } });
      }
      const updated = await tx.experienceReview.update({
        where: { id: reviewId },
        data: { status: dto.status },
      });
      const metrics = await recalculateShopScores(tx, review.shopId, editorial);
      return { review: updated, updatedShopMetrics: metrics };
    });

    await this.cache.invalidateShops();
    if (
      dto.status === REVIEW_STATUS.HIDDEN &&
      review.status !== REVIEW_STATUS.HIDDEN
    ) {
      await this.notifyReviewHidden(review.userId, reviewId);
    }
    return result;
  }

  private async findReviewOrThrow(reviewId: string) {
    const review = await this.prisma.experienceReview.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true, shopId: true, status: true },
    });
    if (!review) {
      throw new NotFoundException('Không tìm thấy đánh giá.');
    }
    return review;
  }
}

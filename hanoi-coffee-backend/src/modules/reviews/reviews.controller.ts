import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { ReviewsService } from './reviews.service.js';
import {
  AdminReportedReviewsQueryDto,
  AdminUpdateReviewStatusDto,
  CreateReviewDto,
  ReportReviewDto,
  UpdateReviewDto,
} from './dto/create-review.dto.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('shops/:shopId/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // Public: published reviews of a shop, newest first.
  @Get()
  async listShopReviews(
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Query() page: CursorPaginationQueryDto,
  ) {
    return this.reviewsService.listShopReviews(shopId, page);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async createReview(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.createExperienceReview(user.id, shopId, dto);
  }
}

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class MyReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('me')
  async listMyReviews(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Query() page: CursorPaginationQueryDto,
  ) {
    return this.reviewsService.listMyReviews(user.id, page);
  }

  @Patch(':reviewId')
  async updateMyReview(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewsService.updateMyReview(user.id, reviewId, dto);
  }

  // Authors delete their own reviews; admins can delete any review.
  @Delete(':reviewId')
  async deleteReview(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
  ) {
    return this.reviewsService.deleteReview(
      user.id,
      user.role as UserRole,
      reviewId,
    );
  }

  @Post(':reviewId/report')
  async reportReview(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
    @Body() dto: ReportReviewDto,
  ) {
    return this.reviewsService.reportReview(user.id, reviewId, dto);
  }
}

@Controller('admin/reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('reported')
  async listReportedReviews(@Query() query: AdminReportedReviewsQueryDto) {
    return this.reviewsService.listReportedReviews(query);
  }

  @Patch(':reviewId/status')
  async setReviewStatus(
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
    @Body() dto: AdminUpdateReviewStatusDto,
  ) {
    return this.reviewsService.adminSetReviewStatus(reviewId, dto);
  }
}

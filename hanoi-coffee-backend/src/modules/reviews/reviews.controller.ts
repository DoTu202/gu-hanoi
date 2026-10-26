import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('shops/:shopId/reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  async createReview(
    @currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.createExperienceReview(user.id, shopId, dto);
  }
}

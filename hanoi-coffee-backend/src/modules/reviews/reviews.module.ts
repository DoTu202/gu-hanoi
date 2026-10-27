import { Module } from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';
import {
  AdminReviewsController,
  MyReviewsController,
  ReviewsController,
} from './reviews.controller.js';

@Module({
  controllers: [ReviewsController, MyReviewsController, AdminReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}

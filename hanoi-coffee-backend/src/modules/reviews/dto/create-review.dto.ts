import { OmitType, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsCloudinaryImageUrl } from '../../../common/validators/is-cloudinary-image-url.js';
import { CursorPaginationQueryDto } from '../../../common/pagination/cursor-pagination.dto.js';
import { REVIEW_STATUS, type ReviewStatus } from '../review-scoring.js';

export class CreateReviewDto {
  @IsNumber()
  @Min(1)
  @Max(10)
  drinkRating: number;

  @IsNumber()
  @Min(1)
  @Max(10)
  serviceRating: number;

  @IsNumber()
  @Min(1)
  @Max(10)
  spaceRating: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  orderedItems?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(50)
  visitPurpose?: string; // e.g., "WORK_STUDY", "DATE", "HANGOUT"

  @IsString()
  @IsNotEmpty({ message: 'Nội dung đánh giá không được để trống' })
  @MaxLength(5000)
  reviewMarkdown: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @IsCloudinaryImageUrl({ each: true })
  photos?: string[];

  // Optional coordinates used to verify visits within 150 meters.
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  userLat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  userLng?: number;
}

// Edits keep the original verified-visit result, so coordinates are not accepted.
export class UpdateReviewDto extends PartialType(
  OmitType(CreateReviewDto, ['userLat', 'userLng'] as const),
) {}

export class ReportReviewDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng cho biết lý do báo cáo đánh giá này' })
  @MaxLength(500)
  reason: string;
}

export class AdminUpdateReviewStatusDto {
  @IsIn(Object.values(REVIEW_STATUS), {
    message: 'Trạng thái đánh giá chỉ chấp nhận PUBLISHED hoặc HIDDEN',
  })
  status: ReviewStatus;
}

export class AdminReportedReviewsQueryDto extends CursorPaginationQueryDto {
  @IsOptional()
  @IsIn(Object.values(REVIEW_STATUS))
  status?: ReviewStatus;
}

import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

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
  visitPurpose?: string; // VD: "WORK_STUDY", "DATE", "HANGOUT"

  @IsString()
  @IsNotEmpty({ message: 'Nội dung đánh giá không được để trống' })
  reviewMarkdown: string;

  // Tọa độ GPS tùy chọn để xác thực huy hiệu "Verified Visit" trong bán kính 150m
  @IsOptional()
  @IsNumber()
  userLat?: number;

  @IsOptional()
  @IsNumber()
  userLng?: number;
}

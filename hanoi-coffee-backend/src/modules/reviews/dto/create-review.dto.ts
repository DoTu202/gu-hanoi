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
  visitPurpose?: string; // e.g., "WORK_STUDY", "DATE", "HANGOUT"

  @IsString()
  @IsNotEmpty({ message: 'Nội dung đánh giá không được để trống' })
  reviewMarkdown: string;

  // Optional coordinates used to verify visits within 150 meters.
  @IsOptional()
  @IsNumber()
  userLat?: number;

  @IsOptional()
  @IsNumber()
  userLng?: number;
}

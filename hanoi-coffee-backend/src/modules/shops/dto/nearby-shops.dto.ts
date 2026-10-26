import { IsBoolean, IsNumber, IsOptional, IsString, Max, Min, IsEnum, IsInt } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class NearbyShopsQueryDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Vĩ độ (lat) phải là một số hợp lệ' })
  @Min(-90)
  @Max(90)
  lat: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'Kinh độ (lng) phải là một số hợp lệ' })
  @Min(-180)
  @Max(180)
  lng: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(25000)
  radiusMeters?: number = 3000; // Default search radius: 3,000m (3km)

  @IsOptional()
  @IsString()
  district?: string; // Filter by district (e.g., "Ba Đình", "Hoàn Kiếm", "Tây Hồ")

  @IsOptional()
  @IsString()
  styleCode?: string; // Filter by style tag code (e.g., "SPECIALTY", "MATCHA_TEA", "WORK_STUDY")

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  hasCarParking?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isPetFriendly?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  needsWorkTable?: boolean;

  @IsOptional()
  @IsString()
  keyword?: string;

  // Return only shops that are currently open.
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  openNow?: boolean;

  // Boost shops matching the signed-in user's taste profile (needs a Bearer token).
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  personalized?: boolean;
}

export enum InteractionActionType {
  VIEW_MARKER = 'VIEW_MARKER',
  READ_MARKDOWN = 'READ_MARKDOWN',
  GET_DIRECTIONS = 'GET_DIRECTIONS',
  SHARE = 'SHARE',
}

// Request body for recording shop interactions.
export class RecordInteractionDto {
  @IsEnum(InteractionActionType, {
    message:
      'interactionType chỉ chấp nhận: VIEW_MARKER, READ_MARKDOWN, GET_DIRECTIONS, SHARE',
  })
  interactionType: InteractionActionType;

  @IsOptional()
  @IsInt()
  @Min(0)
  dwellTimeSec?: number = 0;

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
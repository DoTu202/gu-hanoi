import { PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  NoiseLevel,
  PowerOutletLevel,
  SeatingComfort,
  WifiQuality,
} from '@prisma/client';
import { IsCloudinaryImageUrl } from '../../../common/validators/is-cloudinary-image-url.js';
import {
  BREW_METHODS,
  MAX_SHOP_STRENGTHS,
  MAX_STYLE_TAGS,
  SHOP_STRENGTHS,
} from '../../shops/shop-profile.js';
import { CursorPaginationQueryDto } from '../../../common/pagination/cursor-pagination.dto.js';
import {
  MAX_GALLERY_IMAGES,
  NormalizeTime,
  TIME_MESSAGE,
  TIME_PATTERN,
  WEEKDAYS,
} from '../../moderation/dto/moderation.dto.js';

export const MENU_CATEGORIES = [
  'SIGNATURE',
  'COFFEE',
  'MATCHA_TEA',
  'PASTRY_BRUNCH',
  'OTHER',
] as const;
export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export const MAX_MENU_ITEMS = 60;
export const MAX_CLOSURE_DAYS = 90;

// Operational and profile fields an owner can change without admin review.
// Identity fields (name, address, location, summary) still go through
// `PATCH merchant/shops/:shopId/update-request`. Send null to clear the
// nullable text fields or the cover image.
export class OwnerQuickUpdateShopDto {
  @IsOptional()
  @NormalizeTime()
  @IsString()
  @Matches(TIME_PATTERN, { message: TIME_MESSAGE })
  openTime?: string;

  @IsOptional()
  @NormalizeTime()
  @IsString()
  @Matches(TIME_PATTERN, { message: TIME_MESSAGE })
  closeTime?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(7)
  @IsIn(WEEKDAYS, { each: true, message: 'closedDays chỉ chấp nhận MON..SUN' })
  closedDays?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  priceMin?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceMax?: number;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(100)
  wifiPassword?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(500)
  parkingInfo?: string | null;

  @IsOptional()
  @IsBoolean()
  hasCarParking?: boolean;

  @IsOptional()
  @IsBoolean()
  isPetFriendly?: boolean;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(2000)
  ownerAnnouncementMarkdown?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsCloudinaryImageUrl()
  coverImageUrl?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_GALLERY_IMAGES)
  @IsCloudinaryImageUrl({ each: true })
  galleryImages?: string[];

  // Workspace amenities.
  @IsOptional()
  @IsEnum(WifiQuality, {
    message: `wifiQuality chỉ chấp nhận: ${Object.values(WifiQuality).join(', ')}`,
  })
  wifiQuality?: WifiQuality;

  @IsOptional()
  @IsEnum(PowerOutletLevel, {
    message: `powerOutlets chỉ chấp nhận: ${Object.values(PowerOutletLevel).join(', ')}`,
  })
  powerOutlets?: PowerOutletLevel;

  @IsOptional()
  @IsEnum(SeatingComfort, {
    message: `seatingComfort chỉ chấp nhận: ${Object.values(SeatingComfort).join(', ')}`,
  })
  seatingComfort?: SeatingComfort;

  @IsOptional()
  @IsEnum(NoiseLevel, {
    message: `noiseLevel chỉ chấp nhận: ${Object.values(NoiseLevel).join(', ')}`,
  })
  noiseLevel?: NoiseLevel;

  @IsOptional()
  @IsBoolean()
  hasAc?: boolean;

  @IsOptional()
  @IsBoolean()
  hasPastryOrFood?: boolean;

  @IsOptional()
  @IsBoolean()
  allowOutdoorSmoking?: boolean;

  @IsOptional()
  @IsBoolean()
  isOpen247?: boolean;

  // Coffee profile.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(BREW_METHODS.length)
  @ArrayUnique()
  @IsIn(BREW_METHODS, {
    each: true,
    message: `brewMethods chỉ chấp nhận: ${BREW_METHODS.join(', ')}`,
  })
  brewMethods?: string[];

  @IsOptional()
  @IsBoolean()
  roastsInHouse?: boolean;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  beanOriginNote?: string | null;

  // Top strengths, in the order shown on the shop page.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_SHOP_STRENGTHS, {
    message: `Chọn tối đa ${MAX_SHOP_STRENGTHS} điểm mạnh`,
  })
  @ArrayUnique()
  @IsIn(SHOP_STRENGTHS, {
    each: true,
    message: `strengths chỉ chấp nhận: ${SHOP_STRENGTHS.join(', ')}`,
  })
  strengths?: string[];

  // Style tags; the first one is the primary style (map marker colour).
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Chọn ít nhất 1 phong cách cho quán' })
  @ArrayMaxSize(MAX_STYLE_TAGS, {
    message: `Chọn tối đa ${MAX_STYLE_TAGS} phong cách`,
  })
  @ArrayUnique()
  @IsString({ each: true })
  tagCodes?: string[];
}

export class CreateMenuItemDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Tên món không được để trống' })
  @MaxLength(200)
  name: string;

  @IsIn(MENU_CATEGORIES, {
    message: `Nhóm món chỉ chấp nhận: ${MENU_CATEGORIES.join(', ')}`,
  })
  category: MenuCategory;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  price?: number | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  isMustTry?: boolean;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsCloudinaryImageUrl()
  imageUrl?: string | null;
}

export class UpdateMenuItemDto extends PartialType(CreateMenuItemDto) {}

export class SetTemporaryClosureDto {
  // ISO 8601 instant, e.g. "2026-11-02T00:00:00+07:00".
  @IsDateString(
    { strict: true },
    {
      message:
        'until phải là thời điểm ISO 8601 (ví dụ 2026-11-02T00:00:00+07:00)',
    },
  )
  until: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class OwnerReviewsQueryDto extends CursorPaginationQueryDto {
  // Only reviews the owner has not replied to yet.
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  unreplied?: boolean;
}

export class OwnerReplyDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Nội dung phản hồi không được để trống' })
  @MaxLength(1500)
  content: string;
}

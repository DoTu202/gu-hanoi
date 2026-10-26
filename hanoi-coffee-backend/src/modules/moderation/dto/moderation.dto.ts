import { ShopStatus } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  IsEnum,
  IsIn,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { OmitType, PartialType } from '@nestjs/swagger';
import { IsCloudinaryImageUrl } from '../../../common/validators/is-cloudinary-image-url.js';

export const MAX_GALLERY_IMAGES = 8;
// Matches TO_CHAR(..., 'DY') in the open-now SQL.
export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const TIME_MESSAGE = 'Giờ phải theo định dạng HH:mm (ví dụ 07:30)';

// The open-now SQL compares times as text, so owner input such as "7:30",
// "7h30", "7.30" or "22h" is stored zero-padded as "07:30" / "22:00".
export const NormalizeTime = () =>
  Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    let time = value.trim().toLowerCase().replace(/[h.]/, ':');
    if (/^\d{1,2}:$/.test(time)) time += '00';
    return /^\d:[0-5]\d$/.test(time) ? `0${time}` : time;
  });

export class SubmitNewShopDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên quán không được để trống' })
  @MaxLength(255)
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Slug định danh không được để trống' })
  @MaxLength(255)
  slug: string;

  @IsString()
  @IsNotEmpty({ message: 'Địa chỉ chi tiết không được để trống' })
  addressLine: string;

  @IsString()
  @IsNotEmpty({ message: 'Quận không được để trống' })
  @MaxLength(100)
  district: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @NormalizeTime()
  @IsString()
  @Matches(TIME_PATTERN, { message: TIME_MESSAGE })
  openTime: string;

  @NormalizeTime()
  @IsString()
  @Matches(TIME_PATTERN, { message: TIME_MESSAGE })
  closeTime: string;

  @IsNumber()
  @Min(0)
  priceMin: number;

  @IsNumber()
  @Min(0)
  priceMax: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  wifiPassword?: string;

  @IsOptional()
  @IsBoolean()
  hasCarParking?: boolean;

  @IsOptional()
  @IsBoolean()
  isPetFriendly?: boolean;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  shortSummary: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  signatureDrinks?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagCodes?: string[];

  @IsOptional()
  @IsString()
  parkingInfo?: string;

  @IsOptional()
  @IsCloudinaryImageUrl()
  coverImageUrl?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_GALLERY_IMAGES)
  @IsCloudinaryImageUrl({ each: true })
  galleryImages?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsCloudinaryImageUrl({ each: true })
  proofImages?: string[];
}

export class ClaimExistingShopDto {
  @IsString()
  @IsNotEmpty({
    message:
      'Vui lòng cung cấp link Fanpage/Instagram hoặc minh chứng chủ quán',
  })
  proofNote: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsCloudinaryImageUrl({ each: true })
  proofImages?: string[];
}

// Identity fields (name, address, location) need admin review. Operational
// fields can also be changed directly with `PATCH merchant/shops/:shopId`.
export class UpdateShopInfoRequestDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Tên quán không được để trống' })
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Địa chỉ chi tiết không được để trống' })
  addressLine?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Quận không được để trống' })
  @MaxLength(100)
  district?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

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
  @IsString({ each: true })
  closedDays?: string[]; // e.g., ["TUE", "WED"]

  @IsOptional()
  @IsNumber()
  @Min(0)
  priceMin?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  priceMax?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  wifiPassword?: string;

  @IsOptional()
  @IsBoolean()
  hasCarParking?: boolean;

  @IsOptional()
  @IsBoolean()
  isPetFriendly?: boolean;

  @IsOptional()
  @IsString()
  parkingInfo?: string;

  @IsOptional()
  @IsString()
  ownerAnnouncementMarkdown?: string; // Owner announcements in Markdown.

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  signatureDrinks?: string[];
}

export class AdminApproveRequestDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  drinkScore?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  serviceScore?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  spaceScore?: number;

  @IsOptional()
  @IsString()
  editorialMarkdown?: string;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}

export class AdminRejectRequestDto {
  @IsString()
  @IsNotEmpty({
    message: 'Vui lòng nêu rõ lý do từ chối hoặc yêu cầu bổ sung cho chủ quán',
  })
  rejectionReason: string;
}

// Admin asks the owner to fix and resubmit a pending request.
export class AdminRequestRevisionDto {
  @IsString()
  @IsNotEmpty({
    message: 'Vui lòng nêu rõ những điểm chủ quán cần chỉnh sửa hoặc bổ sung',
  })
  @MaxLength(2000)
  revisionReason: string;
}

// Admin request to create and publish a shop.
export class AdminDirectCreateShopDto extends SubmitNewShopDto {
  @IsNumber()
  @Min(1)
  @Max(10)
  drinkScore: number;

  @IsNumber()
  @Min(1)
  @Max(10)
  serviceScore: number;

  @IsNumber()
  @Min(1)
  @Max(10)
  spaceScore: number;

  @IsString()
  @IsNotEmpty({ message: 'Bài đánh giá Markdown không được để trống' })
  editorialMarkdown: string;
}

// Admin request to update a shop's status.
export class AdminUpdateShopStatusDto {
  @IsEnum(ShopStatus, {
    message:
      'Trạng thái quán phải thuộc: PUBLISHED, TEMPORARILY_CLOSED, ARCHIVED, DRAFT, PENDING_REVIEW',
  })
  status: ShopStatus;
}

// Admin edit of an existing shop: every create field is optional; the slug is
// fixed because shared links and caches use it. Send null to clear
// coverImageUrl, wifiPassword or parkingInfo.
export class AdminUpdateShopDto extends PartialType(
  OmitType(AdminDirectCreateShopDto, ['slug', 'proofImages'] as const),
) {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(7)
  @IsIn(WEEKDAYS, { each: true, message: 'closedDays chỉ chấp nhận MON..SUN' })
  closedDays?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  ownerAnnouncementMarkdown?: string;
}

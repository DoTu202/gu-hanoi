import { ShopStatus } from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  IsEnum
} from 'class-validator';

export class SubmitNewShopDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên quán không được để trống' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Slug định danh không được để trống' })
  slug: string;

  @IsString()
  @IsNotEmpty({ message: 'Địa chỉ chi tiết không được để trống' })
  addressLine: string;

  @IsString()
  @IsNotEmpty({ message: 'Quận không được để trống' })
  district: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @IsString()
  openTime: string;

  @IsString()
  closeTime: string;

  @IsNumber()
  priceMin: number;

  @IsNumber()
  priceMax: number;

  @IsOptional()
  @IsString()
  wifiPassword?: string;

  @IsOptional()
  @IsBoolean()
  hasCarParking?: boolean;

  @IsOptional()
  @IsBoolean()
  isPetFriendly?: boolean;

  @IsString()
  @IsNotEmpty()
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
  @IsString()
  coverImageUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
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
  @IsString({ each: true })
  proofImages?: string[];
}

export class UpdateShopInfoRequestDto {
  @IsOptional()
  @IsString()
  openTime?: string;

  @IsOptional()
  @IsString()
  closeTime?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  closedDays?: string[]; // e.g., ["TUE", "WED"]

  @IsOptional()
  @IsNumber()
  priceMin?: number;

  @IsOptional()
  @IsNumber()
  priceMax?: number;

  @IsOptional()
  @IsString()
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
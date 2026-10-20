import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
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

export class AdminApproveRequestDto {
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
  @IsNotEmpty({
    message:
      'Bài đánh giá Markdown của Admin không được để trống khi duyệt quán',
  })
  editorialMarkdown: string;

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
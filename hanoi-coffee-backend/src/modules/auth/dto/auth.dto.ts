import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  IsArray,
  IsBoolean,
  IsInt,
  Max,
  Min
} from 'class-validator';
import { UserRole } from '@prisma/client';

export class RegisterDto {
  @IsEmail({}, { message: 'Địa chỉ email không hợp lệ' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có tối thiểu 6 ký tự' })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Họ và tên không được để trống' })
  fullName: string;

  // Only permit USER or SHOP_OWNER registration via public API; prevent unauthorized ADMIN privilege escalation
  @IsOptional()
  @IsEnum([UserRole.USER, UserRole.SHOP_OWNER], {
    message: 'Vai trò đăng ký chỉ chấp nhận USER hoặc SHOP_OWNER',
  })
  role?: UserRole;

  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  socialOrLicenseUrl?: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'Địa chỉ email không hợp lệ' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu' })
  password: string;
}

export class UpdateTasteProfileDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredDistricts?: string[]; // e.g., ["Ba Đình", "Hoàn Kiếm", "Tây Hồ"]

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredStyles?: string[]; // e.g., ["SPECIALTY", "MATCHA_TEA", "WORK_STUDY"]

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  favoriteDrinks?: string[]; // e.g., ["Cold Brew", "Matcha Coldwhisk", "Pour Over"]

  @IsOptional()
  @IsBoolean()
  needsCarParking?: boolean;

  @IsOptional()
  @IsBoolean()
  needsWorkTable?: boolean;

  @IsOptional()
  @IsBoolean()
  needsPetFriendly?: boolean;

  @IsOptional()
  @IsInt()
  @Min(20000)
  @Max(500000)
  maxPricePreference?: number;
}

// DTO for renewing Access Token using a valid Refresh Token
export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty({ message: 'refreshToken không được để trống' })
  refreshToken: string;
}
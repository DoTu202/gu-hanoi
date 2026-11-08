import {
  ArrayMaxSize,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  IsArray,
  IsBoolean,
  IsInt,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { applyDecorators } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { IsCloudinaryImageUrl } from '../../../common/validators/is-cloudinary-image-url.js';

export const PASSWORD_MIN_LENGTH = 8;

// Password rule for new passwords (register, change password): 8–72 characters
// with at least one letter and one digit. bcrypt only reads the first 72 bytes.
// Logging in keeps accepting older, shorter passwords.
export const StrongPassword = () =>
  applyDecorators(
    IsString(),
    MinLength(PASSWORD_MIN_LENGTH, {
      message: `Mật khẩu phải có tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`,
    }),
    MaxLength(72, { message: 'Mật khẩu tối đa 72 ký tự' }),
    Matches(/(?=.*\p{L})(?=.*\d)/u, {
      message: 'Mật khẩu cần có cả chữ và số',
    }),
  );

export class RegisterDto {
  @IsEmail({}, { message: 'Địa chỉ email không hợp lệ' })
  @MaxLength(255)
  email: string;

  @StrongPassword()
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Họ và tên không được để trống' })
  @MaxLength(150)
  fullName: string;

  // Public registration must not grant ADMIN access.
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

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'Địa chỉ email không hợp lệ' })
  @MaxLength(255)
  email: string;
}

export class ResendVerificationDto extends ForgotPasswordDto {}

export class VerifyEmailDto {
  @IsEmail({}, { message: 'Địa chỉ email không hợp lệ' })
  @MaxLength(255)
  email: string;

  @Matches(/^\d{6}$/, { message: 'Mã xác nhận gồm 6 chữ số' })
  code: string;
}

export class ResetPasswordDto {
  @IsEmail({}, { message: 'Địa chỉ email không hợp lệ' })
  @MaxLength(255)
  email: string;

  @Matches(/^\d{6}$/, { message: 'Mã xác nhận gồm 6 chữ số' })
  code: string;

  @StrongPassword()
  newPassword: string;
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

  // Matched against menu item names with ILIKE, so keep the list short.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Chỉ chọn tối đa 10 món yêu thích' })
  @IsString({ each: true })
  @MaxLength(50, { each: true })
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

// Request body for refreshing an access token.
export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty({ message: 'refreshToken không được để trống' })
  refreshToken: string;
}
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Họ và tên không được để trống' })
  @MaxLength(150)
  fullName?: string;

  // null = xoá ảnh đại diện; chuỗi = ảnh đã tải lên Cloudinary qua ứng dụng.
  @IsOptional()
  @IsCloudinaryImageUrl()
  @MaxLength(500)
  avatarUrl?: string | null;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu hiện tại' })
  currentPassword: string;

  @StrongPassword()
  newPassword: string;
}

export class DeleteAccountDto {
  // Required for accounts that have a password; Google-only accounts have none.
  @IsOptional()
  @IsString()
  password?: string;
}

export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Thiếu mã đăng nhập Google' })
  @MaxLength(4096)
  idToken: string;

  // Only used when the Google account is new here (the register tab's choice).
  @IsOptional()
  @IsEnum([UserRole.USER, UserRole.SHOP_OWNER], {
    message: 'Vai trò đăng ký chỉ chấp nhận USER hoặc SHOP_OWNER',
  })
  role?: UserRole;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  businessName?: string;
}

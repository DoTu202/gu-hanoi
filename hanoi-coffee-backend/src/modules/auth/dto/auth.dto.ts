import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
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

  // Chỉ cho phép đăng ký USER hoặc SHOP_OWNER qua API công khai, chặn tự nâng quyền ADMIN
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
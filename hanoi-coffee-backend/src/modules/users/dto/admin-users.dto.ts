import { UserRole } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { CursorPaginationQueryDto } from '../../../common/pagination/cursor-pagination.dto.js';

export const ACCOUNT_STATUS_FILTERS = [
  'ACTIVE',
  'INACTIVE',
  'DELETED',
] as const;
export type AccountStatusFilter = (typeof ACCOUNT_STATUS_FILTERS)[number];

export class AdminListUsersQueryDto extends CursorPaginationQueryDto {
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  // Matches email, full name or business name.
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  // Without a status filter, deleted accounts are hidden.
  @IsOptional()
  @IsIn(ACCOUNT_STATUS_FILTERS)
  status?: AccountStatusFilter;
}

export class AdminUpdateUserStatusDto {
  @IsBoolean()
  isActive: boolean;
}

export class AdminUpdateUserRoleDto {
  @IsEnum(UserRole, {
    message: 'Vai trò chỉ chấp nhận USER, SHOP_OWNER hoặc ADMIN',
  })
  role: UserRole;
}

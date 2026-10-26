import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  AdminListUsersQueryDto,
  AdminUpdateUserRoleDto,
  AdminUpdateUserStatusDto,
} from './dto/admin-users.dto.js';
import {
  DEFAULT_PAGE_SIZE,
  cursorPageArgs,
  toCursorPage,
} from '../../common/pagination/cursor-pagination.js';

// Never expose password or token hashes to the admin app.
const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  avatarUrl: true,
  role: true,
  authProvider: true,
  isActive: true,
  isVerifiedOwner: true,
  businessName: true,
  createdAt: true,
  deletedAt: true,
  _count: { select: { ownedShops: true, reviews: true } },
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listUsers(query: AdminListUsersQueryDto) {
    const keyword = query.q?.trim();
    const where: Prisma.UserWhereInput = {
      ...(query.role && { role: query.role }),
      ...this.statusFilter(query.status),
      ...(keyword && {
        OR: [
          { email: { contains: keyword, mode: 'insensitive' } },
          { fullName: { contains: keyword, mode: 'insensitive' } },
          { businessName: { contains: keyword, mode: 'insensitive' } },
        ],
      }),
    };

    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    const rows = await this.prisma.user.findMany({
      ...cursorPageArgs(limit, query.cursor),
      where,
      select: ADMIN_USER_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return toCursorPage(rows, limit, (user) => user.id);
  }

  async setUserStatus(
    adminId: string,
    userId: string,
    dto: AdminUpdateUserStatusDto,
  ) {
    await this.findManageableUser(adminId, userId);

    const updated = await this.prisma.user.update({
      where: { id: userId },
      // A locked account must not be able to refresh its way back in.
      data: {
        isActive: dto.isActive,
        ...(!dto.isActive && { hashedRefreshToken: null }),
      },
      select: ADMIN_USER_SELECT,
    });
    this.logger.log(
      `Admin ${adminId} ${dto.isActive ? 'mở khoá' : 'khoá'} tài khoản ${userId}`,
    );
    return updated;
  }

  // RolesGuard reads the role from the database on every request, so the
  // change applies immediately without revoking tokens.
  async setUserRole(
    adminId: string,
    userId: string,
    dto: AdminUpdateUserRoleDto,
  ) {
    const user = await this.findManageableUser(adminId, userId);

    if (dto.role === UserRole.USER && user._count.ownedShops > 0) {
      throw new ConflictException(
        `Người dùng đang sở hữu ${user._count.ownedShops} quán. Hãy gỡ quyền sở hữu quán trước khi chuyển về vai trò USER.`,
      );
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { role: dto.role },
      select: ADMIN_USER_SELECT,
    });
    this.logger.log(
      `Admin ${adminId} đổi vai trò tài khoản ${userId}: ${user.role} -> ${dto.role}`,
    );
    return updated;
  }

  private async findManageableUser(adminId: string, userId: string) {
    if (adminId === userId) {
      throw new ForbiddenException(
        'Bạn không thể tự khoá hoặc tự đổi vai trò tài khoản của chính mình.',
      );
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: ADMIN_USER_SELECT,
    });
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng.');
    }
    if (user.deletedAt) {
      throw new ConflictException('Tài khoản này đã bị xoá bởi người dùng.');
    }
    return user;
  }

  private statusFilter(
    status: AdminListUsersQueryDto['status'],
  ): Prisma.UserWhereInput {
    switch (status) {
      case 'ACTIVE':
        return { isActive: true, deletedAt: null };
      case 'INACTIVE':
        return { isActive: false, deletedAt: null };
      case 'DELETED':
        return { deletedAt: { not: null } };
      default:
        return { deletedAt: null };
    }
  }
}

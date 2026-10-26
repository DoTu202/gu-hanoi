import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  RegisterDto,
  LoginDto,
  UpdateTasteProfileDto,
  RefreshTokenDto,
  UpdateProfileDto,
  ChangePasswordDto,
  DeleteAccountDto,
} from './dto/auth.dto.js';
import {
  UserRole,
  AuthProvider,
  ModerationStatus,
  Prisma,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  getJwtAccessSecret,
  getJwtRefreshSecret,
} from '../../config/jwt.config.js';

@Injectable()
export class AuthService {
  private readonly accessSecret = getJwtAccessSecret();
  private readonly refreshSecret = getJwtRefreshSecret();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException('Email này đã được đăng ký trong hệ thống.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const assignedRole =
      dto.role === UserRole.SHOP_OWNER ? UserRole.SHOP_OWNER : UserRole.USER;

    const newUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: dto.fullName.trim(),
        role: assignedRole,
        authProvider: AuthProvider.LOCAL,
        businessName:
          assignedRole === UserRole.SHOP_OWNER ? dto.businessName : null,
        socialOrLicenseUrl:
          assignedRole === UserRole.SHOP_OWNER ? dto.socialOrLicenseUrl : null,
        tasteProfile:
          assignedRole === UserRole.USER
            ? {
                create: {
                  preferredDistricts: [
                    'Ba Đình',
                    'Hoàn Kiếm',
                    'Đống Đa',
                    'Tây Hồ',
                  ],
                  preferredStyles: ['SPECIALTY', 'WORK_STUDY'],
                },
              }
            : undefined,
      },
    });

    const tokens = await this.issueTokens(
      newUser.id,
      newUser.email,
      newUser.role,
    );

    return {
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        role: newUser.role,
      },
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');
    }

    const tokens = await this.issueTokens(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      ...tokens,
    };
  }

  async getMyProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        businessName: true,
        isVerifiedOwner: true,
        tasteProfile: true,
        createdAt: true,
      },
    });
  }

  // Save preferences used for personalized recommendations.
  async updateMyTasteProfile(userId: string, dto: UpdateTasteProfileDto) {
    return this.prisma.userTasteProfile.upsert({
      where: { userId },
      update: {
        ...(dto.preferredDistricts !== undefined && {
          preferredDistricts: dto.preferredDistricts,
        }),
        ...(dto.preferredStyles !== undefined && {
          preferredStyles: dto.preferredStyles,
        }),
        ...(dto.favoriteDrinks !== undefined && {
          favoriteDrinks: dto.favoriteDrinks,
        }),
        ...(dto.needsCarParking !== undefined && {
          needsCarParking: dto.needsCarParking,
        }),
        ...(dto.needsWorkTable !== undefined && {
          needsWorkTable: dto.needsWorkTable,
        }),
        ...(dto.needsPetFriendly !== undefined && {
          needsPetFriendly: dto.needsPetFriendly,
        }),
        ...(dto.maxPricePreference !== undefined && {
          maxPricePreference: dto.maxPricePreference,
        }),
      },
      create: {
        userId,
        preferredDistricts: dto.preferredDistricts ?? ['Ba Đình', 'Hoàn Kiếm'],
        preferredStyles: dto.preferredStyles ?? ['SPECIALTY', 'WORK_STUDY'],
        favoriteDrinks: dto.favoriteDrinks ?? [],
        needsCarParking: dto.needsCarParking ?? false,
        needsWorkTable: dto.needsWorkTable ?? false,
        needsPetFriendly: dto.needsPetFriendly ?? false,
        maxPricePreference: dto.maxPricePreference ?? 100000,
      },
    });
  }

  // Rotate tokens after validating the refresh token.
  async refreshTokens(dto: RefreshTokenDto) {
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
        role: UserRole;
      }>(dto.refreshToken, { secret: this.refreshSecret });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive || !user.hashedRefreshToken) {
        throw new UnauthorizedException(
          'Phiên đăng nhập đã hết hạn hoặc đã đăng xuất.',
        );
      }

      if (
        !this.matchesRefreshTokenHash(dto.refreshToken, user.hashedRefreshToken)
      ) {
        throw new UnauthorizedException('Refresh Token không hợp lệ.');
      }

      const tokens = await this.issueTokens(user.id, user.email, user.role);
      return {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
        ...tokens,
      };
    } catch {
      throw new UnauthorizedException(
        'Refresh Token không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
      );
    }
  }

  async updateMyProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.fullName === undefined && dto.avatarUrl === undefined) {
      throw new BadRequestException('Không có thông tin nào cần cập nhật.');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined && { fullName: dto.fullName.trim() }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
      },
    });
    return this.getMyProfile(userId);
  }

  // Signs out every other session: their refresh token no longer matches and
  // JwtStrategy rejects access tokens issued before passwordChangedAt.
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.verifyPasswordOrThrow(userId, dto.currentPassword);
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'Mật khẩu mới phải khác mật khẩu hiện tại.',
      );
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: await bcrypt.hash(dto.newPassword, 10),
        passwordChangedAt: this.currentSecond(),
        hashedRefreshToken: null,
      },
    });

    const tokens = await this.issueTokens(user.id, user.email, user.role);
    return {
      success: true,
      message: 'Đổi mật khẩu thành công. Các thiết bị khác đã được đăng xuất.',
      ...tokens,
    };
  }

  // Store requirement: users can delete their account from the app. The row is
  // kept (reviews and audit logs reference it) but personal data is removed.
  async deleteMyAccount(userId: string, dto: DeleteAccountDto) {
    const user = await this.verifyPasswordOrThrow(userId, dto.password);
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException(
        'Tài khoản Admin không thể tự xoá. Vui lòng liên hệ Admin khác.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const deletedAt = this.currentSecond();
      await tx.user.update({
        where: { id: userId },
        data: {
          email: `deleted-${userId}@deleted.hanoicoffee.local`,
          fullName: 'Người dùng đã xoá',
          phone: null,
          googleId: null,
          avatarUrl: null,
          passwordHash: null,
          businessName: null,
          socialOrLicenseUrl: null,
          hashedRefreshToken: null,
          isActive: false,
          isVerifiedOwner: false,
          deletedAt,
          passwordChangedAt: deletedAt,
        },
      });
      await tx.userTasteProfile.deleteMany({ where: { userId } });
      // Bookmarks and interaction logs include GPS positions.
      await tx.userShopInteraction.deleteMany({ where: { userId } });
      await tx.chatConversation.deleteMany({ where: { userId } });
      await tx.deviceToken.deleteMany({ where: { userId } });
      await tx.notification.deleteMany({ where: { userId } });
      await tx.coffeeShop.updateMany({
        where: { ownerId: userId },
        data: { ownerId: null },
      });
      await this.cancelOpenRequestsOf(tx, userId);
    });

    return {
      success: true,
      message: 'Tài khoản của bạn đã được xoá. Cảm ơn bạn đã đồng hành!',
    };
  }

  private async cancelOpenRequestsOf(
    tx: Prisma.TransactionClient,
    requesterId: string,
  ) {
    const openRequests = await tx.shopModerationRequest.findMany({
      where: {
        requesterId,
        status: {
          in: [ModerationStatus.PENDING, ModerationStatus.NEEDS_REVISION],
        },
      },
      select: { id: true, status: true },
    });
    if (openRequests.length === 0) return;

    await tx.shopModerationRequest.updateMany({
      where: { id: { in: openRequests.map((r) => r.id) } },
      data: { status: ModerationStatus.CANCELLED },
    });
    await tx.moderationAuditLog.createMany({
      data: openRequests.map((r) => ({
        requestId: r.id,
        actorId: requesterId,
        previousStatus: r.status,
        newStatus: ModerationStatus.CANCELLED,
        comment: 'Đơn tự động huỷ do chủ quán đã xoá tài khoản.',
      })),
    });
  }

  // A wrong password is a 400, not a 401: the mobile client treats every 401
  // as an expired access token and would refresh and replay the request.
  private async verifyPasswordOrThrow(userId: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại.');
    }
    if (
      !user.passwordHash ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác.');
    }
    return user;
  }

  // JWT `iat` has second precision; truncating keeps tokens issued right
  // after this instant valid in JwtStrategy's comparison.
  private currentSecond(): Date {
    return new Date(Math.floor(Date.now() / 1000) * 1000);
  }

  // Revoke the refresh token.
  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { hashedRefreshToken: null },
    });
    return {
      success: true,
      message: 'Đã đăng xuất thành công và hủy hiệu lực Refresh Token.',
    };
  }

  private async issueTokens(userId: string, email: string, role: UserRole) {
    const payload = { sub: userId, email, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.accessSecret,
        expiresIn: '1d',
      }),
      // jwtid makes every refresh token unique, even when issued in the same second.
      this.jwtService.signAsync(payload, {
        secret: this.refreshSecret,
        expiresIn: '7d',
        jwtid: randomUUID(),
      }),
    ]);

    await this.prisma.user.update({
      where: { id: userId },
      data: { hashedRefreshToken: this.hashRefreshToken(refreshToken) },
    });

    return { accessToken, refreshToken };
  }

  // SHA-256 instead of bcrypt: bcrypt only reads the first 72 bytes, which are
  // identical for every refresh token of the same user, so old tokens would still match.
  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private matchesRefreshTokenHash(token: string, storedHash: string): boolean {
    const candidate = Buffer.from(this.hashRefreshToken(token), 'hex');
    const stored = Buffer.from(storedHash, 'hex');
    return (
      candidate.length === stored.length && timingSafeEqual(candidate, stored)
    );
  }
}

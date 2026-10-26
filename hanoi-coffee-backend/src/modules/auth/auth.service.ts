import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  RegisterDto,
  LoginDto,
  UpdateTasteProfileDto,
  RefreshTokenDto,
} from './dto/auth.dto.js';
import { UserRole, AuthProvider } from '@prisma/client';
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

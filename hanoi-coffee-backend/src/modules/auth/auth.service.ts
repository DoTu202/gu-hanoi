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

@Injectable()
export class AuthService {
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

  // Update user taste preferences (quick 10-second onboarding & personalized recommendation signals)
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

  // Issue a new token pair using a valid Refresh Token
  async refreshTokens(dto: RefreshTokenDto) {
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
        role: UserRole;
      }>(dto.refreshToken, {
        secret:
          process.env.JWT_REFRESH_SECRET || 'hanoi_coffee_refresh_secret_2026',
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive || !user.hashedRefreshToken) {
        throw new UnauthorizedException(
          'Phiên đăng nhập đã hết hạn hoặc đã đăng xuất.',
        );
      }

      const isRefreshTokenValid = await bcrypt.compare(
        dto.refreshToken,
        user.hashedRefreshToken,
      );
      if (!isRefreshTokenValid) {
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

  // Logout user and invalidate Refresh Token in database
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
        secret:
          process.env.JWT_ACCESS_SECRET || 'hanoi_coffee_access_secret_2026',
        expiresIn: '1d',
      }),
      this.jwtService.signAsync(payload, {
        secret:
          process.env.JWT_REFRESH_SECRET || 'hanoi_coffee_refresh_secret_2026',
        expiresIn: '7d',
      }),
    ]);

    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { hashedRefreshToken },
    });

    return { accessToken, refreshToken };
  }
}

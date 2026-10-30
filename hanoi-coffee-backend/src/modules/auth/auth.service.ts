import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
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
  ForgotPasswordDto,
  ResetPasswordDto,
  GoogleLoginDto,
  VerifyEmailDto,
  ResendVerificationDto,
} from './dto/auth.dto.js';
import {
  UserRole,
  AuthProvider,
  EmailCodePurpose,
  ModerationStatus,
  Prisma,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  getJwtAccessSecret,
  getJwtRefreshSecret,
} from '../../config/jwt.config.js';
import { GoogleTokenVerifier } from './google-token.verifier.js';
import {
  EMAIL_CODE_TTL_MINUTES,
  EmailCodeService,
  invalidCodeError,
} from './email-code.service.js';

/** `error` of the 403 a correct login gets while the email is unverified. */
export const EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED';

@Injectable()
export class AuthService {
  private readonly accessSecret = getJwtAccessSecret();
  private readonly refreshSecret = getJwtRefreshSecret();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailCodes: EmailCodeService,
    private readonly google: GoogleTokenVerifier,
  ) {}

  // No tokens yet: the account works once the code emailed to it is entered
  // (verifyEmail), so nobody can sign up with an address they don't own.
  async register(dto: RegisterDto) {
    if (!this.emailCodes.isAvailable()) {
      throw new ServiceUnavailableException(
        'Đăng ký tạm thời chưa hoạt động. Vui lòng thử lại sau.',
      );
    }
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    // An unverified signup never had access, so a new signup with the same
    // email replaces it: whoever can read the inbox ends up with the account.
    if (existing && (existing.emailVerifiedAt || existing.googleId)) {
      throw new ConflictException('Email này đã được đăng ký trong hệ thống.');
    }

    const assignedRole =
      dto.role === UserRole.SHOP_OWNER ? UserRole.SHOP_OWNER : UserRole.USER;
    const data = {
      passwordHash: await bcrypt.hash(dto.password, 10),
      fullName: dto.fullName.trim(),
      role: assignedRole,
      authProvider: AuthProvider.LOCAL,
      businessName:
        assignedRole === UserRole.SHOP_OWNER ? dto.businessName : null,
      socialOrLicenseUrl:
        assignedRole === UserRole.SHOP_OWNER ? dto.socialOrLicenseUrl : null,
      // No taste profile until the user saves one (PATCH auth/me/taste-profile
      // upserts it), so a ranking is only "personalized" by choices they made.
    };
    const user = existing
      ? await this.prisma.user.update({ where: { id: existing.id }, data })
      : await this.prisma.user.create({
          data: { ...data, email: normalizedEmail },
        });

    await this.emailCodes.send(user, EmailCodePurpose.EMAIL_VERIFICATION);
    return {
      verificationRequired: true,
      email: user.email,
      message: `Mã xác minh đã được gửi tới ${user.email}. Mã có hiệu lực ${EMAIL_CODE_TTL_MINUTES} phút.`,
    };
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user && !user.passwordHash && user.googleId) {
      throw new UnauthorizedException(
        'Tài khoản này đăng nhập bằng Google. Chọn "Tiếp tục với Google", hoặc dùng "Quên mật khẩu" để đặt mật khẩu.',
      );
    }
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');
    }
    // Checked after the password, so only the owner can trigger the email.
    if (!user.emailVerifiedAt) {
      await this.emailCodes.send(user, EmailCodePurpose.EMAIL_VERIFICATION);
      throw new ForbiddenException({
        statusCode: 403,
        error: EMAIL_NOT_VERIFIED,
        email: user.email,
        message:
          'Email chưa được xác minh. Mã xác minh đã được gửi tới hộp thư của bạn.',
      });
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

  // Signs in, links, or creates an account from a Google ID token. Linking by
  // email is safe because Google verified it; if this email was never verified
  // here, its password could belong to whoever registered it first, so the
  // password and its sessions are dropped (the owner can set one again with
  // "forgot password").
  async loginWithGoogle(dto: GoogleLoginDto) {
    if (!this.google.isConfigured()) {
      throw new ServiceUnavailableException(
        'Đăng nhập bằng Google tạm thời chưa hoạt động. Vui lòng dùng email và mật khẩu.',
      );
    }
    const identity = await this.google.verify(dto.idToken);
    if (!identity) {
      throw new UnauthorizedException(
        'Không xác thực được tài khoản Google. Vui lòng thử lại.',
      );
    }
    if (!identity.emailVerified) {
      throw new BadRequestException(
        'Email của tài khoản Google này chưa được xác minh.',
      );
    }
    const email = identity.email.trim().toLowerCase();
    const inactive = new UnauthorizedException(
      'Tài khoản này đã bị khoá hoặc đã xoá.',
    );

    let user = await this.prisma.user.findUnique({
      where: { googleId: identity.googleId },
    });
    let isNewUser = false;
    if (user) {
      if (!user.isActive || user.deletedAt) throw inactive;
    } else {
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing) {
        if (!existing.isActive || existing.deletedAt) throw inactive;
        if (existing.googleId) {
          throw new ConflictException(
            'Email này đã liên kết với một tài khoản Google khác.',
          );
        }
        const now = this.currentSecond();
        const unverifiedPassword =
          !existing.emailVerifiedAt && existing.passwordHash !== null;
        user = await this.prisma.user.update({
          where: { id: existing.id },
          data: {
            googleId: identity.googleId,
            emailVerifiedAt: existing.emailVerifiedAt ?? now,
            ...(unverifiedPassword && {
              passwordHash: null,
              hashedRefreshToken: null,
              passwordChangedAt: now,
            }),
          },
        });
      } else {
        const role =
          dto.role === UserRole.SHOP_OWNER
            ? UserRole.SHOP_OWNER
            : UserRole.USER;
        user = await this.prisma.user.create({
          data: {
            email,
            passwordHash: null,
            fullName: (identity.name?.trim() || email.split('@')[0]).slice(
              0,
              150,
            ),
            role,
            authProvider: AuthProvider.GOOGLE,
            googleId: identity.googleId,
            emailVerifiedAt: this.currentSecond(),
            businessName:
              role === UserRole.SHOP_OWNER
                ? dto.businessName?.trim() || null
                : null,
          },
        });
        isNewUser = true;
      }
    }

    const tokens = await this.issueTokens(user.id, user.email, user.role);
    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      isNewUser,
      ...tokens,
    };
  }

  async getMyProfile(userId: string) {
    const profile = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        authProvider: true,
        businessName: true,
        isVerifiedOwner: true,
        tasteProfile: true,
        createdAt: true,
        passwordHash: true,
      },
    });
    if (!profile) return null;
    // The app hides password fields for Google-only accounts.
    const { passwordHash, ...rest } = profile;
    return { ...rest, hasPassword: passwordHash !== null };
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

      if (
        !user ||
        !user.isActive ||
        !user.emailVerifiedAt ||
        !user.hashedRefreshToken
      ) {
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
    await this.assertHasPassword(userId);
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

  // Same answer whether or not the email is registered, so the endpoint can't
  // be used to find out who has an account.
  async requestPasswordReset(dto: ForgotPasswordDto) {
    if (!this.emailCodes.isAvailable()) {
      throw new ServiceUnavailableException(
        'Chức năng quên mật khẩu tạm thời chưa hoạt động. Vui lòng thử lại sau.',
      );
    }
    const user = await this.findActiveUserByEmail(dto.email);
    if (user) await this.emailCodes.send(user, EmailCodePurpose.PASSWORD_RESET);

    return {
      success: true,
      message: `Nếu email này đã đăng ký, mã xác nhận sẽ được gửi tới hộp thư trong ít phút. Mã có hiệu lực ${EMAIL_CODE_TTL_MINUTES} phút.`,
    };
  }

  // Signs the user in with the new password and signs out every other session,
  // like changePassword. Errors are 400s (a 401 would make the app refresh).
  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.findActiveUserByEmail(dto.email);
    if (!user) throw invalidCodeError();
    const codeId = await this.emailCodes.check(
      user.id,
      EmailCodePurpose.PASSWORD_RESET,
      dto.code,
    );

    const now = this.currentSecond();
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction(async (tx) => {
      await this.emailCodes.markUsed(tx, codeId);
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          passwordChangedAt: now,
          hashedRefreshToken: null,
          // The code reached this inbox, so the user owns the email.
          emailVerifiedAt: user.emailVerifiedAt ?? now,
        },
      });
    });

    return {
      success: true,
      message:
        'Đặt lại mật khẩu thành công. Các thiết bị khác đã được đăng xuất.',
      ...(await this.signIn(user)),
    };
  }

  // The code sent at signup (or at a login before verification); answers
  // like login.
  async verifyEmail(dto: VerifyEmailDto) {
    const user = await this.findActiveUserByEmail(dto.email);
    if (!user) throw invalidCodeError();
    if (user.emailVerifiedAt) {
      throw new BadRequestException(
        'Email này đã được xác minh. Vui lòng đăng nhập.',
      );
    }
    const codeId = await this.emailCodes.check(
      user.id,
      EmailCodePurpose.EMAIL_VERIFICATION,
      dto.code,
    );
    await this.prisma.$transaction(async (tx) => {
      await this.emailCodes.markUsed(tx, codeId);
      await tx.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: this.currentSecond() },
      });
    });

    return {
      success: true,
      message: 'Xác minh email thành công. Chào mừng bạn đến với Gu Hà Nội!',
      ...(await this.signIn(user)),
    };
  }

  // Same answer for every email, like forgot-password.
  async resendVerification(dto: ResendVerificationDto) {
    const user = await this.findActiveUserByEmail(dto.email);
    if (user && !user.emailVerifiedAt) {
      await this.emailCodes.send(user, EmailCodePurpose.EMAIL_VERIFICATION);
    }
    return {
      success: true,
      message: `Nếu email này đang chờ xác minh, mã mới sẽ được gửi tới hộp thư trong ít phút. Mã có hiệu lực ${EMAIL_CODE_TTL_MINUTES} phút.`,
    };
  }

  private async findActiveUserByEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return user?.isActive && !user.deletedAt ? user : null;
  }

  private async signIn(user: {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
  }) {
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

  // Store requirement: users can delete their account from the app. The row is
  // kept (reviews and audit logs reference it) but personal data is removed.
  // Google-only accounts have no password; the valid JWT is the confirmation.
  async deleteMyAccount(userId: string, dto: DeleteAccountDto) {
    const account = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (account?.passwordHash && !dto.password) {
      throw new BadRequestException(
        'Vui lòng nhập mật khẩu để xác nhận xoá tài khoản',
      );
    }
    const user = account?.passwordHash
      ? await this.verifyPasswordOrThrow(userId, dto.password!)
      : await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại.');
    }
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

  private async assertHasPassword(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (user && !user.passwordHash) {
      throw new BadRequestException(
        'Tài khoản đăng nhập bằng Google chưa có mật khẩu. Dùng "Quên mật khẩu" ở màn đăng nhập để đặt mật khẩu.',
      );
    }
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
      // Short-lived: a leaked access token stays usable after logout until it
      // expires. The app refreshes on 401, so users don't notice.
      this.jwtService.signAsync(payload, {
        secret: this.accessSecret,
        expiresIn: '15m',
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
    return this.matchesHash(this.hashRefreshToken(token), storedHash);
  }

  private matchesHash(candidateHex: string, storedHex: string): boolean {
    const candidate = Buffer.from(candidateHex, 'hex');
    const stored = Buffer.from(storedHex, 'hex');
    return (
      candidate.length === stored.length && timingSafeEqual(candidate, stored)
    );
  }
}

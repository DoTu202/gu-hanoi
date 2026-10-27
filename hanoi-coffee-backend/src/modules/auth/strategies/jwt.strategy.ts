import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { getJwtAccessSecret } from '../../../config/jwt.config.js';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number; // Seconds since epoch, added by jsonwebtoken.
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getJwtAccessSecret(),
    });
  }

  // Passport assigns this result to request.user.
  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        passwordChangedAt: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException(
        'Tài khoản không tồn tại hoặc đã bị vô hiệu hóa.',
      );
    }

    // Tokens issued before the last password change belong to old sessions.
    const { passwordChangedAt, ...activeUser } = user;
    if (
      passwordChangedAt &&
      (payload.iat ?? 0) * 1000 < passwordChangedAt.getTime()
    ) {
      throw new UnauthorizedException(
        'Mật khẩu đã được thay đổi. Vui lòng đăng nhập lại.',
      );
    }

    return activeUser;
  }
}

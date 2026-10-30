import { BadRequestException, Injectable } from '@nestjs/common';
import { EmailCodePurpose, Prisma } from '@prisma/client';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { buildEmailCodeMessage } from './email-code-templates.js';

export const EMAIL_CODE_TTL_MINUTES = 10;
export const EMAIL_CODE_RESEND_COOLDOWN_MS = 60_000;
export const EMAIL_CODE_MAX_ATTEMPTS = 5;

// 6-digit codes sent by email, for "forgot password" and email verification.
// Only a SHA-256 of `userId:code` is stored, one live code per user and
// purpose. Every error is a 400: a 401 would make the app refresh its token.
@Injectable()
export class EmailCodeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  isAvailable(): boolean {
    return this.mail.isConfigured();
  }

  /** Replaces the live code and emails a new one, at most once a minute. */
  async send(
    user: { id: string; email: string; fullName: string },
    purpose: EmailCodePurpose,
  ): Promise<void> {
    const latest = await this.prisma.emailCode.findFirst({
      where: { userId: user.id, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (
      latest &&
      Date.now() - latest.createdAt.getTime() < EMAIL_CODE_RESEND_COOLDOWN_MS
    ) {
      return;
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.prisma.$transaction([
      this.prisma.emailCode.deleteMany({
        where: { userId: user.id, purpose, consumedAt: null },
      }),
      this.prisma.emailCode.create({
        data: {
          userId: user.id,
          purpose,
          codeHash: hashCode(user.id, code),
          expiresAt: new Date(Date.now() + EMAIL_CODE_TTL_MINUTES * 60_000),
        },
      }),
    ]);

    // Not awaited: waiting for Gmail would make registered emails answer
    // slower than unknown ones. MailService never throws.
    void this.mail.send(
      buildEmailCodeMessage({
        purpose,
        to: user.email,
        fullName: user.fullName,
        code,
        validMinutes: EMAIL_CODE_TTL_MINUTES,
      }),
    );
  }

  /**
   * Checks the code and returns its id for `markUsed`. The attempt is counted
   * before the check, atomically, so parallel guesses can't pass the limit.
   */
  async check(
    userId: string,
    purpose: EmailCodePurpose,
    code: string,
  ): Promise<string> {
    const record = await this.prisma.emailCode.findFirst({
      where: {
        userId,
        purpose,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) throw invalidCodeError();

    const counted = await this.prisma.emailCode.updateMany({
      where: {
        id: record.id,
        consumedAt: null,
        attempts: { lt: EMAIL_CODE_MAX_ATTEMPTS },
      },
      data: { attempts: { increment: 1 } },
    });
    if (counted.count === 0) {
      throw new BadRequestException(
        'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.',
      );
    }
    const candidate = Buffer.from(hashCode(userId, code), 'hex');
    const stored = Buffer.from(record.codeHash, 'hex');
    if (
      candidate.length !== stored.length ||
      !timingSafeEqual(candidate, stored)
    ) {
      throw invalidCodeError();
    }
    return record.id;
  }

  /** Use inside the transaction that applies the code, so it works only once. */
  async markUsed(tx: Prisma.TransactionClient, codeId: string): Promise<void> {
    const consumed = await tx.emailCode.updateMany({
      where: { id: codeId, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (consumed.count === 0) throw invalidCodeError();
  }
}

export const invalidCodeError = () =>
  new BadRequestException('Mã xác nhận không đúng hoặc đã hết hạn.');

function hashCode(userId: string, code: string): string {
  return createHash('sha256').update(`${userId}:${code}`).digest('hex');
}

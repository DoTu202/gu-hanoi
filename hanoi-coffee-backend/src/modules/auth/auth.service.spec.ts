import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { ModerationStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { GoogleTokenVerifier } from './google-token.verifier.js';
import { EmailCodeService } from './email-code.service.js';

const mockTx = {
  user: { update: vi.fn() },
  emailCode: { updateMany: vi.fn() },
  userTasteProfile: { deleteMany: vi.fn() },
  userShopInteraction: { deleteMany: vi.fn() },
  chatConversation: { deleteMany: vi.fn() },
  deviceToken: { deleteMany: vi.fn() },
  notification: { deleteMany: vi.fn() },
  coffeeShop: { updateMany: vi.fn() },
  shopModerationRequest: { findMany: vi.fn(), updateMany: vi.fn() },
  moderationAuditLog: { createMany: vi.fn() },
};

const mockPrisma = {
  user: { findUnique: vi.fn(), update: vi.fn(), create: vi.fn() },
  emailCode: {
    findFirst: vi.fn(),
    deleteMany: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  // Callback form gets the mock tx; array form (batched writes) just resolves them.
  $transaction: vi.fn(
    (arg: ((tx: typeof mockTx) => Promise<unknown>) | Promise<unknown>[]) =>
      Array.isArray(arg) ? Promise.all(arg) : arg(mockTx),
  ),
};

const mockGoogle = {
  isConfigured: vi.fn().mockReturnValue(true),
  verify: vi.fn(),
};

const mockMail = {
  isConfigured: vi.fn().mockReturnValue(true),
  send: vi.fn().mockResolvedValue(true),
};

const mockJwt: Record<string, ReturnType<typeof vi.fn>> = {
  signAsync: vi.fn().mockResolvedValue('signed.jwt.token'),
};

describe('AuthService', () => {
  let service: AuthService;
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await bcrypt.hash('Correct123!', 4);
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    mockTx.shopModerationRequest.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
        { provide: MailService, useValue: mockMail },
        { provide: GoogleTokenVerifier, useValue: mockGoogle },
        // Real code logic over the mocked Prisma and mail.
        EmailCodeService,
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  const userRow = (overrides: Record<string, unknown> = {}) => ({
    id: 'user-1',
    email: 'u@test.vn',
    role: UserRole.USER,
    passwordHash,
    ...overrides,
  });

  describe('changePassword()', () => {
    it('ném BadRequestException (không phải 401) khi mật khẩu hiện tại sai', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userRow());

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'Wrong123!',
          newPassword: 'NewPass123!',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.user.update).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi mật khẩu mới trùng mật khẩu cũ', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userRow());

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'Correct123!',
          newPassword: 'Correct123!',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('đổi mật khẩu, thu hồi refresh token cũ và trả token mới', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userRow());

      const result = await service.changePassword('user-1', {
        currentPassword: 'Correct123!',
        newPassword: 'NewPass123!',
      });

      const firstUpdate = mockPrisma.user.update.mock.calls[0][0].data;
      expect(
        await bcrypt.compare('NewPass123!', firstUpdate.passwordHash),
      ).toBe(true);
      expect(firstUpdate.hashedRefreshToken).toBeNull();
      expect(firstUpdate.passwordChangedAt.getMilliseconds()).toBe(0);
      expect(result.accessToken).toBe('signed.jwt.token');
    });
  });

  describe('deleteMyAccount()', () => {
    it('ném ForbiddenException với tài khoản ADMIN', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ role: UserRole.ADMIN }),
      );

      await expect(
        service.deleteMyAccount('user-1', { password: 'Correct123!' }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('ẩn danh dữ liệu cá nhân và huỷ đơn đang mở kèm audit log', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ role: UserRole.SHOP_OWNER }),
      );
      mockTx.shopModerationRequest.findMany.mockResolvedValue([
        { id: 'req-1', status: ModerationStatus.PENDING },
      ]);

      const result = await service.deleteMyAccount('user-1', {
        password: 'Correct123!',
      });

      expect(result.success).toBe(true);
      const data = mockTx.user.update.mock.calls[0][0].data;
      expect(data).toMatchObject({
        email: 'deleted-user-1@deleted.hanoicoffee.local',
        passwordHash: null,
        isActive: false,
      });
      expect(data.deletedAt).toBeInstanceOf(Date);
      expect(mockTx.userShopInteraction.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      });
      expect(mockTx.coffeeShop.updateMany).toHaveBeenCalledWith({
        where: { ownerId: 'user-1' },
        data: { ownerId: null },
      });
      expect(mockTx.moderationAuditLog.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            requestId: 'req-1',
            newStatus: ModerationStatus.CANCELLED,
          }),
        ],
      });
    });
  });

  describe('updateMyProfile()', () => {
    it('ném BadRequestException khi không có trường nào', async () => {
      await expect(service.updateMyProfile('user-1', {})).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('requestPasswordReset()', () => {
    const activeUser = {
      id: 'user-1',
      email: 'u@test.vn',
      fullName: 'Gu User',
      isActive: true,
      deletedAt: null,
    };

    it('gửi mã 6 số, chỉ lưu bản băm, hết hạn sau 10 phút', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(activeUser);
      mockPrisma.emailCode.findFirst.mockResolvedValue(null);

      const res = await service.requestPasswordReset({ email: ' U@Test.vn ' });

      expect(res.success).toBe(true);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { email: 'u@test.vn' } }),
      );
      const mail = mockMail.send.mock.calls[0][0];
      const code = /\b(\d{6})\b/.exec(mail.text)![1];
      const saved = mockPrisma.emailCode.create.mock.calls[0][0].data;
      expect(saved.codeHash).toMatch(/^[0-9a-f]{64}$/);
      expect(saved.codeHash).not.toContain(code);
      const ttl = saved.expiresAt.getTime() - Date.now();
      expect(ttl).toBeGreaterThan(9 * 60_000);
      expect(ttl).toBeLessThanOrEqual(10 * 60_000);
      // Older unused codes are replaced.
      expect(mockPrisma.emailCode.deleteMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
          purpose: 'PASSWORD_RESET',
          consumedAt: null,
        },
      });
    });

    it('email chưa đăng ký: trả cùng thông báo, không gửi gì', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(activeUser);
      mockPrisma.emailCode.findFirst.mockResolvedValue(null);
      const known = await service.requestPasswordReset({ email: 'u@test.vn' });

      vi.clearAllMocks();
      mockPrisma.user.findUnique.mockResolvedValue(null);
      const unknown = await service.requestPasswordReset({
        email: 'nobody@test.vn',
      });

      expect(unknown).toEqual(known);
      expect(mockMail.send).not.toHaveBeenCalled();
      expect(mockPrisma.emailCode.create).not.toHaveBeenCalled();
    });

    it('tài khoản đã xoá hoặc bị khoá không nhận mã', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...activeUser,
        isActive: false,
      });
      await service.requestPasswordReset({ email: 'u@test.vn' });
      expect(mockMail.send).not.toHaveBeenCalled();
    });

    it('không gửi lại khi mã trước mới gửi chưa tới 60 giây', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(activeUser);
      mockPrisma.emailCode.findFirst.mockResolvedValue({
        createdAt: new Date(Date.now() - 20_000),
      });

      await service.requestPasswordReset({ email: 'u@test.vn' });

      expect(mockMail.send).not.toHaveBeenCalled();
      expect(mockPrisma.emailCode.create).not.toHaveBeenCalled();
    });

    it('chưa cấu hình gửi email trên production thì báo 503', async () => {
      mockMail.isConfigured.mockReturnValueOnce(false);
      await expect(
        service.requestPasswordReset({ email: 'u@test.vn' }),
      ).rejects.toThrow(/tạm thời chưa hoạt động/);
    });
  });

  describe('resetPassword()', () => {
    // Issue a real code through requestPasswordReset, then read it from the email.
    const issueCode = async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'u@test.vn',
        fullName: 'Gu User',
        isActive: true,
        deletedAt: null,
      });
      mockPrisma.emailCode.findFirst.mockResolvedValue(null);
      await service.requestPasswordReset({ email: 'u@test.vn' });
      const code = /\b(\d{6})\b/.exec(mockMail.send.mock.calls[0][0].text)![1];
      const { codeHash } = mockPrisma.emailCode.create.mock.calls[0][0].data;
      vi.clearAllMocks();
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ fullName: 'Gu User', isActive: true, deletedAt: null }),
      );
      mockPrisma.emailCode.findFirst.mockResolvedValue({
        id: 'code-1',
        codeHash,
      });
      mockPrisma.emailCode.updateMany.mockResolvedValue({ count: 1 });
      mockTx.emailCode.updateMany.mockResolvedValue({ count: 1 });
      return code;
    };
    const wrong = (code: string) =>
      String((Number(code) + 1) % 1_000_000).padStart(6, '0');

    it('đúng mã: đổi mật khẩu, đăng xuất thiết bị khác, xác minh email, trả token', async () => {
      const code = await issueCode();

      const res = await service.resetPassword({
        email: 'U@test.vn',
        code,
        newPassword: 'MatKhauMoi1',
      });

      expect(res.accessToken).toBe('signed.jwt.token');
      const data = mockTx.user.update.mock.calls[0][0].data;
      expect(await bcrypt.compare('MatKhauMoi1', data.passwordHash)).toBe(true);
      expect(data.hashedRefreshToken).toBeNull();
      expect(data.passwordChangedAt.getMilliseconds()).toBe(0);
      expect(data.emailVerifiedAt).toBeInstanceOf(Date);
      expect(mockTx.emailCode.updateMany).toHaveBeenCalledWith({
        where: { id: 'code-1', consumedAt: null },
        data: { consumedAt: expect.any(Date) },
      });
    });

    it('sai mã: 400, đã tính lượt thử, không đổi mật khẩu', async () => {
      const code = await issueCode();

      await expect(
        service.resetPassword({
          email: 'u@test.vn',
          code: wrong(code),
          newPassword: 'MatKhauMoi1',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.emailCode.updateMany).toHaveBeenCalledWith({
        where: { id: 'code-1', consumedAt: null, attempts: { lt: 5 } },
        data: { attempts: { increment: 1 } },
      });
      expect(mockTx.user.update).not.toHaveBeenCalled();
    });

    it('đã sai 5 lần thì mã bị khoá, kể cả khi nhập đúng', async () => {
      const code = await issueCode();
      mockPrisma.emailCode.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.resetPassword({
          email: 'u@test.vn',
          code,
          newPassword: 'MatKhauMoi1',
        }),
      ).rejects.toThrow(/quá nhiều lần/);
      expect(mockTx.user.update).not.toHaveBeenCalled();
    });

    it('không có mã còn hạn, hoặc email không tồn tại: cùng một lỗi 400', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ isActive: true, deletedAt: null }),
      );
      mockPrisma.emailCode.findFirst.mockResolvedValue(null);
      const expired = service.resetPassword({
        email: 'u@test.vn',
        code: '123456',
        newPassword: 'MatKhauMoi1',
      });
      await expect(expired).rejects.toThrow(
        'Mã xác nhận không đúng hoặc đã hết hạn.',
      );

      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.resetPassword({
          email: 'x@test.vn',
          code: '123456',
          newPassword: 'MatKhauMoi1',
        }),
      ).rejects.toThrow('Mã xác nhận không đúng hoặc đã hết hạn.');
    });
  });
  describe('xác minh email khi đăng ký', () => {
    const dto = {
      email: ' New@Gu.VN ',
      password: 'MatKhau123',
      fullName: ' Gu Mới ',
    };
    const sentCode = () =>
      /\b(\d{6})\b/.exec(mockMail.send.mock.calls.at(-1)![0].text)![1];

    beforeEach(() => {
      mockPrisma.emailCode.findFirst.mockResolvedValue(null);
      mockPrisma.user.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'new-1', ...data }),
      );
      mockPrisma.user.update.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'old-1', email: 'new@gu.vn', ...data }),
      );
    });

    it('đăng ký: chưa cấp token, gửi mã xác minh tới email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const res = await service.register(dto);

      expect(res).toMatchObject({
        verificationRequired: true,
        email: 'new@gu.vn',
      });
      expect(res).not.toHaveProperty('accessToken');
      expect(mockJwt.signAsync).not.toHaveBeenCalled();
      const mail = mockMail.send.mock.calls[0][0];
      expect(mail.to).toBe('new@gu.vn');
      expect(mail.subject).toMatch(/xác minh email/);
      expect(mockPrisma.emailCode.create.mock.calls[0][0].data.purpose).toBe(
        'EMAIL_VERIFICATION',
      );
    });

    it('email đã có tài khoản chưa xác minh: lần đăng ký mới thay thế (người đọc được hộp thư mới vào được)', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ id: 'old-1', emailVerifiedAt: null, googleId: null }),
      );

      await service.register(dto);

      expect(mockPrisma.user.create).not.toHaveBeenCalled();
      const data = mockPrisma.user.update.mock.calls[0][0].data;
      expect(data.fullName).toBe('Gu Mới');
      expect(await bcrypt.compare('MatKhau123', data.passwordHash)).toBe(true);
    });

    it('email đã xác minh hoặc gắn Google thì 409', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ emailVerifiedAt: new Date() }),
      );
      await expect(service.register(dto)).rejects.toThrow(/đã được đăng ký/);

      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ emailVerifiedAt: null, googleId: 'g-1' }),
      );
      await expect(service.register(dto)).rejects.toThrow(/đã được đăng ký/);
    });

    it('production chưa cấu hình gửi email thì không cho đăng ký (503)', async () => {
      mockMail.isConfigured.mockReturnValueOnce(false);
      await expect(service.register(dto)).rejects.toThrow(
        /tạm thời chưa hoạt động/,
      );
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('đăng nhập đúng mật khẩu nhưng chưa xác minh: 403 EMAIL_NOT_VERIFIED và gửi mã', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ fullName: 'Gu', emailVerifiedAt: null }),
      );

      const error = await service
        .login({ email: 'u@test.vn', password: 'Correct123!' })
        .catch((e: ForbiddenException) => e);

      expect(error).toBeInstanceOf(ForbiddenException);
      expect((error as ForbiddenException).getResponse()).toMatchObject({
        error: 'EMAIL_NOT_VERIFIED',
        email: 'u@test.vn',
      });
      expect(mockMail.send).toHaveBeenCalled();
      expect(mockJwt.signAsync).not.toHaveBeenCalled();
    });

    it('sai mật khẩu thì không gửi mã (người lạ không spam được email)', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ emailVerifiedAt: null }),
      );
      await expect(
        service.login({ email: 'u@test.vn', password: 'Wrong123!' }),
      ).rejects.toThrow(UnauthorizedException);
      expect(mockMail.send).not.toHaveBeenCalled();
    });

    it('nhập đúng mã: xác minh email và đăng nhập', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await service.register(dto);
      const code = sentCode();
      const { codeHash } = mockPrisma.emailCode.create.mock.calls[0][0].data;

      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({
          id: 'new-1',
          isActive: true,
          deletedAt: null,
          emailVerifiedAt: null,
        }),
      );
      mockPrisma.emailCode.findFirst.mockResolvedValue({
        id: 'code-v',
        codeHash,
      });
      mockPrisma.emailCode.updateMany.mockResolvedValue({ count: 1 });
      mockTx.emailCode.updateMany.mockResolvedValue({ count: 1 });

      const res = await service.verifyEmail({ email: 'new@gu.vn', code });

      expect(res.accessToken).toBe('signed.jwt.token');
      expect(
        mockTx.user.update.mock.calls[0][0].data.emailVerifiedAt,
      ).toBeInstanceOf(Date);
    });

    it('mã sai hoặc đã xác minh rồi: 400', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({
          isActive: true,
          deletedAt: null,
          emailVerifiedAt: new Date(),
        }),
      );
      await expect(
        service.verifyEmail({ email: 'u@test.vn', code: '123456' }),
      ).rejects.toThrow(/đã được xác minh/);

      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({ isActive: true, deletedAt: null, emailVerifiedAt: null }),
      );
      mockPrisma.emailCode.findFirst.mockResolvedValue(null);
      await expect(
        service.verifyEmail({ email: 'u@test.vn', code: '123456' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('gửi lại mã: chỉ gửi cho tài khoản đang chờ xác minh, cùng một câu trả lời', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({
          fullName: 'Gu',
          isActive: true,
          deletedAt: null,
          emailVerifiedAt: null,
        }),
      );
      const pending = await service.resendVerification({ email: 'u@test.vn' });
      expect(mockMail.send).toHaveBeenCalledTimes(1);

      mockPrisma.user.findUnique.mockResolvedValue(null);
      const unknown = await service.resendVerification({ email: 'x@test.vn' });
      expect(unknown).toEqual(pending);
      expect(mockMail.send).toHaveBeenCalledTimes(1);
    });

    it('refresh token của tài khoản chưa xác minh bị từ chối', async () => {
      mockJwt.verifyAsync = vi.fn().mockResolvedValue({ sub: 'user-1' });
      mockPrisma.user.findUnique.mockResolvedValue(
        userRow({
          isActive: true,
          emailVerifiedAt: null,
          hashedRefreshToken: 'x',
        }),
      );
      await expect(
        service.refreshTokens({ refreshToken: 'r' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('loginWithGoogle()', () => {
    const identity = {
      googleId: 'g-123',
      email: 'Me@Gmail.com',
      emailVerified: true,
      name: 'Gu Google',
    };
    const byGoogleId = (row: unknown) =>
      mockPrisma.user.findUnique.mockImplementation(({ where }) =>
        Promise.resolve(where.googleId ? row : null),
      );

    beforeEach(() => {
      mockGoogle.verify.mockResolvedValue(identity);
      mockPrisma.user.update.mockImplementation(({ data }) =>
        Promise.resolve({ ...userRow(), ...data }),
      );
    });

    it('đã liên kết Google: đăng nhập luôn', async () => {
      byGoogleId(userRow({ googleId: 'g-123', isActive: true }));

      const res = await service.loginWithGoogle({ idToken: 't' });

      expect(res.isNewUser).toBe(false);
      expect(res.accessToken).toBe('signed.jwt.token');
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('tài khoản mới: tạo không mật khẩu, email đã xác minh, theo vai trò đã chọn', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'new-1', ...data }),
      );

      const res = await service.loginWithGoogle({
        idToken: 't',
        role: UserRole.SHOP_OWNER,
        businessName: ' Nomi ',
      });

      const data = mockPrisma.user.create.mock.calls[0][0].data;
      expect(data).toMatchObject({
        email: 'me@gmail.com',
        passwordHash: null,
        googleId: 'g-123',
        authProvider: 'GOOGLE',
        role: UserRole.SHOP_OWNER,
        businessName: 'Nomi',
        fullName: 'Gu Google',
      });
      expect(data.emailVerifiedAt).toBeInstanceOf(Date);
      expect(res.isNewUser).toBe(true);
    });

    it('trùng email đã xác minh: liên kết Google, giữ nguyên mật khẩu', async () => {
      const existing = userRow({ isActive: true, emailVerifiedAt: new Date() });
      mockPrisma.user.findUnique.mockImplementation(({ where }) =>
        Promise.resolve(where.email ? existing : null),
      );

      await service.loginWithGoogle({ idToken: 't' });

      const data = mockPrisma.user.update.mock.calls[0][0].data;
      expect(data.googleId).toBe('g-123');
      expect(data).not.toHaveProperty('passwordHash');
    });

    it('trùng email chưa từng xác minh: xoá mật khẩu và đăng xuất các phiên cũ', async () => {
      const existing = userRow({ isActive: true, emailVerifiedAt: null });
      mockPrisma.user.findUnique.mockImplementation(({ where }) =>
        Promise.resolve(where.email ? existing : null),
      );

      await service.loginWithGoogle({ idToken: 't' });

      const data = mockPrisma.user.update.mock.calls[0][0].data;
      expect(data).toMatchObject({
        googleId: 'g-123',
        passwordHash: null,
        hashedRefreshToken: null,
      });
      expect(data.passwordChangedAt).toBeInstanceOf(Date);
      expect(data.emailVerifiedAt).toBeInstanceOf(Date);
    });

    it('email đã gắn với Google khác thì 409', async () => {
      mockPrisma.user.findUnique.mockImplementation(({ where }) =>
        Promise.resolve(
          where.email ? userRow({ isActive: true, googleId: 'g-other' }) : null,
        ),
      );
      await expect(service.loginWithGoogle({ idToken: 't' })).rejects.toThrow(
        /tài khoản Google khác/,
      );
    });

    it('token giả: 401; email Google chưa xác minh: 400; tài khoản bị khoá: 401', async () => {
      mockGoogle.verify.mockResolvedValueOnce(null);
      await expect(service.loginWithGoogle({ idToken: 'x' })).rejects.toThrow(
        UnauthorizedException,
      );

      mockGoogle.verify.mockResolvedValueOnce({
        ...identity,
        emailVerified: false,
      });
      await expect(service.loginWithGoogle({ idToken: 'x' })).rejects.toThrow(
        BadRequestException,
      );

      byGoogleId(userRow({ isActive: false }));
      await expect(service.loginWithGoogle({ idToken: 'x' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('chưa cấu hình GOOGLE_CLIENT_IDS thì 503', async () => {
      mockGoogle.isConfigured.mockReturnValueOnce(false);
      await expect(service.loginWithGoogle({ idToken: 't' })).rejects.toThrow(
        /tạm thời chưa hoạt động/,
      );
      expect(mockGoogle.verify).not.toHaveBeenCalled();
    });
  });

  describe('tài khoản chỉ đăng nhập bằng Google (không có mật khẩu)', () => {
    const googleOnly = () =>
      userRow({ passwordHash: null, googleId: 'g-1', isActive: true });

    it('đăng nhập bằng mật khẩu: nhắc dùng Google hoặc Quên mật khẩu', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(googleOnly());
      await expect(
        service.login({ email: 'u@test.vn', password: 'bất kỳ' }),
      ).rejects.toThrow(/đăng nhập bằng Google/);
    });

    it('đổi mật khẩu: 400 kèm hướng dẫn đặt mật khẩu', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(googleOnly());
      await expect(
        service.changePassword('user-1', {
          currentPassword: 'x',
          newPassword: 'MatKhauMoi9',
        }),
      ).rejects.toThrow(/Quên mật khẩu/);
    });

    it('xoá tài khoản không cần mật khẩu', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(googleOnly());
      await service.deleteMyAccount('user-1', {});
      expect(mockTx.user.update).toHaveBeenCalled();
    });

    it('tài khoản có mật khẩu thì xoá vẫn phải nhập mật khẩu', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(userRow());
      await expect(service.deleteMyAccount('user-1', {})).rejects.toThrow(
        BadRequestException,
      );
      expect(mockTx.user.update).not.toHaveBeenCalled();
    });

    it('hồ sơ trả hasPassword, không bao giờ trả hash', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        passwordHash: null,
        authProvider: 'GOOGLE',
      });
      const profile = await service.getMyProfile('user-1');
      expect(profile).toEqual({
        id: 'user-1',
        authProvider: 'GOOGLE',
        hasPassword: false,
      });
    });
  });
});

describe('JwtStrategy', () => {
  const strategy = new JwtStrategy(mockPrisma as unknown as PrismaService);
  const changedAt = new Date('2026-10-26T10:00:00.000Z');
  const payload = { sub: 'user-1', email: 'u@test.vn', role: 'USER' };

  beforeEach(() => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'u@test.vn',
      fullName: 'U',
      role: UserRole.USER,
      isActive: true,
      passwordChangedAt: changedAt,
    });
  });

  it('từ chối access token cấp trước lần đổi mật khẩu', async () => {
    await expect(
      strategy.validate({ ...payload, iat: changedAt.getTime() / 1000 - 1 }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('chấp nhận token cấp cùng giây đổi mật khẩu và không lộ passwordChangedAt', async () => {
    const user = await strategy.validate({
      ...payload,
      iat: changedAt.getTime() / 1000,
    });

    expect(user.id).toBe('user-1');
    expect(user).not.toHaveProperty('passwordChangedAt');
  });
});

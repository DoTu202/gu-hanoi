import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

/**
 * Creates the first ADMIN account (production has no demo accounts).
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='…' npm run admin:create
 *   # on a server without tsx, after `npm run build`:
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… node dist/prisma/create-admin.js
 *
 * Idempotent: an existing admin with that email is left as is (password unchanged).
 * An existing non-admin account is never promoted silently; use the admin screens.
 */
const MIN_PASSWORD_LENGTH = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(message: string): never {
  console.error(`Không tạo được Admin: ${message}`);
  process.exit(1);
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || 'Quản trị viên';

  if (!email || !EMAIL_PATTERN.test(email)) {
    fail('ADMIN_EMAIL thiếu hoặc không hợp lệ.');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    fail(`ADMIN_PASSWORD phải có tối thiểu ${MIN_PASSWORD_LENGTH} ký tự.`);
  }
  if (password === 'Password@123') {
    fail('ADMIN_PASSWORD không được dùng mật khẩu demo.');
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) fail('thiếu DATABASE_URL.');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { role: true },
    });
    if (existing?.role === UserRole.ADMIN) {
      console.log(`Admin ${email} đã tồn tại, không thay đổi gì.`);
      return;
    }
    if (existing) {
      fail(
        `${email} đã là tài khoản ${existing.role}. Đổi vai trò trong màn Quản trị thay vì ghi đè.`,
      );
    }

    await prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 10),
        fullName,
        role: UserRole.ADMIN,
        // Created by the operator, so the email counts as verified.
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`Đã tạo Admin ${email}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Lỗi khi tạo Admin:', error);
  process.exit(1);
});

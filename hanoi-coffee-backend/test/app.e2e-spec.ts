import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * End-to-end tests require a running server and database.
 *
 * Start them before running:
 *   docker compose up -d
 *   npm run test:e2e
 */
describe('Auth API (e2e)', () => {
  let app: INestApplication<any>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/v1/auth/register → 201 tạo tài khoản USER', async () => {
    const uniqueEmail = `test_${Date.now()}@gmail.com`;

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: uniqueEmail,
        password: 'Test1234!',
        fullName: 'Nguyễn Test',
        role: 'USER',
      })
      .expect(201);

    expect(res.body.user.email).toBe(uniqueEmail);
    expect(res.body.user.role).toBe('USER');
    expect(res.body.accessToken).toBeDefined();
  });

  it('POST /api/v1/auth/register → 409 khi email trùng', async () => {
    const email = `dup_${Date.now()}@gmail.com`;

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'Test1234!', fullName: 'User A', role: 'USER' });

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'Other123!', fullName: 'User B', role: 'USER' })
      .expect(409);
  });

  it('POST /api/v1/auth/register → 400 khi thiếu field bắt buộc', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'no-password@test.com' })
      .expect(400);
  });

  it('POST /api/v1/auth/login → 200 trả về token', async () => {
    const email = `login_${Date.now()}@gmail.com`;

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'Test1234!', fullName: 'Login User', role: 'USER' });

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'Test1234!' })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.role).toBe('USER');
  });

  it('POST /api/v1/auth/login → 401 sai mật khẩu', async () => {
    const email = `wrongpw_${Date.now()}@gmail.com`;

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'Correct123!', fullName: 'User C', role: 'USER' });

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'SaiMatKhau!' })
      .expect(401);
  });
});

describe('Shops API (e2e)', () => {
  let app: INestApplication<any>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/shops/styles → 200 trả về danh sách phong cách', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/shops/styles')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /api/v1/shops/nearby → 200 với tọa độ hợp lệ', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/shops/nearby')
      .query({ lat: 21.0285, lng: 105.8542, radiusMeters: 5000 })
      .expect(200);

    expect(res.body.count).toBeDefined();
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.center.lat).toBe(21.0285);
  });

  it('GET /api/v1/shops/nearby → 400 khi thiếu lat/lng', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/shops/nearby')
      .expect(400);
  });

  it('GET /api/v1/shops/nearby → 400 khi lat ngoài range (-90 đến 90)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/shops/nearby')
      .query({ lat: 999, lng: 105.8542 })
      .expect(400);
  });

  it('GET /api/v1/shops/:slug → 404 khi slug không tồn tại', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/shops/slug-khong-ton-tai-xyz-999')
      .expect(404);
  });
});

describe('Reviews API (e2e)', () => {
  let app: INestApplication<any>;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    // Register a user and obtain a token for authenticated endpoints.
    const email = `reviewer_${Date.now()}@gmail.com`;
    const reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: 'Test1234!', fullName: 'Reviewer', role: 'USER' });
    accessToken = reg.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/v1/shops/:shopId/reviews → 401 khi không có token', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/shops/some-shop-id/reviews')
      .send({
        drinkRating: 8,
        serviceRating: 7,
        spaceRating: 9,
        reviewMarkdown: '## Test\nNội dung test.',
      })
      .expect(401);
  });

  it('POST /api/v1/shops/:shopId/reviews → 404 khi shopId không tồn tại', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/shops/00000000-0000-0000-0000-000000000000/reviews')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        drinkRating: 8,
        serviceRating: 7,
        spaceRating: 9,
        reviewMarkdown: '## Test\nNội dung test.',
      })
      .expect(404);
  });

  it('POST /api/v1/shops/:shopId/reviews → 400 khi rating vượt quá 10', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/shops/any-shop-id/reviews')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        drinkRating: 11, // Exceeds the maximum.
        serviceRating: 7,
        spaceRating: 9,
        reviewMarkdown: 'Test',
      })
      .expect(400);
  });
});

describe('Health & Moderation lifecycle (e2e)', () => {
  let app: INestApplication<any>;
  let ownerToken: string;
  let adminToken: string;

  const login = async (email: string) => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'Password@123' })
      .expect(200);
    return res.body.accessToken as string;
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    // Seeded accounts from src/prisma/seed.ts.
    ownerToken = await login('owner@hanoicoffee.vn');
    adminToken = await login('admin@hanoicoffee.vn');
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health → 200 khi database hoạt động', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  it('đơn đi qua NEEDS_REVISION → gửi lại → rút đơn, ghi đủ audit log', async () => {
    const slug = `e2e-revision-${Date.now()}`;
    const submission = {
      name: 'E2E Revision Café',
      slug,
      addressLine: '1 Hàng Bài',
      district: 'Hoàn Kiếm',
      lat: 21.02,
      lng: 105.85,
      openTime: '7:30',
      closeTime: '22:00',
      priceMin: 30000,
      priceMax: 60000,
      shortSummary: 'Quán e2e',
    };

    const created = await request(app.getHttpServer())
      .post('/api/v1/merchant/submissions')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(submission)
      .expect(201);
    const requestId = created.body.id as string;
    expect(created.body.submittedPayload.openTime).toBe('07:30');

    const revised = await request(app.getHttpServer())
      .post(`/api/v1/admin/moderation-requests/${requestId}/request-revision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ revisionReason: 'Bổ sung ảnh mặt tiền quán.' })
      .expect(201);
    expect(revised.body.status).toBe('NEEDS_REVISION');

    // Approving is only possible while PENDING.
    await request(app.getHttpServer())
      .post(`/api/v1/admin/moderation-requests/${requestId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({})
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/merchant/requests/${requestId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ ...submission, unknownField: 'x' })
      .expect(400);

    const resubmitted = await request(app.getHttpServer())
      .patch(`/api/v1/merchant/requests/${requestId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ ...submission, shortSummary: 'Đã bổ sung ảnh' })
      .expect(200);
    expect(resubmitted.body.status).toBe('PENDING');
    expect(resubmitted.body.submittedPayload.shortSummary).toBe('Đã bổ sung ảnh');

    const cancelled = await request(app.getHttpServer())
      .post(`/api/v1/merchant/requests/${requestId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(cancelled.body.status).toBe('CANCELLED');

    const logs = await request(app.getHttpServer())
      .get(`/api/v1/admin/moderation-requests/${requestId}/audit-logs`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(logs.body.map((l: { newStatus: string }) => l.newStatus)).toEqual([
      'NEEDS_REVISION',
      'PENDING',
      'CANCELLED',
    ]);
  });

  it('owner không xem được audit log của Admin', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/moderation-requests/00000000-0000-0000-0000-000000000000/audit-logs')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(403);
  });
});

describe('Phase 2: reviews, account, admin users, personalization (e2e)', () => {
  let app: INestApplication<any>;
  let adminToken: string;
  let shopId: string;
  const runId = Date.now();
  const http = () => request(app.getHttpServer());

  const register = async (label: string) => {
    const email = `p2_${label}_${runId}@gmail.com`;
    const res = await http()
      .post('/api/v1/auth/register')
      .send({ email, password: 'Test1234!', fullName: `P2 ${label}`, role: 'USER' })
      .expect(201);
    return {
      email,
      id: res.body.user.id as string,
      accessToken: res.body.accessToken as string,
      refreshToken: res.body.refreshToken as string,
    };
  };
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    const login = await http()
      .post('/api/v1/auth/login')
      .send({ email: 'admin@hanoicoffee.vn', password: 'Password@123' })
      .expect(200);
    adminToken = login.body.accessToken;

    // A throwaway shop so review score changes never touch real shops.
    const shop = await http()
      .post('/api/v1/admin/shops')
      .set(bearer(adminToken))
      .send({
        name: `E2E Phase2 ${runId}`,
        slug: `e2e-phase2-${runId}`,
        addressLine: '1 Đường Thanh Niên',
        district: 'Tây Hồ',
        lat: 21.045,
        lng: 105.836,
        openTime: '07:00',
        closeTime: '22:00',
        priceMin: 30000,
        priceMax: 60000,
        drinkScore: 8,
        serviceScore: 8,
        spaceScore: 8,
        shortSummary: 'Quán e2e',
        editorialMarkdown: '## e2e',
        tagCodes: ['SPECIALTY'],
      })
      .expect(201);
    shopId = shop.body.id;
  });

  afterAll(async () => {
    await app.get(PrismaService).coffeeShop.deleteMany({ where: { id: shopId } });
    await app.close();
  });

  it('review: tạo → xem → sửa → báo cáo → xoá, điểm quán được tính lại', async () => {
    const author = await register('author');
    const other = await register('other');

    const created = await http()
      .post(`/api/v1/shops/${shopId}/reviews`)
      .set(bearer(author.accessToken))
      .send({ drinkRating: 10, serviceRating: 10, spaceRating: 10, reviewMarkdown: 'Tuyệt' })
      .expect(201);
    const reviewId = created.body.review.id as string;
    // 8 editorial blended 60/40 with 10 community = 8.8 on every pillar.
    expect(created.body.updatedShopMetrics.overallExperienceScore).toBe(8.8);

    const list = await http().get(`/api/v1/shops/${shopId}/reviews?limit=1`).expect(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].user.fullName).toBe('P2 author');
    expect(list.body.nextCursor).toBeNull();

    await http()
      .patch(`/api/v1/reviews/${reviewId}`)
      .set(bearer(other.accessToken))
      .send({ reviewMarkdown: 'Sửa trộm' })
      .expect(403);
    const edited = await http()
      .patch(`/api/v1/reviews/${reviewId}`)
      .set(bearer(author.accessToken))
      .send({ drinkRating: 6 })
      .expect(200);
    expect(edited.body.review.updatedAt).not.toBeNull();

    const report = await http()
      .post(`/api/v1/reviews/${reviewId}/report`)
      .set(bearer(other.accessToken))
      .send({ reason: 'Nội dung không phù hợp' })
      .expect(201);
    expect(report.body.autoHidden).toBe(false);
    await http()
      .post(`/api/v1/reviews/${reviewId}/report`)
      .set(bearer(other.accessToken))
      .send({ reason: 'Lần 2' })
      .expect(409);

    const reported = await http()
      .get('/api/v1/admin/reviews/reported')
      .set(bearer(adminToken))
      .expect(200);
    expect(reported.body.items.some((r: { id: string }) => r.id === reviewId)).toBe(true);

    const mine = await http().get('/api/v1/reviews/me').set(bearer(author.accessToken)).expect(200);
    expect(mine.body.items[0].id).toBe(reviewId);

    const deleted = await http()
      .delete(`/api/v1/reviews/${reviewId}`)
      .set(bearer(author.accessToken))
      .expect(200);
    // No reviews left: back to the editorial score alone.
    expect(deleted.body.updatedShopMetrics).toEqual({
      totalReviewsCount: 0,
      overallExperienceScore: 8,
    });
  });

  it('tài khoản: cập nhật hồ sơ, đổi mật khẩu đăng xuất phiên cũ, xoá tài khoản', async () => {
    const user = await register('account');

    const profile = await http()
      .patch('/api/v1/auth/me')
      .set(bearer(user.accessToken))
      .send({ fullName: 'Tên Mới' })
      .expect(200);
    expect(profile.body.fullName).toBe('Tên Mới');

    await http()
      .post('/api/v1/auth/change-password')
      .set(bearer(user.accessToken))
      .send({ currentPassword: 'Sai12345!', newPassword: 'NewPass123!' })
      .expect(400);

    // Tokens carry second-precision `iat`; make the old token strictly older.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const changed = await http()
      .post('/api/v1/auth/change-password')
      .set(bearer(user.accessToken))
      .send({ currentPassword: 'Test1234!', newPassword: 'NewPass123!' })
      .expect(200);

    await http().get('/api/v1/auth/me').set(bearer(user.accessToken)).expect(401);
    await http().get('/api/v1/auth/me').set(bearer(changed.body.accessToken)).expect(200);
    await http()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: user.refreshToken })
      .expect(401);

    await http()
      .delete('/api/v1/auth/me')
      .set(bearer(changed.body.accessToken))
      .send({ password: 'Test1234!' })
      .expect(400);
    await http()
      .delete('/api/v1/auth/me')
      .set(bearer(changed.body.accessToken))
      .send({ password: 'NewPass123!' })
      .expect(200);
    await http()
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'NewPass123!' })
      .expect(401);
  });

  it('admin: tìm, khoá/mở khoá người dùng, không tự đổi vai trò', async () => {
    const user = await register('managed');

    const found = await http()
      .get('/api/v1/admin/users')
      .query({ q: user.email })
      .set(bearer(adminToken))
      .expect(200);
    expect(found.body.items).toHaveLength(1);
    expect(found.body.items[0]).not.toHaveProperty('passwordHash');
    expect(found.body.items[0]).not.toHaveProperty('hashedRefreshToken');

    await http()
      .patch(`/api/v1/admin/users/${user.id}/status`)
      .set(bearer(adminToken))
      .send({ isActive: false })
      .expect(200);
    await http().get('/api/v1/auth/me').set(bearer(user.accessToken)).expect(401);
    await http()
      .patch(`/api/v1/admin/users/${user.id}/status`)
      .set(bearer(adminToken))
      .send({ isActive: true })
      .expect(200);

    const me = await http().get('/api/v1/auth/me').set(bearer(adminToken)).expect(200);
    await http()
      .patch(`/api/v1/admin/users/${me.body.id}/role`)
      .set(bearer(adminToken))
      .send({ role: 'USER' })
      .expect(403);
    // Reactivated, but still a regular user.
    await http()
      .get('/api/v1/admin/users')
      .set(bearer(user.accessToken))
      .expect(403);
  });

  it('gợi ý cá nhân hoá theo khẩu vị chỉ khi yêu cầu kèm token', async () => {
    const user = await register('taste');
    // PATCH is what the mobile app sends.
    await http()
      .patch('/api/v1/auth/me/taste-profile')
      .set(bearer(user.accessToken))
      .send({ preferredDistricts: ['Tây Hồ'], preferredStyles: ['SPECIALTY'] })
      .expect(200);

    const query = { lat: 21.045, lng: 105.836, radiusMeters: 2000 };
    const personalized = await http()
      .get('/api/v1/shops/nearby')
      .query({ ...query, personalized: true })
      .set(bearer(user.accessToken))
      .expect(200);
    expect(personalized.body.personalized).toBe(true);
    const testShop = personalized.body.items.find((s: { id: string }) => s.id === shopId);
    // Tây Hồ (+0.6), SPECIALTY (+0.6), price under the default cap (+0.3).
    expect(testShop.personalizationBoost).toBe(1.5);

    const guest = await http()
      .get('/api/v1/shops/nearby')
      .query({ ...query, personalized: true })
      .expect(200);
    expect(guest.body.personalized).toBe(false);

    const regular = await http().get('/api/v1/shops/nearby').query(query).expect(200);
    expect(regular.body).not.toHaveProperty('personalized');
    expect(regular.body.items[0]).not.toHaveProperty('personalizationBoost');
  });
});


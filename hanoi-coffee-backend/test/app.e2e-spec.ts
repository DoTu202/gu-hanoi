import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
// import { App } from 'supertest/types.';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { AppModule } from '../src/app.module.js';

/**
 * E2E Tests — Yêu cầu server + DB đang chạy
 *
 * Khởi động trước khi chạy:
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
      .send({ email: 'no-password@test.com' }) // thiếu password, fullName, role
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

    // Đăng ký & lấy token để test authenticated endpoints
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
        drinkRating: 11, // vượt max
        serviceRating: 7,
        spaceRating: 9,
        reviewMarkdown: 'Test',
      })
      .expect(400);
  });
});

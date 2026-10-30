import { Test, TestingModule } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { latestEmailCode, registerVerified } from './register.js';

/**
 * Full flows that the first e2e file does not cover: token rotation, a shop
 * going from submission to the map, owner tools, review replies, chat and
 * bookmarks. Needs the database running and seeded (see app.e2e-spec.ts).
 *
 * Every account and shop is created by this suite and removed in afterAll.
 */
describe('Luồng đầy đủ: auth, duyệt quán, công cụ chủ quán, chat (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const runId = Date.now();
  const http = () => request(app.getHttpServer());
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  type Account = {
    id: string;
    email: string;
    accessToken: string;
    refreshToken: string;
  };
  let adminToken: string;
  let owner: Account;
  let otherOwner: Account;
  let customer: Account;

  // Shop submitted by `owner` and approved in the moderation test.
  const slug = `e2e-flow-${runId}`;
  const shopLat = 21.0367;
  const shopLng = 105.8342;
  let shopId: string;

  const register = async (
    label: string,
    role: 'USER' | 'SHOP_OWNER',
  ): Promise<Account> => {
    return registerVerified(app, {
      email: `flow_${label}_${runId}@gmail.com`,
      password: 'Test1234!',
      fullName: `Flow ${label}`,
      role,
    });
  };

  const notificationsOf = async (token: string, type: string) =>
    (
      await http()
        .get('/api/v1/notifications?limit=50')
        .set(bearer(token))
        .expect(200)
    ).body.items.filter((n: { type: string }) => n.type === type);

  const nearbyShop = async () => {
    const res = await http()
      .get('/api/v1/shops/nearby')
      .query({ lat: shopLat, lng: shopLng, radiusMeters: 500 })
      .expect(200);
    return res.body.items.find((s: { id: string }) => s.id === shopId);
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    adminToken = (
      await http()
        .post('/api/v1/auth/login')
        .send({ email: 'admin@hanoicoffee.vn', password: 'Password@123' })
        .expect(200)
    ).body.accessToken;
    owner = await register('owner', 'SHOP_OWNER');
    otherOwner = await register('other_owner', 'SHOP_OWNER');
    customer = await register('customer', 'USER');
  });

  afterAll(async () => {
    const userIds = [owner, otherOwner, customer]
      .filter(Boolean)
      .map((u) => u.id);
    // Audit and change logs reference their actor without a cascade, so remove
    // the requests and the shop (which cascade to their logs) before the users.
    await prisma.shopModerationRequest.deleteMany({
      where: { requesterId: { in: userIds } },
    });
    await prisma.coffeeShop.deleteMany({ where: { slug } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  describe('Auth: refresh token', () => {
    it('refresh xoay vòng token: token cũ hết hiệu lực, đăng xuất thì không refresh được nữa', async () => {
      const account = await register('rotate', 'USER');
      const rotated = await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: account.refreshToken })
        .expect(200);
      expect(rotated.body.refreshToken).not.toBe(account.refreshToken);

      // The previous refresh token was replaced and must not work again.
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: account.refreshToken })
        .expect(401);

      await http()
        .post('/api/v1/auth/logout')
        .set(bearer(rotated.body.accessToken))
        .expect((res) => expect([200, 201]).toContain(res.status));
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: rotated.body.refreshToken })
        .expect(401);

      await prisma.user.delete({ where: { id: account.id } });
    });

    it('refresh token rác hoặc access token dùng làm refresh token đều bị từ chối', async () => {
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'abc.def.ghi' })
        .expect(401);
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: customer.accessToken })
        .expect(401);
    });

    it('token sai hoặc thiếu → 401, sai vai trò → 403', async () => {
      await http().get('/api/v1/auth/me').expect(401);
      await http().get('/api/v1/auth/me').set(bearer('not-a-jwt')).expect(401);
      await http()
        .get('/api/v1/admin/users')
        .set(bearer(customer.accessToken))
        .expect(403);
      await http()
        .get('/api/v1/admin/users')
        .set(bearer(owner.accessToken))
        .expect(403);
      await http()
        .post('/api/v1/merchant/submissions')
        .set(bearer(customer.accessToken))
        .send({})
        .expect(403);
    });

    it('không thể tự đăng ký làm ADMIN', async () => {
      await http()
        .post('/api/v1/auth/register')
        .send({
          email: `flow_admin_${runId}@gmail.com`,
          password: 'Test1234!',
          fullName: 'Hacker',
          role: 'ADMIN',
        })
        .expect(400);
    });
  });

  describe('Duyệt quán mới: đơn → Admin duyệt → lên bản đồ', () => {
    it('đơn được duyệt thì quán thuộc chủ đơn và xuất hiện trong nearby (cột PostGIS được ghi)', async () => {
      const submission = {
        name: `E2E Flow Café ${runId}`,
        slug,
        addressLine: '10 Phố Huế',
        district: 'Hai Bà Trưng',
        lat: shopLat,
        lng: shopLng,
        openTime: '00:00',
        closeTime: '23:59',
        priceMin: 30000,
        priceMax: 70000,
        shortSummary: 'Quán e2e cho luồng đầy đủ',
        tagCodes: ['SPECIALTY'],
      };
      const created = await http()
        .post('/api/v1/merchant/submissions')
        .set(bearer(owner.accessToken))
        .send(submission)
        .expect(201);
      expect(created.body.status).toBe('PENDING');

      // Another owner can't cancel or edit it.
      await http()
        .post(`/api/v1/merchant/requests/${created.body.id}/cancel`)
        .set(bearer(otherOwner.accessToken))
        .expect((res) => expect([403, 404]).toContain(res.status));

      await http()
        .post(`/api/v1/admin/moderation-requests/${created.body.id}/approve`)
        .set(bearer(adminToken))
        .send({
          drinkScore: 8,
          serviceScore: 8,
          spaceScore: 8,
          editorialMarkdown: '## e2e',
        })
        .expect(201);

      // Approving twice is rejected.
      await http()
        .post(`/api/v1/admin/moderation-requests/${created.body.id}/approve`)
        .set(bearer(adminToken))
        .send({})
        .expect(404);

      const myShops = await http()
        .get('/api/v1/merchant/my-shops')
        .set(bearer(owner.accessToken))
        .expect(200);
      const shop = myShops.body.find((s: { slug: string }) => s.slug === slug);
      expect(shop).toMatchObject({ ownerId: owner.id, status: 'PUBLISHED' });
      shopId = shop.id;

      expect(await nearbyShop()).toBeDefined();
      await http().get(`/api/v1/shops/${slug}`).expect(200);

      const logs = await http()
        .get(`/api/v1/admin/moderation-requests/${created.body.id}/audit-logs`)
        .set(bearer(adminToken))
        .expect(200);
      expect(
        logs.body.map((l: { newStatus: string }) => l.newStatus),
      ).toContain('APPROVED');

      const decision = await notificationsOf(
        owner.accessToken,
        'MODERATION_DECISION',
      );
      expect(decision[0].data).toMatchObject({
        requestId: created.body.id,
        status: 'APPROVED',
      });
    });

    it('slug đã tồn tại thì không gửi đơn được', async () => {
      await http()
        .post('/api/v1/merchant/submissions')
        .set(bearer(otherOwner.accessToken))
        .send({
          name: 'Trùng slug',
          slug,
          addressLine: '1 Phố Huế',
          district: 'Hai Bà Trưng',
          lat: shopLat,
          lng: shopLng,
          openTime: '07:00',
          closeTime: '22:00',
          priceMin: 30000,
          priceMax: 70000,
          shortSummary: 'x',
        })
        .expect(400);
    });
  });

  describe('Công cụ chủ quán (merchant)', () => {
    it('chỉ chủ quán mới sửa được quán của mình', async () => {
      await http()
        .patch(`/api/v1/merchant/shops/${shopId}`)
        .set(bearer(otherOwner.accessToken))
        .send({ wifiPassword: 'hack' })
        .expect(403);
      await http()
        .patch(`/api/v1/merchant/shops/${shopId}`)
        .set(bearer(customer.accessToken))
        .send({ wifiPassword: 'hack' })
        .expect(403);
      await http()
        .patch('/api/v1/merchant/shops/not-a-uuid')
        .set(bearer(owner.accessToken))
        .send({ wifiPassword: 'x' })
        .expect(400);
      await http()
        .patch('/api/v1/merchant/shops/00000000-0000-0000-0000-000000000000')
        .set(bearer(owner.accessToken))
        .send({ wifiPassword: 'x' })
        .expect(404);
    });

    it('sửa nhanh: kiểm tra giá, null, body rỗng, field lạ, rồi ghi change log', async () => {
      const patch = (body: object) =>
        http()
          .patch(`/api/v1/merchant/shops/${shopId}`)
          .set(bearer(owner.accessToken))
          .send(body);

      await patch({}).expect(400);
      await patch({ priceMin: 200000 }).expect(400); // above the current priceMax
      await patch({ openTime: null }).expect(400);
      await patch({ openTime: '25:00' }).expect(400);
      await patch({ name: 'Đổi tên không qua duyệt' }).expect(400);
      await patch({ closedDays: ['XYZ'] }).expect(400);
      await patch({ coverImageUrl: 'https://evil.example.com/a.jpg' }).expect(
        400,
      );

      const updated = await patch({
        wifiPassword: 'cafe2026',
        parkingInfo: 'Gửi xe đầu ngõ',
      }).expect(200);
      expect(updated.body).toMatchObject({
        wifiPassword: 'cafe2026',
        parkingInfo: 'Gửi xe đầu ngõ',
      });

      const cleared = await patch({ parkingInfo: null }).expect(200);
      expect(cleared.body.parkingInfo).toBeNull();

      // The detail reflects the change right away (cache invalidated); the
      // Wi-Fi password only shows to signed-in users.
      const detail = await http()
        .get(`/api/v1/shops/${slug}`)
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(detail.body.wifiPassword).toBe('cafe2026');
      const anonymous = await http().get(`/api/v1/shops/${slug}`).expect(200);
      expect(anonymous.body.wifiPassword).toBeNull();

      const logs = await http()
        .get(`/api/v1/merchant/shops/${shopId}/change-logs`)
        .set(bearer(owner.accessToken))
        .expect(200);
      expect(
        logs.body.items.filter(
          (l: { action: string }) => l.action === 'QUICK_UPDATE',
        ),
      ).toHaveLength(2);
      expect(logs.body.items[0].changes.parkingInfo).toEqual({
        from: 'Gửi xe đầu ngõ',
        to: null,
      });

      await http()
        .get(`/api/v1/merchant/shops/${shopId}/change-logs`)
        .set(bearer(otherOwner.accessToken))
        .expect(403);
    });

    it('hồ sơ quán: tiện nghi, cà phê, điểm mạnh, phong cách; hiện trên trang quán và lọc được', async () => {
      const patch = (body: object) =>
        http()
          .patch(`/api/v1/merchant/shops/${shopId}`)
          .set(bearer(owner.accessToken))
          .send(body);

      await patch({
        strengths: ['FAST_WIFI', 'QUIET_SPACE', 'PASTRY_FOOD', 'OPEN_LATE'],
      }).expect(400); // more than 3
      await patch({ strengths: ['KHONG_CO'] }).expect(400);
      await patch({ strengths: null }).expect(400);
      await patch({ noiseLevel: 'SILENT' }).expect(400);
      await patch({ brewMethods: ['POUR_OVER', 'POUR_OVER'] }).expect(400);
      await patch({ tagCodes: [] }).expect(400);
      await patch({
        tagCodes: ['SPECIALTY', 'WORK_STUDY', 'MATCHA_TEA', 'CAFE_WINE'],
      }).expect(400);
      await patch({ tagCodes: ['KHONG_CO'] }).expect(400);

      const strengths = ['ROASTS_IN_HOUSE', 'QUIET_SPACE', 'FAST_WIFI'];
      const saved = await patch({
        noiseLevel: 'QUIET',
        powerOutlets: 'MANY',
        hasAc: true,
        brewMethods: ['POUR_OVER', 'PHIN'],
        roastsInHouse: true,
        beanOriginNote: '  Arabica Cầu Đất  ',
        strengths,
        tagCodes: ['WORK_STUDY', 'SPECIALTY'],
      }).expect(200);
      expect(saved.body).toMatchObject({
        noiseLevel: 'QUIET',
        beanOriginNote: 'Arabica Cầu Đất',
        strengths,
      });
      expect(
        saved.body.tags.map((t: { tag: { code: string } }) => t.tag.code),
      ).toEqual(['WORK_STUDY', 'SPECIALTY']);
      expect(saved.body.tags[0].isPrimaryStyle).toBe(true);
      expect(saved.body.profileCompleteness.missing).not.toContain('STRENGTHS');

      // The owner's shop list carries the same completeness.
      const mine = await http()
        .get('/api/v1/merchant/my-shops')
        .set(bearer(owner.accessToken))
        .expect(200);
      expect(
        mine.body.find((s: { id: string }) => s.id === shopId)
          .profileCompleteness,
      ).toEqual(saved.body.profileCompleteness);

      const detail = await http().get(`/api/v1/shops/${slug}`).expect(200);
      expect(detail.body).toMatchObject({
        noiseLevel: 'QUIET',
        brewMethods: ['POUR_OVER', 'PHIN'],
        roastsInHouse: true,
        strengths,
      });

      // Classification: nearby filters and the primary style (marker colour).
      const nearbyIds = async (filters: object) =>
        (
          await http()
            .get('/api/v1/shops/nearby')
            .query({
              lat: shopLat,
              lng: shopLng,
              radiusMeters: 500,
              ...filters,
            })
            .expect(200)
        ).body.items.map((s: { id: string }) => s.id);
      expect(await nearbyIds({ brewMethod: 'POUR_OVER' })).toContain(shopId);
      expect(await nearbyIds({ brewMethod: 'SIPHON' })).not.toContain(shopId);
      expect(await nearbyIds({ quiet: true, roastsInHouse: true })).toContain(
        shopId,
      );
      await http()
        .get('/api/v1/shops/nearby')
        .query({ lat: shopLat, lng: shopLng, brewMethod: 'XYZ' })
        .expect(400);
      const card = await nearbyShop();
      expect(card).toMatchObject({ primaryStyleCode: 'WORK_STUDY', strengths });

      const logs = await http()
        .get(`/api/v1/merchant/shops/${shopId}/change-logs`)
        .set(bearer(owner.accessToken))
        .expect(200);
      expect(logs.body.items[0].changes.tagCodes.to).toEqual([
        'WORK_STUDY',
        'SPECIALTY',
      ]);
    });

    it('thực đơn: thêm → sửa → xoá, hiện ngay trên trang quán', async () => {
      const base = `/api/v1/merchant/shops/${shopId}/menu-items`;
      await http()
        .post(base)
        .set(bearer(owner.accessToken))
        .send({ name: '   ', category: 'COFFEE' })
        .expect(400);
      await http()
        .post(base)
        .set(bearer(owner.accessToken))
        .send({ name: 'Bạc xỉu', category: 'TRA_SUA' })
        .expect(400);

      const created = await http()
        .post(base)
        .set(bearer(owner.accessToken))
        .send({
          name: '  Cà phê trứng  ',
          category: 'SIGNATURE',
          price: 45000,
          isMustTry: true,
        })
        .expect(201);
      expect(created.body.name).toBe('Cà phê trứng');
      const itemId = created.body.id as string;

      const detail = await http().get(`/api/v1/shops/${slug}`).expect(200);
      expect(detail.body.menuItems.map((m: { id: string }) => m.id)).toContain(
        itemId,
      );

      await http()
        .patch(`${base}/${itemId}`)
        .set(bearer(owner.accessToken))
        .send({ name: null })
        .expect(400);
      const edited = await http()
        .patch(`${base}/${itemId}`)
        .set(bearer(owner.accessToken))
        .send({ price: null, description: 'Béo ngậy' })
        .expect(200);
      expect(edited.body).toMatchObject({
        price: null,
        description: 'Béo ngậy',
      });

      await http()
        .delete(`${base}/${itemId}`)
        .set(bearer(otherOwner.accessToken))
        .expect(403);
      await http()
        .delete(`${base}/${itemId}`)
        .set(bearer(owner.accessToken))
        .expect(200, { deleted: true, itemId });
      await http()
        .delete(`${base}/${itemId}`)
        .set(bearer(owner.accessToken))
        .expect(404);
    });

    it('tạm nghỉ: quán vẫn hiện nhưng không "đang mở", người đã lưu được báo đúng 1 lần', async () => {
      const closure = `/api/v1/merchant/shops/${shopId}/temporary-closure`;
      const bookmark = await http()
        .post(`/api/v1/shops/${shopId}/bookmark`)
        .set(bearer(customer.accessToken))
        .expect(201);
      expect(bookmark.body.bookmarked).toBe(true);

      expect((await nearbyShop()).isOpenNow).toBe(true); // open 00:00-23:59

      const hour = 60 * 60 * 1000;
      await http()
        .put(closure)
        .set(bearer(owner.accessToken))
        .send({ until: new Date(Date.now() - hour).toISOString() })
        .expect(400);
      await http()
        .put(closure)
        .set(bearer(owner.accessToken))
        .send({ until: new Date(Date.now() + 91 * 24 * hour).toISOString() })
        .expect(400);
      await http()
        .put(closure)
        .set(bearer(owner.accessToken))
        .send({ until: 'ngày mai' })
        .expect(400);

      const until = new Date(Date.now() + 2 * hour).toISOString();
      await http()
        .put(closure)
        .set(bearer(owner.accessToken))
        .send({ until, note: 'Sửa máy pha' })
        .expect(200);

      const listed = await nearbyShop();
      expect(listed).toBeDefined();
      expect(listed.isOpenNow).toBe(false);
      expect(listed.temporarilyClosedUntil).not.toBeNull();

      // Editing the note of an ongoing closure does not notify again.
      await http()
        .put(closure)
        .set(bearer(owner.accessToken))
        .send({ until, note: 'Sửa máy pha, mở lại sớm' })
        .expect(200);
      const notices = await notificationsOf(
        customer.accessToken,
        'SHOP_TEMPORARILY_CLOSED',
      );
      expect(notices).toHaveLength(1);
      expect(notices[0].data).toMatchObject({ shopId, slug });

      const reopened = await http()
        .delete(closure)
        .set(bearer(owner.accessToken))
        .expect(200);
      expect(reopened.body.temporarilyClosedUntil).toBeNull();
      expect((await nearbyShop()).isOpenNow).toBe(true);
    });
  });

  describe('Đánh giá: chủ quán phản hồi, Admin ẩn/hiện', () => {
    let reviewId: string;

    it('chủ quán phản hồi đánh giá; tác giả được báo 1 lần; sửa phản hồi không báo lại', async () => {
      const created = await http()
        .post(`/api/v1/shops/${shopId}/reviews`)
        .set(bearer(customer.accessToken))
        .send({
          drinkRating: 9,
          serviceRating: 7,
          spaceRating: 8,
          reviewMarkdown: 'Ngon',
        })
        .expect(201);
      reviewId = created.body.review.id;

      const unreplied = await http()
        .get(`/api/v1/merchant/shops/${shopId}/reviews?unreplied=true`)
        .set(bearer(owner.accessToken))
        .expect(200);
      expect(unreplied.body.unrepliedCount).toBe(1);
      expect(unreplied.body.items.map((r: { id: string }) => r.id)).toEqual([
        reviewId,
      ]);

      const reply = `/api/v1/merchant/reviews/${reviewId}/reply`;
      await http()
        .put(reply)
        .set(bearer(otherOwner.accessToken))
        .send({ content: 'Spam' })
        .expect(403);
      await http()
        .put(reply)
        .set(bearer(owner.accessToken))
        .send({ content: '   ' })
        .expect(400);

      const replied = await http()
        .put(reply)
        .set(bearer(owner.accessToken))
        .send({ content: 'Cảm ơn bạn!' })
        .expect(200);
      expect(replied.body.ownerReply).toBe('Cảm ơn bạn!');
      await http()
        .put(reply)
        .set(bearer(owner.accessToken))
        .send({ content: 'Cảm ơn bạn nhiều!' })
        .expect(200);

      const notices = await notificationsOf(
        customer.accessToken,
        'REVIEW_OWNER_REPLY',
      );
      expect(notices).toHaveLength(1);
      expect(notices[0].data).toMatchObject({ reviewId, shopId });

      const after = await http()
        .get(`/api/v1/merchant/shops/${shopId}/reviews?unreplied=true`)
        .set(bearer(owner.accessToken))
        .expect(200);
      expect(after.body).toMatchObject({ unrepliedCount: 0, items: [] });

      const detail = await http().get(`/api/v1/shops/${slug}`).expect(200);
      expect(detail.body.reviews[0].ownerReply).toBe('Cảm ơn bạn nhiều!');
    });

    it('Admin ẩn đánh giá → không còn công khai, không phản hồi được; khôi phục thì hiện lại', async () => {
      const status = `/api/v1/admin/reviews/${reviewId}/status`;
      await http()
        .patch(status)
        .set(bearer(owner.accessToken))
        .send({ status: 'HIDDEN' })
        .expect(403);
      await http()
        .patch(status)
        .set(bearer(adminToken))
        .send({ status: 'DELETED' })
        .expect(400);
      await http()
        .patch(status)
        .set(bearer(adminToken))
        .send({ status: 'HIDDEN' })
        .expect(200);

      const publicList = await http()
        .get(`/api/v1/shops/${shopId}/reviews`)
        .expect(200);
      expect(
        publicList.body.items.map((r: { id: string }) => r.id),
      ).not.toContain(reviewId);
      const detail = await http().get(`/api/v1/shops/${slug}`).expect(200);
      expect(detail.body.totalReviewsCount).toBe(0);

      await http()
        .put(`/api/v1/merchant/reviews/${reviewId}/reply`)
        .set(bearer(owner.accessToken))
        .send({ content: 'Phản hồi đánh giá bị ẩn' })
        .expect(409);

      const hidden = await notificationsOf(
        customer.accessToken,
        'REVIEW_HIDDEN',
      );
      expect(hidden.length).toBeGreaterThanOrEqual(1);

      await http()
        .patch(status)
        .set(bearer(adminToken))
        .send({ status: 'PUBLISHED' })
        .expect(200);
      const restored = await http().get(`/api/v1/shops/${slug}`).expect(200);
      expect(restored.body.totalReviewsCount).toBe(1);
    });

    it('xoá phản hồi của chủ quán', async () => {
      const res = await http()
        .delete(`/api/v1/merchant/reviews/${reviewId}/reply`)
        .set(bearer(owner.accessToken))
        .expect(200);
      expect(res.body).toMatchObject({ ownerReply: null, ownerReplyAt: null });
    });
  });

  describe('Chat', () => {
    it('quán có chủ: khách nhắn → không trả lời tự động, chủ quán nhận, trả lời, đánh dấu đã đọc', async () => {
      const opened = await http()
        .get(`/api/v1/chat/conversations/${slug}`)
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(opened.body.messages).toHaveLength(1);
      expect(opened.body.messages[0].senderRole).toBe('AUTO_ASSISTANT');
      const conversationId = opened.body.conversationId as string;

      const sent = await http()
        .post(`/api/v1/chat/conversations/${shopId}/messages`)
        .set(bearer(customer.accessToken))
        .send({ content: 'Quán còn chỗ ngồi không ạ?' })
        .expect(201);
      expect(sent.body).toMatchObject({ conversationId, ownerReply: null });

      const inbox = await http()
        .get('/api/v1/chat/owner-inbox')
        .set(bearer(owner.accessToken))
        .expect(200);
      const thread = inbox.body.items.find(
        (c: { conversationId: string }) => c.conversationId === conversationId,
      );
      expect(thread).toMatchObject({
        unreadByShop: 1,
        lastMessageText: 'Quán còn chỗ ngồi không ạ?',
      });
      // The owner sees the customer's name, never their email.
      expect(thread).not.toHaveProperty('customerEmail');
      expect(JSON.stringify(inbox.body)).not.toContain(customer.email);

      const chatNotices = await notificationsOf(
        owner.accessToken,
        'CHAT_MESSAGE',
      );
      expect(chatNotices[0].data).toMatchObject({ conversationId, shopId });

      // The other owner sees nothing and can't reply.
      const otherInbox = await http()
        .get('/api/v1/chat/owner-inbox')
        .set(bearer(otherOwner.accessToken))
        .expect(200);
      expect(otherInbox.body.count).toBe(0);
      await http()
        .post(`/api/v1/chat/owner-inbox/${conversationId}/reply`)
        .set(bearer(otherOwner.accessToken))
        .send({ content: 'Chào' })
        .expect(403);
      await http()
        .post(`/api/v1/chat/owner-inbox/${conversationId}/read`)
        .set(bearer(customer.accessToken))
        .expect(403);

      const replied = await http()
        .post(`/api/v1/chat/owner-inbox/${conversationId}/reply`)
        .set(bearer(owner.accessToken))
        .send({ content: 'Còn bạn ơi!' })
        .expect(201);
      expect(replied.body.message.senderRole).toBe('SHOP_OWNER');

      const userNotices = await notificationsOf(
        customer.accessToken,
        'CHAT_MESSAGE',
      );
      expect(userNotices[0].data).toMatchObject({
        conversationId,
        shopSlug: slug,
      });

      const mine = await http()
        .get('/api/v1/chat/conversations')
        .set(bearer(customer.accessToken))
        .expect(200);
      const myThread = mine.body.items.find(
        (c: { id: string; conversationId?: string }) =>
          [c.id, c.conversationId].includes(conversationId),
      );
      expect(myThread).toBeDefined();

      const latest = await http()
        .get(`/api/v1/chat/conversations/${slug}?messageLimit=2`)
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(
        latest.body.messages.map((m: { content: string }) => m.content),
      ).toEqual(['Quán còn chỗ ngồi không ạ?', 'Còn bạn ơi!']);

      await http()
        .post(`/api/v1/chat/owner-inbox/${conversationId}/read`)
        .set(bearer(owner.accessToken))
        .expect(200, { conversationId, unreadByShop: 0 });
    });

    it('quán chưa có chủ: khách nhắn thì được trợ lý tự động trả lời', async () => {
      const unowned = await prisma.coffeeShop.findFirst({
        where: { ownerId: null, status: 'PUBLISHED' },
        select: { id: true, slug: true },
      });
      expect(unowned).not.toBeNull();
      const sent = await http()
        .post(`/api/v1/chat/conversations/${unowned!.slug}/messages`)
        .set(bearer(customer.accessToken))
        .send({ content: 'Wifi mật khẩu là gì?' })
        .expect(201);
      expect(sent.body.ownerReply).toMatchObject({
        senderRole: 'AUTO_ASSISTANT',
      });
    });

    it('tin nhắn rỗng, chỉ có khoảng trắng, hoặc quá dài bị từ chối', async () => {
      const send = (content: unknown) =>
        http()
          .post(`/api/v1/chat/conversations/${slug}/messages`)
          .set(bearer(customer.accessToken))
          .send({ content });
      await send('').expect(400);
      await send('     ').expect(400);
      await send('a'.repeat(1001)).expect(400);
      await http()
        .post('/api/v1/chat/conversations/khong-ton-tai-xyz/messages')
        .set(bearer(customer.accessToken))
        .send({ content: 'Chào' })
        .expect(404);
    });

    it('trợ lý AI trả lời theo quận và từ khoá; câu hỏi rỗng bị từ chối', async () => {
      const res = await http()
        .post('/api/v1/chat/ai-assistant')
        .send({ prompt: 'Tìm quán cà phê yên tĩnh ở Hoàn Kiếm để làm việc' })
        .expect(201);
      expect(res.body).toMatchObject({
        prompt: expect.any(String),
        replyText: expect.any(String),
      });
      expect(Array.isArray(res.body.shops)).toBe(true);

      await http()
        .post('/api/v1/chat/ai-assistant')
        .send({ prompt: '' })
        .expect(400);
      await http()
        .post('/api/v1/chat/ai-assistant')
        .send({ prompt: '    ' })
        .expect(400);
      await http()
        .post('/api/v1/chat/ai-assistant')
        .send({ prompt: 'quán gần đây', radiusMeters: 100000 })
        .expect(400);
    });
  });

  describe('Lưu quán và tương tác', () => {
    it('danh sách đã lưu có phân trang khi truyền limit; bấm lại thì bỏ lưu', async () => {
      const all = await http()
        .get('/api/v1/shops/bookmarks/me')
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(all.body.count).toBe(1);
      expect(all.body.nextCursor).toBeUndefined();

      const page = await http()
        .get('/api/v1/shops/bookmarks/me?limit=1')
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(page.body).toMatchObject({ count: 1, nextCursor: null });

      const removed = await http()
        .post(`/api/v1/shops/${shopId}/bookmark`)
        .set(bearer(customer.accessToken))
        .expect(201);
      expect(removed.body.bookmarked).toBe(false);
      const empty = await http()
        .get('/api/v1/shops/bookmarks/me')
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(empty.body.count).toBe(0);

      await http()
        .post('/api/v1/shops/00000000-0000-0000-0000-000000000000/bookmark')
        .set(bearer(customer.accessToken))
        .expect(404);
      await http().post(`/api/v1/shops/${shopId}/bookmark`).expect(401);
    });

    it('ghi tương tác; không giả mạo được BOOKMARK qua API tương tác', async () => {
      const res = await http()
        .post(`/api/v1/shops/${shopId}/interactions`)
        .set(bearer(customer.accessToken))
        .send({ interactionType: 'READ_MARKDOWN', dwellTimeSec: 30 })
        .expect(201);
      expect(res.body).toMatchObject({
        recorded: true,
        interactionId: expect.any(String),
      });

      await http()
        .post(`/api/v1/shops/${shopId}/interactions`)
        .set(bearer(customer.accessToken))
        .send({ interactionType: 'BOOKMARK' })
        .expect(400);
      await http()
        .post(`/api/v1/shops/${shopId}/interactions`)
        .set(bearer(customer.accessToken))
        .send({ interactionType: 'SHARE', dwellTimeSec: -5 })
        .expect(400);
    });
  });

  describe('Admin: trạng thái quán', () => {
    it('quán bị Admin tạm đóng thì biến khỏi nearby và trang chi tiết; mở lại thì hiện lại', async () => {
      const status = `/api/v1/admin/shops/${shopId}/status`;
      await http()
        .patch(status)
        .set(bearer(owner.accessToken))
        .send({ status: 'TEMPORARILY_CLOSED' })
        .expect(403);

      await http()
        .patch(status)
        .set(bearer(adminToken))
        .send({ status: 'TEMPORARILY_CLOSED' })
        .expect(200);
      expect(await nearbyShop()).toBeUndefined();
      await http().get(`/api/v1/shops/${slug}`).expect(404);

      await http()
        .patch(status)
        .set(bearer(adminToken))
        .send({ status: 'PUBLISHED' })
        .expect(200);
      expect(await nearbyShop()).toBeDefined();
      await http().get(`/api/v1/shops/${slug}`).expect(200);
    });
  });

  describe('Quên mật khẩu', () => {
    const xff = (ip: string) => ({ 'X-Forwarded-For': ip });
    // Without Gmail config, MailService keeps the emails in its outbox.
    const latestCode = (email: string) => latestEmailCode(app, email);
    const otherCode = (code: string) =>
      String((Number(code) + 1) % 1_000_000).padStart(6, '0');

    it('nhận mã qua email, đặt lại mật khẩu là vào app; phiên cũ và mã đã dùng hết hiệu lực', async () => {
      const account = await register('reset', 'USER');
      const known = await http()
        .post('/api/v1/auth/forgot-password')
        .set(xff('203.0.113.40'))
        .send({ email: account.email.toUpperCase() })
        .expect(200);
      // Unknown emails get the same answer, so nobody can probe who has an account.
      const unknown = await http()
        .post('/api/v1/auth/forgot-password')
        .set(xff('203.0.113.40'))
        .send({ email: `khong_co_${runId}@gmail.com` })
        .expect(200);
      expect(unknown.body).toEqual(known.body);

      const code = latestCode(account.email);
      const reset = (body: Record<string, string>) =>
        http()
          .post('/api/v1/auth/reset-password')
          .set(xff('203.0.113.41'))
          .send({ email: account.email, newPassword: 'MatKhauMoi9', ...body });

      await reset({ code: otherCode(code) }).expect(400);
      await reset({ code, newPassword: '12345678' }).expect(400);
      const done = await reset({ code }).expect(200);

      await http()
        .get('/api/v1/auth/me')
        .set(bearer(done.body.accessToken))
        .expect(200);
      // Every other session is signed out.
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: account.refreshToken })
        .expect(401);
      const login = (password: string) =>
        http()
          .post('/api/v1/auth/login')
          .set(xff('203.0.113.42'))
          .send({ email: account.email, password });
      await login('Test1234!').expect(401);
      await login('MatKhauMoi9').expect(200);
      // A code works once.
      await reset({ code, newPassword: 'MatKhauKhac9' }).expect(400);

      const user = await prisma.user.findUnique({
        where: { id: account.id },
        select: { emailVerifiedAt: true },
      });
      expect(user!.emailVerifiedAt).not.toBeNull();
    });

    it('sai 5 lần thì mã bị khoá, kể cả khi sau đó nhập đúng', async () => {
      const account = await register('reset_lock', 'USER');
      await http()
        .post('/api/v1/auth/forgot-password')
        .set(xff('203.0.113.43'))
        .send({ email: account.email })
        .expect(200);
      const code = latestCode(account.email);
      const attempt = (value: string) =>
        http()
          .post('/api/v1/auth/reset-password')
          .set(xff('203.0.113.44'))
          .send({
            email: account.email,
            code: value,
            newPassword: 'MatKhauMoi9',
          });

      for (let i = 0; i < 5; i += 1) {
        await attempt(otherCode(code)).expect(400);
      }
      const locked = await attempt(code).expect(400);
      expect(locked.body.message).toMatch(/quá nhiều lần/);
    });
  });

  describe('Bảo mật', () => {
    it('giới hạn đăng nhập tính theo IP thật của từng người (sau proxy)', async () => {
      const attempt = (ip: string) =>
        http()
          .post('/api/v1/auth/login')
          .set('X-Forwarded-For', ip)
          .send({ email: customer.email, password: 'Sai12345!' });
      // Login allows 10 tries a minute per IP.
      for (let i = 0; i < 10; i += 1) {
        await attempt('203.0.113.10').expect(401);
      }
      await attempt('203.0.113.10').expect(429);
      // Someone else behind the same proxy is not locked out.
      await attempt('203.0.113.20').expect(401);
    });

    it('mật khẩu Wi-Fi chỉ hiện khi đã đăng nhập; token hỏng thì 401 để app refresh', async () => {
      const shop = await prisma.coffeeShop.findFirst({
        where: { status: 'PUBLISHED', wifiPassword: { not: null } },
        select: { id: true, slug: true, latitude: true, longitude: true },
      });
      expect(shop).not.toBeNull();
      const detail = `/api/v1/shops/${shop!.slug}`;

      expect(
        (await http().get(detail).expect(200)).body.wifiPassword,
      ).toBeNull();
      const signedIn = await http()
        .get(detail)
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(signedIn.body.wifiPassword).toEqual(expect.any(String));
      await http().get(detail).set(bearer('not-a-jwt')).expect(401);

      const query = {
        lat: shop!.latitude,
        lng: shop!.longitude,
        radiusMeters: 500,
      };
      const anonymous = await http()
        .get('/api/v1/shops/nearby')
        .query(query)
        .expect(200);
      expect(
        anonymous.body.items.every(
          (s: { wifiPassword: unknown }) => s.wifiPassword === null,
        ),
      ).toBe(true);
      const nearby = await http()
        .get('/api/v1/shops/nearby')
        .query(query)
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(
        nearby.body.items.find((s: { id: string }) => s.id === shop!.id)
          .wifiPassword,
      ).toEqual(expect.any(String));

      // The AI assistant is public, so its cards never carry a Wi-Fi password.
      const ai = await http()
        .post('/api/v1/chat/ai-assistant')
        .send({ prompt: 'quán cà phê làm việc' })
        .expect(201);
      expect(
        ai.body.shops.every(
          (s: { wifiPassword: unknown }) => s.wifiPassword === null,
        ),
      ).toBe(true);
    });

    it('mật khẩu mới phải có tối thiểu 8 ký tự, gồm cả chữ và số', async () => {
      for (const password of ['Ab1', 'chiCoChuThoi', '12345678']) {
        await http()
          .post('/api/v1/auth/register')
          .set('X-Forwarded-For', '203.0.113.30')
          .send({
            email: `weak_${runId}_${password.length}@gmail.com`,
            password,
            fullName: 'Weak',
            role: 'USER',
          })
          .expect(400);
      }
      await http()
        .post('/api/v1/auth/change-password')
        .set(bearer(customer.accessToken))
        .send({ currentPassword: 'Test1234!', newPassword: 'chiCoChuThoi' })
        .expect(400);
      // Old, shorter passwords still log in: the rule only applies to new ones.
    });

    it('đăng nhập Google: token giả bị 401, thiếu token bị 400', async () => {
      const res = await http()
        .post('/api/v1/auth/google')
        .set('X-Forwarded-For', '203.0.113.50')
        .send({ idToken: 'not-a-google-token' })
        .expect(401);
      expect(res.body.message).toMatch(/Google/);
      await http()
        .post('/api/v1/auth/google')
        .set('X-Forwarded-For', '203.0.113.50')
        .send({})
        .expect(400);
      // Nobody can pick ADMIN through Google sign-up either.
      await http()
        .post('/api/v1/auth/google')
        .set('X-Forwarded-For', '203.0.113.50')
        .send({ idToken: 'a.b.c', role: 'ADMIN' })
        .expect(400);
    });

    it('hồ sơ cho biết tài khoản có mật khẩu hay không, không lộ hash', async () => {
      const me = await http()
        .get('/api/v1/auth/me')
        .set(bearer(customer.accessToken))
        .expect(200);
      expect(me.body).toMatchObject({
        hasPassword: true,
        authProvider: 'LOCAL',
      });
      expect(me.body).not.toHaveProperty('passwordHash');
    });

    it('access token sống 15 phút', () => {
      const payload = JSON.parse(
        Buffer.from(customer.accessToken.split('.')[1], 'base64url').toString(),
      );
      expect(payload.exp - payload.iat).toBe(15 * 60);
    });

    it('trả header bảo mật (helmet) và không lộ framework', async () => {
      const res = await http().get('/api/v1/health').expect(200);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  });
});

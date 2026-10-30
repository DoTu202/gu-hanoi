import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MailService } from '../src/modules/mail/mail.service.js';

export interface TestAccount {
  id: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

let fakeIpCounter = 0;

/**
 * A distinct client IP (TEST-NET-2) per call, so helpers never hit the
 * per-IP rate limits that tests of those limits rely on.
 */
export const nextFakeIp = () => `198.51.100.${(fakeIpCounter++ % 250) + 1}`;

/** The latest 6-digit code emailed to `email` (e2e keeps mail in the outbox). */
export function latestEmailCode(app: INestApplication, email: string): string {
  const mail = app
    .get(MailService)
    .outbox.filter((m) => m.to === email.toLowerCase())
    .at(-1);
  if (!mail) throw new Error(`Không có email nào gửi tới ${email}`);
  return /\b(\d{6})\b/.exec(mail.text)![1];
}

/** Signs up, enters the emailed verification code, and returns the session. */
export async function registerVerified(
  app: INestApplication,
  body: {
    email: string;
    password: string;
    fullName: string;
    role?: 'USER' | 'SHOP_OWNER';
    businessName?: string;
  },
): Promise<TestAccount> {
  const http = () => request(app.getHttpServer());
  const ip = nextFakeIp();
  await http()
    .post('/api/v1/auth/register')
    .set('X-Forwarded-For', ip)
    .send(body)
    .expect(201);
  const res = await http()
    .post('/api/v1/auth/verify-email')
    .set('X-Forwarded-For', ip)
    .send({ email: body.email, code: latestEmailCode(app, body.email) })
    .expect(200);
  return {
    id: res.body.user.id,
    email: body.email,
    accessToken: res.body.accessToken,
    refreshToken: res.body.refreshToken,
  };
}

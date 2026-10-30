import { afterEach, describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';
import { MailService, buildMimeMessage } from './mail.service.js';

const message = {
  to: 'khach@gmail.com',
  subject: 'Mã xác nhận đặt lại mật khẩu Gu Hà Nội',
  text: 'Mã của bạn là: 123456',
  html: '<p>Mã của bạn là: <b>123456</b></p>',
};

const decodeParts = (mime: string) =>
  [...mime.matchAll(/base64\r\n\r\n([\s\S]*?)\r\n--/g)].map((m) =>
    Buffer.from(m[1].replace(/\r\n/g, ''), 'base64').toString('utf8'),
  );

describe('buildMimeMessage', () => {
  it('mã hoá tiêu đề và tên người gửi tiếng Việt, giữ nguyên nội dung UTF-8', () => {
    const mime = buildMimeMessage(message, 'Gu Hà Nội <gu.hanoi@gmail.com>');

    const subject = /^Subject: =\?UTF-8\?B\?(.+)\?=$/m.exec(mime)![1];
    expect(Buffer.from(subject, 'base64').toString('utf8')).toBe(
      message.subject,
    );
    const fromName =
      /^From: =\?UTF-8\?B\?(.+)\?= <gu\.hanoi@gmail\.com>$/m.exec(mime)![1];
    expect(Buffer.from(fromName, 'base64').toString('utf8')).toBe('Gu Hà Nội');
    expect(mime).toContain('To: khach@gmail.com');
    expect(decodeParts(mime)).toEqual([message.text, message.html]);
  });

  it('dòng base64 không dài quá 76 ký tự', () => {
    const mime = buildMimeMessage({ ...message, html: 'x'.repeat(500) });
    for (const line of mime.split('\r\n')) {
      expect(line.length).toBeLessThanOrEqual(998);
    }
    expect(
      mime.split('\r\n').filter((l) => /^[A-Za-z0-9+/=]{77,}$/.test(l)),
    ).toEqual([]);
  });
});

describe('MailService khi chưa có Gmail', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  const make = (env: Record<string, string>) => {
    vi.stubEnv('GMAIL_REFRESH_TOKEN', '');
    vi.stubEnv('MAIL_TRANSPORT', '');
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
    return new MailService();
  };

  it('mặc định: không gửi, không ghi mã ra đâu cả, báo chưa cấu hình', async () => {
    const mail = make({ NODE_ENV: 'development' });
    const log = vi.spyOn(Logger.prototype, 'warn');

    expect(mail.isConfigured()).toBe(false);
    expect(await mail.send(message)).toBe(false);
    expect(mail.outbox).toEqual([]);
    expect(log).not.toHaveBeenCalled();
  });

  it('MAIL_TRANSPORT=memory (e2e): giữ trong outbox, không in ra log', async () => {
    const mail = make({ NODE_ENV: 'test', MAIL_TRANSPORT: 'memory' });
    const log = vi.spyOn(Logger.prototype, 'warn');

    expect(mail.isConfigured()).toBe(true);
    expect(await mail.send(message)).toBe(true);
    expect(mail.outbox).toEqual([message]);
    expect(log).not.toHaveBeenCalled();
  });

  it('MAIL_TRANSPORT=log (dev): in nội dung, kể cả mã, ra log', async () => {
    const mail = make({ NODE_ENV: 'development', MAIL_TRANSPORT: 'log' });
    const log = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    await mail.send(message);
    expect(log.mock.calls[0][0]).toContain('123456');
  });

  it('production bỏ qua MAIL_TRANSPORT: không bao giờ ghi mã vào log', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const mail = make({ NODE_ENV: 'production', MAIL_TRANSPORT: 'log' });
    const warn = vi.spyOn(Logger.prototype, 'warn');

    expect(mail.isConfigured()).toBe(false);
    expect(await mail.send(message)).toBe(false);
    expect(mail.outbox).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });
});

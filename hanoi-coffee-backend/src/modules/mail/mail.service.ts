import { Injectable, Logger } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

const GMAIL_SEND_URL =
  'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

// Sends email through the Gmail API over HTTPS (Render's free plan blocks SMTP
// ports). Needs GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN (scope
// gmail.send) and MAIL_FROM; without them nothing is sent and the features that
// need email answer 503. Outside production, MAIL_TRANSPORT can replace Gmail:
// `memory` keeps messages in `outbox` (e2e reads codes there), `log` also prints
// them, codes included, to the server log. Production ignores MAIL_TRANSPORT,
// so codes never end up in its logs.
// `send` never throws: a failure is logged and reported as `false`.
type Transport = 'gmail' | 'memory' | 'log' | 'none';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly client = this.createClient();
  private readonly transport = this.pickTransport();
  readonly outbox: MailMessage[] = [];

  /** False when no email can be delivered (or captured, in dev and tests). */
  isConfigured(): boolean {
    return this.transport !== 'none';
  }

  async send(message: MailMessage): Promise<boolean> {
    if (this.transport === 'none') {
      this.logger.error(
        'Chưa cấu hình Gmail API (GMAIL_*), không gửi được email.',
      );
      return false;
    }
    if (this.transport !== 'gmail') {
      this.outbox.push(message);
      if (this.transport === 'log') {
        this.logger.warn(
          `[MAIL_TRANSPORT=log, email không được gửi thật] Tới ${message.to}: ${message.subject}\n${message.text}`,
        );
      }
      return true;
    }
    const client = this.client!;

    try {
      const { token } = await client.getAccessToken();
      const response = await fetch(GMAIL_SEND_URL, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          raw: Buffer.from(buildMimeMessage(message)).toString('base64url'),
        }),
      });
      if (!response.ok) {
        this.logger.error(
          `Gmail API lỗi ${response.status}: ${await response.text()}`,
        );
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error(`Không gửi được email tới ${message.to}`, error);
      return false;
    }
  }

  private pickTransport(): Transport {
    const requested = process.env.MAIL_TRANSPORT;
    if (
      (requested === 'memory' || requested === 'log') &&
      process.env.NODE_ENV !== 'production'
    ) {
      return requested;
    }
    if (requested === 'memory' || requested === 'log') {
      this.logger.error(
        `MAIL_TRANSPORT=${requested} bị bỏ qua trên production; dùng Gmail API.`,
      );
    }
    return this.client ? 'gmail' : 'none';
  }

  private createClient(): OAuth2Client | null {
    const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } =
      process.env;
    if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN) {
      return null;
    }
    const client = new OAuth2Client(GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET);
    client.setCredentials({ refresh_token: GMAIL_REFRESH_TOKEN });
    return client;
  }
}

// RFC 2822 message with a text and an HTML part. Headers with Vietnamese text
// use RFC 2047 encoded words; bodies are base64 so any UTF-8 is safe.
export function buildMimeMessage(
  message: MailMessage,
  from = process.env.MAIL_FROM ?? '',
): string {
  const boundary = `gu-${Date.now().toString(36)}`;
  const encodeHeader = (value: string) =>
    `=?UTF-8?B?${Buffer.from(value).toString('base64')}?=`;
  const encodeBody = (value: string) =>
    Buffer.from(value).toString('base64').replace(/.{76}/g, '$&\r\n');

  return [
    `From: ${encodeFromHeader(from, encodeHeader)}`,
    `To: ${message.to}`,
    `Subject: ${encodeHeader(message.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodeBody(message.text),
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodeBody(message.html),
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

// `Gu Hà Nội <you@gmail.com>`: only the display name needs encoding.
function encodeFromHeader(
  from: string,
  encodeHeader: (value: string) => string,
): string {
  const match = /^(.*)<(.+)>$/.exec(from.trim());
  if (!match) return from;
  const name = match[1].trim().replace(/^"|"$/g, '');
  return name ? `${encodeHeader(name)} <${match[2]}>` : `<${match[2]}>`;
}

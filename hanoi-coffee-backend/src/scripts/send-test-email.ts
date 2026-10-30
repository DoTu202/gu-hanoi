import 'dotenv/config';
import { MailService } from '../modules/mail/mail.service.js';

/**
 * Checks the Gmail API settings in .env by sending one email:
 *
 *   npm run mail:test -- you@example.com
 *   # on a server after `npm run build`: node dist/scripts/send-test-email.js you@example.com
 */
async function main() {
  const to = process.argv[2];
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    console.error('Cách dùng: npm run mail:test -- email-nhan@example.com');
    process.exit(1);
  }
  const mail = new MailService();
  if (!mail.isConfigured()) {
    console.error(
      'Chưa cấu hình Gmail: cần GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN và MAIL_FROM trong .env.',
    );
    process.exit(1);
  }
  const sent = await mail.send({
    to,
    subject: 'Thử gửi email từ Gu Hà Nội',
    text: 'Nếu bạn đọc được email này, cấu hình Gmail API của backend đã đúng.',
    html: '<p>Nếu bạn đọc được email này, cấu hình Gmail API của backend đã đúng.</p>',
  });
  if (!sent) {
    console.error('Gửi thất bại, xem lỗi Gmail API ở trên.');
    process.exit(1);
  }
  console.log(`Đã gửi email thử tới ${to}. Kiểm tra hộp thư (cả mục Thư rác).`);
}

void main();

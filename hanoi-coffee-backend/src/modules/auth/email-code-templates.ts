import type { EmailCodePurpose } from '@prisma/client';
import type { MailMessage } from '../mail/mail.service.js';

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        ch
      ]!,
  );

const COPY: Record<
  EmailCodePurpose,
  { subject: string; intro: string; ignore: string }
> = {
  PASSWORD_RESET: {
    subject: 'Mã xác nhận đặt lại mật khẩu Gu Hà Nội',
    intro: 'Mã đặt lại mật khẩu Gu Hà Nội của bạn là:',
    ignore:
      'Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này. Mật khẩu của bạn vẫn giữ nguyên.',
  },
  EMAIL_VERIFICATION: {
    subject: 'Mã xác minh email Gu Hà Nội',
    intro: 'Mã xác minh email cho tài khoản Gu Hà Nội của bạn là:',
    ignore:
      'Nếu bạn không đăng ký Gu Hà Nội, hãy bỏ qua email này. Tài khoản chưa xác minh không dùng được.',
  },
};

// The code is not in the subject, so it doesn't show on a locked phone's preview.
export function buildEmailCodeMessage(params: {
  purpose: EmailCodePurpose;
  to: string;
  fullName: string;
  code: string;
  validMinutes: number;
}): MailMessage {
  const { purpose, to, fullName, code, validMinutes } = params;
  const copy = COPY[purpose];
  const text = [
    `Chào ${fullName},`,
    '',
    `${copy.intro} ${code}`,
    `Mã có hiệu lực trong ${validMinutes} phút và chỉ dùng được một lần.`,
    '',
    copy.ignore,
  ].join('\n');

  const html = `<!doctype html>
<html lang="vi">
  <body style="margin:0;padding:24px;background:#FFF8F1;font-family:Arial,Helvetica,sans-serif;color:#2B1B12">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
      <p style="margin:0 0 16px;font-size:16px">Chào ${escapeHtml(fullName)},</p>
      <p style="margin:0 0 12px;font-size:15px">${copy.intro}</p>
      <p style="margin:0 0 16px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#C2410C">${code}</p>
      <p style="margin:0 0 16px;font-size:14px;color:#6B5B4E">Mã có hiệu lực trong ${validMinutes} phút và chỉ dùng được một lần.</p>
      <p style="margin:0;font-size:13px;color:#6B5B4E">${copy.ignore}</p>
    </div>
  </body>
</html>`;

  return { to, subject: copy.subject, text, html };
}

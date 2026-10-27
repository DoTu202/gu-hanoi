/**
 * Môi trường riêng cho e2e: DB `<tên DB dev>_test` và Redis DB số 1, để test không bao giờ
 * ghi vào DB/cache mà app dev đang dùng (thông báo gửi tới Admin/chủ quán thật, tài khoản rác...).
 *
 * Ghi đè bằng `DATABASE_URL_TEST` / `REDIS_URL_TEST` trong `.env` nếu cần.
 */
export interface TestEnv {
  databaseUrl: string;
  databaseName: string;
  /** Chuỗi rỗng = chạy không có cache. */
  redisUrl: string;
}

export function buildTestEnv(env: NodeJS.ProcessEnv = process.env): TestEnv {
  const source =
    env.DATABASE_URL_TEST || deriveTestDatabaseUrl(env.DATABASE_URL);
  const url = new URL(source);
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ''));

  // Chốt an toàn: setup e2e xoá sạch dữ liệu, nên chỉ chạy trên DB có hậu tố _test.
  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `E2E từ chối chạy trên DB "${databaseName}": tên DB test phải kết thúc bằng "_test".`,
    );
  }

  return {
    databaseUrl: url.toString(),
    databaseName,
    redisUrl: env.REDIS_URL_TEST ?? deriveTestRedisUrl(env.REDIS_URL),
  };
}

function deriveTestDatabaseUrl(devUrl: string | undefined): string {
  if (!devUrl) {
    throw new Error(
      'Thiếu DATABASE_URL (hoặc DATABASE_URL_TEST) trong .env để chạy e2e.',
    );
  }
  const url = new URL(devUrl);
  const name = decodeURIComponent(url.pathname.replace(/^\//, ''));
  url.pathname = `/${name.endsWith('_test') ? name : `${name}_test`}`;
  return url.toString();
}

function deriveTestRedisUrl(devUrl: string | undefined): string {
  if (!devUrl) return '';
  const url = new URL(devUrl);
  url.pathname = '/1';
  return url.toString();
}

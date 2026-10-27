import 'dotenv/config';
import { execSync } from 'node:child_process';
import pg from 'pg';
import { createClient } from 'redis';
import { buildTestEnv } from './test-env.js';

/**
 * Chạy một lần trước toàn bộ e2e: tạo DB test nếu chưa có, áp migration, xoá sạch dữ liệu
 * rồi seed lại (tài khoản mẫu, style tag, 75 quán), và xoá cache Redis của test.
 * DB và cache dev không bị đụng tới.
 */
export default async function setup() {
  const { databaseUrl, databaseName, redisUrl } = buildTestEnv();
  const childEnv = { ...process.env, DATABASE_URL: databaseUrl };

  await createDatabaseIfMissing(databaseUrl, databaseName);
  run('npx prisma migrate deploy', childEnv);
  await truncateAllTables(databaseUrl);
  run('npx tsx src/prisma/seed.ts', childEnv);

  if (redisUrl) {
    const redis = createClient({ url: redisUrl });
    redis.on('error', () => {}); // Redis tắt thì test chạy không có cache.
    try {
      await redis.connect();
      await redis.flushDb();
    } catch {
      // Bỏ qua: CacheService cũng tự chạy không cache khi Redis không khả dụng.
    } finally {
      if (redis.isOpen) await redis.quit();
    }
  }
}

function run(command: string, env: NodeJS.ProcessEnv) {
  try {
    execSync(command, { env, stdio: 'pipe' });
  } catch (error) {
    const output = (error as { stdout?: Buffer; stderr?: Buffer }) ?? {};
    console.error(String(output.stdout ?? ''), String(output.stderr ?? ''));
    throw new Error(`E2E setup: lệnh "${command}" thất bại.`);
  }
}

async function createDatabaseIfMissing(
  databaseUrl: string,
  databaseName: string,
) {
  const admin = new URL(databaseUrl);
  admin.pathname = '/postgres';
  admin.search = '';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const exists = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [databaseName],
    );
    if (exists.rowCount === 0) {
      await client.query(
        `CREATE DATABASE "${databaseName.replace(/"/g, '""')}"`,
      );
    }
  } finally {
    await client.end();
  }
}

async function truncateAllTables(databaseUrl: string) {
  const url = new URL(databaseUrl);
  url.search = '';
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    const { rows } = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables
       WHERE schemaname = 'public'
         AND tablename NOT IN ('_prisma_migrations', 'spatial_ref_sys')`,
    );
    if (rows.length > 0) {
      const tables = rows.map((r) => `"public"."${r.tablename}"`).join(', ');
      await client.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
    }
  } finally {
    await client.end();
  }
}

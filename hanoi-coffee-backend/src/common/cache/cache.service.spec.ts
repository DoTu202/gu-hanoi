import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CacheService } from './cache.service.js';

// Uses the Redis from docker-compose (REDIS_URL in .env); skipped when unset.
const describeWithRedis = process.env.REDIS_URL ? describe : describe.skip;

describeWithRedis('CacheService (Redis thật)', () => {
  const cache = new CacheService();
  const unique = `test-${Date.now()}`;

  beforeAll(() => cache.onModuleInit());
  afterAll(() => cache.onModuleDestroy());

  it('lần hai đọc từ cache, không gọi lại loader', async () => {
    const loader = vi.fn().mockResolvedValue({ value: 42 });

    expect(await cache.getOrSet(unique, 30, loader)).toEqual({ value: 42 });
    expect(await cache.getOrSet(unique, 30, loader)).toEqual({ value: 42 });
    expect(loader).toHaveBeenCalledOnce();
  });

  it('invalidateShops làm các khoá quán cũ không còn được dùng', async () => {
    const loader = vi.fn().mockResolvedValueOnce('cũ').mockResolvedValueOnce('mới');

    expect(await cache.getOrSetShops(unique, 30, loader)).toBe('cũ');
    await cache.invalidateShops();
    expect(await cache.getOrSetShops(unique, 30, loader)).toBe('mới');
  });

  it('không cache lỗi của loader', async () => {
    const key = `${unique}-error`;
    await expect(
      cache.getOrSet(key, 30, () => Promise.reject(new Error('404'))),
    ).rejects.toThrow('404');
    expect(await cache.getOrSet(key, 30, () => Promise.resolve('ok'))).toBe('ok');
  });
});

describe('CacheService (không có Redis)', () => {
  it('gọi thẳng loader khi chưa cấu hình REDIS_URL', async () => {
    vi.stubEnv('REDIS_URL', '');
    const cache = new CacheService();
    await cache.onModuleInit();
    const loader = vi.fn().mockResolvedValue('db');

    expect(await cache.getOrSetShops('x', 30, loader)).toBe('db');
    expect(await cache.getOrSetShops('x', 30, loader)).toBe('db');
    expect(loader).toHaveBeenCalledTimes(2);
    vi.unstubAllEnvs();
  });
});

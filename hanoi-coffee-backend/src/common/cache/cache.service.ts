import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { createClient } from 'redis';

const KEY_PREFIX = 'hc';

function createRedisClient(url: string) {
  return createClient({
    url,
    socket: {
      connectTimeout: 2000,
      // Keep retrying in the background, at most every 5s.
      reconnectStrategy: (retries) => Math.min(retries * 500, 5000),
    },
  });
}
const SHOPS_VERSION_KEY = `${KEY_PREFIX}:shops:version`;

// Redis read-through cache. Optional: without REDIS_URL, or while Redis is
// down, every call goes straight to the loader, so the API never fails because
// of the cache.
//
// Shop data uses versioned keys (`hc:shops:v<N>:...`). Any write that changes
// shops or reviews calls invalidateShops(), which bumps N; old keys simply
// expire through their TTL instead of being scanned and deleted.
@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private client: ReturnType<typeof createRedisClient> | null = null;

  async onModuleInit() {
    const url = process.env.REDIS_URL;
    if (!url) {
      this.logger.log('REDIS_URL chưa cấu hình: chạy không có cache.');
      return;
    }

    const client = createRedisClient(url);
    let lastErrorLog = 0;
    client.on('error', (err: unknown) => {
      // Reconnect attempts emit an error each time; log at most once a minute.
      if (Date.now() - lastErrorLog > 60_000) {
        lastErrorLog = Date.now();
        this.logger.warn(
          `Redis không khả dụng, tạm bỏ qua cache: ${String(err)}`,
        );
      }
    });

    this.client = client;
    try {
      await client.connect();
    } catch (err) {
      // reconnectStrategy keeps trying; until then isReady is false.
      this.logger.warn(
        `Không kết nối được Redis lúc khởi động: ${String(err)}`,
      );
    }
  }

  async onModuleDestroy() {
    if (this.client?.isOpen) {
      await this.client.quit().catch(() => undefined);
    }
  }

  private get ready() {
    return Boolean(this.client?.isReady);
  }

  // Returns the cached value for `key`, or runs `loader` and caches its result.
  // Loader errors (e.g. NotFoundException) propagate and are never cached.
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    if (!this.ready) return loader();

    const fullKey = `${KEY_PREFIX}:${key}`;
    try {
      const cached = await this.client!.get(fullKey);
      if (cached !== null) return JSON.parse(cached) as T;
    } catch (err) {
      this.logger.warn(`Đọc cache lỗi (${fullKey}): ${String(err)}`);
      return loader();
    }

    const value = await loader();
    try {
      await this.client!.set(fullKey, JSON.stringify(value), {
        EX: ttlSeconds,
      });
    } catch (err) {
      this.logger.warn(`Ghi cache lỗi (${fullKey}): ${String(err)}`);
    }
    return value;
  }

  // getOrSet inside the current shops namespace (see invalidateShops).
  async getOrSetShops<T>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    if (!this.ready) return loader();
    let version = '0';
    try {
      version = (await this.client!.get(SHOPS_VERSION_KEY)) ?? '0';
    } catch {
      return loader();
    }
    return this.getOrSet(`shops:v${version}:${key}`, ttlSeconds, loader);
  }

  // Call after a write that changes shops, their scores or their reviews.
  async invalidateShops(): Promise<void> {
    if (!this.ready) return;
    try {
      await this.client!.incr(SHOPS_VERSION_KEY);
    } catch (err) {
      this.logger.warn(`Không làm mới được cache quán: ${String(err)}`);
    }
  }
}

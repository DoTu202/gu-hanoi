import 'dotenv/config';
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';
import { buildTestEnv } from './test/test-env.js';

// DB `<dev>_test` + Redis DB 1: e2e never writes to the dev database or cache.
const testEnv = buildTestEnv();

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    env: {
      DATABASE_URL: testEnv.databaseUrl,
      REDIS_URL: testEnv.redisUrl,
      // No real Expo push calls from tests; inbox rows are still written.
      EXPO_PUSH_DISABLED: 'true',
      // No real email either: MailService keeps messages in its outbox, where
      // tests read the verification and password reset codes.
      MAIL_TRANSPORT: 'memory',
      GMAIL_REFRESH_TOKEN: '',
      // Real Google client IDs would make auth/google accept real tokens.
      GOOGLE_CLIENT_IDS: 'e2e-test-client-id',
    },
  },
});

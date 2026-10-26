import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // No real Expo push calls from tests; inbox rows are still written.
    env: { EXPO_PUSH_DISABLED: 'true' },
  },
});

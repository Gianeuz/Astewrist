import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['supabase/functions/*.test.ts', 'packages/cli/*.test.mjs', 'packages/**/src/**/*.test.ts', 'apps/mobile/src/**/*.test.ts'],
    environment: 'node',
  },
});

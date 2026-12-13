import { defineConfig } from 'vitest/config'

// Edge Function logic (supabase/functions/_shared) tested on Node against PGlite.
export default defineConfig({
  test: {
    include: ['supabase/tests/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
})

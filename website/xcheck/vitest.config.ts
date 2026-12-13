import { defineConfig } from 'vitest/config';

/** Konfigurasi khusus harness cross-check (dijalankan lewat `npm run test:parity`). */
export default defineConfig({
  test: {
    include: ['xcheck/parity.test.ts'],
    environment: 'node',
  },
});

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Path relatif supaya hasil build bisa diletakkan di subfolder hosting statis mana pun.
  base: './',
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});

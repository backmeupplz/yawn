import { defineConfig } from 'vitest/config';
import { languages } from './scripts/site.mjs';

export default defineConfig({
  plugins: [languages()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});

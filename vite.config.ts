import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.GLOOMSHAFT_BASE ?? '/hero_game/',
  build: { target: 'es2022', sourcemap: false },
  test: { include: ['tests/**/*.test.ts'] },
});

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Ścieżki względne: GitHub Pages serwuje grę z podkatalogu /nazwa-repo/.
  base: './',
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});

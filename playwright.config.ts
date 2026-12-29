import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Bez karty graficznej WebGL liczy procesor, więc testy dostają zapas czasu, a na CI cały procesor.
  workers: process.env.CI ? 1 : 2,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: 'http://localhost:4173',
    // Proporcje 16:10 i dotyk, jak na Galaxy Tab S10+ trzymanym poziomo.
    viewport: { width: 800, height: 500 },
    hasTouch: true,
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});

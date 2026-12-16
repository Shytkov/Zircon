import { defineConfig } from '@playwright/test';

// Tests run against the local dev server on its own port, in the Chrome that is already
// installed on the machine (no browser download). Behaviour only — no screenshot baselines.
const PORT = 3100;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1400, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: 'node scripts/dev.mjs',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // Local price file only: never touch the real Vercel Blob store from tests.
    env: { PORT: String(PORT), BLOB_READ_WRITE_TOKEN: '' },
  },
});

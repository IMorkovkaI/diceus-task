import { existsSync } from 'node:fs';
import { chromium, defineConfig } from '@playwright/test';

const externalUrl = process.env['BASE_URL'];
const systemChrome = process.platform === 'win32' && !existsSync(chromium.executablePath());
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 12_000 },
  reporter: 'list',
  use: {
    baseURL: externalUrl ?? 'http://127.0.0.1:4200',
    channel: process.env['PLAYWRIGHT_CHANNEL'] ?? (systemChrome ? 'chrome' : undefined),
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: externalUrl ? undefined : [
    { command: 'npm run start:api', url: 'http://127.0.0.1:3001/api/session', reuseExistingServer: !process.env['CI'], timeout: 60_000 },
    { command: 'npm start -- --host 127.0.0.1 --port 4200', url: 'http://127.0.0.1:4200', reuseExistingServer: !process.env['CI'], timeout: 120_000 },
  ],
});

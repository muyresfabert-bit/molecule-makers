import { defineConfig, devices } from '@playwright/test';

const browserChannel = process.env.PLAYWRIGHT_CHANNEL;
const deployedUrl = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: './tests',
  globalSetup: deployedUrl ? undefined : './tests/serve.ts',
  workers: 1,
  use: {
    baseURL: deployedUrl ? deployedUrl.replace(/\/?$/, '/') : 'http://127.0.0.1:4173/',
    channel: browserChannel,
    launchOptions: { args: ['--enable-webgl', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium' } },
  ],
});

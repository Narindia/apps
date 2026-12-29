import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173/hindi/',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'ja-JP',
    timezoneId: 'Asia/Kolkata',
    trace: 'off',
    launchOptions: {
      executablePath: process.env.CHROME_PATH,
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
  },
  webServer: {
    // 公開時と同じく /hindi/ の下で配信する。
    command: 'npm run build && node scripts/serve.mjs',
    url: 'http://localhost:4173/hindi/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

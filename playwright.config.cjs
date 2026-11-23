// E2E + visual regression against a LOCAL mock API (never the real backend).
// Run: npx playwright test            (compare with saved screenshots)
//      npx playwright test --update-snapshots   (accept intended UI changes)
const {defineConfig, devices} = require('@playwright/test');
const MOCK_PORT = 8799, WEB_PORT = 5199;

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  expect: {toHaveScreenshot: {maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide'}},
  use: {baseURL: `http://localhost:${WEB_PORT}`, locale: 'ar-IQ', timezoneId: 'Asia/Baghdad', trace: 'retain-on-failure'},
  projects: [
    {name: 'desktop', use: {...devices['Desktop Chrome'], viewport: {width: 1366, height: 860}}},
    {name: 'mobile', use: {...devices['Pixel 5'], viewport: {width: 375, height: 812}}},
  ],
  webServer: [
    {command: 'node e2e/mock-api.cjs', port: MOCK_PORT, env: {MOCK_PORT: String(MOCK_PORT)}, reuseExistingServer: !process.env.CI},
    {command: `npx vite --port ${WEB_PORT} --strictPort`, url: `http://localhost:${WEB_PORT}`, env: {KOOMA_DEV_API_TARGET: `http://localhost:${MOCK_PORT}`}, reuseExistingServer: !process.env.CI, timeout: 120_000},
  ],
});

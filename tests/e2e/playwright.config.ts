import { defineConfig, devices } from '@playwright/test';

// CP-COMP-01: misma suite en los tres motores y en dos dispositivos móviles.
export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,          // 1 reintento para separar fallas reales de inestabilidad
  reporter: [['html', { open: 'never' }], ['junit', { outputFile: '../../reportes/playwright.xml' }]],
  globalSetup: './helpers/global-setup.ts',
  use: {
    baseURL: process.env.BASE_URL ?? 'https://localhost:8443',
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
    { name: 'android',  use: { ...devices['Pixel 7'] } },
    { name: 'iphone',   use: { ...devices['iPhone 14'] } },
  ],
});

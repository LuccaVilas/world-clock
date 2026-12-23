import { defineConfig, devices } from '@playwright/test';

const local = !process.env.CI;

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results',
  timeout: 60_000,
  fullyParallel: true,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never', outputFolder: '../playwright-report' }]]
    : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    // The suite checks the Spanish interface; a Spanish locale selects it.
    locale: 'es-AR',
    // WebGL in headless CI runs on SwiftShader, Chrome's software renderer.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    {
      name: 'chromium',
      // Locally, use the installed Chrome; CI installs Playwright's Chromium.
      use: { ...devices['Desktop Chrome'], ...(local ? { channel: 'chrome' } : {}) },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], ...(local ? { channel: 'chrome' } : {}) } },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    port: 4173,
    reuseExistingServer: local,
    timeout: 120_000,
  },
});

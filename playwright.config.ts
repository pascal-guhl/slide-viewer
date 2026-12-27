import { defineConfig, devices } from '@playwright/test';

const DEFAULT_PORT = 4321;

const port = Number(process.env['E2E_PORT'] ?? DEFAULT_PORT);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  forbidOnly: Boolean(process.env['CI']),
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: {
    // Without the API proxy, so no test can reach a real API by accident.
    command: `npx ng serve --port ${port} --no-live-reload`,
    cwd: 'apps/web',
    url: baseURL,
    reuseExistingServer: false,
  },
});

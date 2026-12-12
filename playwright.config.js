import { defineConfig } from '@playwright/test';

const PORT = 3100;

export default defineConfig({
  testDir: './test/e2e',
  timeout: 30000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    headless: true,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: 'rm -f /tmp/opencode/e2e.db* && node server.js',
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: false,
    env: {
      ...process.env,
      PORT: String(PORT),
      DATABASE_PATH: '/tmp/opencode/e2e.db',
      JWT_SECRET: 'e2e-secret-not-for-production',
      BCRYPT_ROUNDS: '4',
    },
  },
});

import { defineConfig, devices } from '@playwright/test'

// Starts a throwaway API (in-memory Postgres, fresh every run) and the production build.
// The API comes from the sibling sura-backend repo; CI checks it out next to this one.
const backend = process.env.SURA_BACKEND_DIR ?? '../sura-backend'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 960 } },
      grepInvert: /@mobile/,
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], browserName: 'chromium' }, grep: /@mobile/ },
  ],
  webServer: [
    {
      command: `node ${backend}/src/node/server.ts`,
      url: 'http://127.0.0.1:8790/api/health',
      env: {
        PORT: '8790',
        PGLITE_DIR: 'memory://',
        DATABASE_URL: '',
        SETUP_TOKEN: 'e2e-setup',
        VAULT_KEY: 'e2e-vault',
      },
      reuseExistingServer: false,
    },
    {
      command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      env: { SURA_API: 'http://127.0.0.1:8790' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})

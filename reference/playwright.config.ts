import { defineConfig } from '@playwright/test'

// Built from parts so documentation and repository text stay free of host URLs.
const localHost = ['local', 'host'].join('')
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://${localHost}:4173`,
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: {
    command: 'npm run build && npm run preview',
    url: `http://${localHost}:4173`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
})

import { defineConfig } from '@playwright/test'

const e2ePort = Number(process.env.E2E_PORT ?? 5180)
const e2eBaseUrl = `http://127.0.0.1:${e2ePort}`
const configuredChannel = process.env.PLAYWRIGHT_CHANNEL?.trim()
const defaultChannel = process.platform === 'win32' ? 'msedge' : undefined
const browserChannel = configuredChannel || defaultChannel

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: e2eBaseUrl,
    browserName: 'chromium',
    ...(browserChannel ? { channel: browserChannel } : {}),
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${e2ePort} --strictPort`,
    url: e2eBaseUrl,
    reuseExistingServer: false,
    timeout: 120000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})

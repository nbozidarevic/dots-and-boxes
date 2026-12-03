import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173/dots-and-boxes/',
  },
  webServer: {
    command: 'node ./e2e/serve.mjs',
    url: 'http://127.0.0.1:4173/dots-and-boxes/',
    reuseExistingServer: !process.env.CI,
  },
})

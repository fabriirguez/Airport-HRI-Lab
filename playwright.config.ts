import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5179',
    channel: 'chrome', // system Google Chrome: no browser download needed
    viewport: { width: 1440, height: 900 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  // Production build served statically: same artefact as the classroom demo, no dev-server reloads during tests.
  webServer: { command: 'npx vite build && npx vite preview --port 5179 --strictPort', url: 'http://localhost:5179', reuseExistingServer: false, timeout: 120_000 },
});

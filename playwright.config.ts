import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT) || 4391; // set PORT to run copies of the project at the same time
const ci = !!process.env.CI; // the computers of GitHub have few processors and no graphics card, so a figure draws much slower there
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  workers: ci ? 2 : 4,
  timeout: ci ? 60_000 : 15_000,
  reporter: ci ? 'list' : 'line', // the list says how long each test took
  use: { baseURL: `http://127.0.0.1:${port}`, headless: true },
  projects: [
    { name: 'computer', use: { viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] } },
  ],
  // Reads dist/, so `npm run test:browser` builds first. --ignore-lock lets it run beside a preview that is already open.
  webServer: { command: `npx astro preview --ignore-lock --host 127.0.0.1 --port ${port}`, url: `http://127.0.0.1:${port}/programming/idempotent`, reuseExistingServer: false, timeout: 60_000 },
});

import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests (npm run test:e2e). They run against a production build at E2E_BASE_URL
 * (default http://localhost:3000; start it with `npm run build && npm start`).
 * Tests that write to the live database are opt-in (see each file).
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
});

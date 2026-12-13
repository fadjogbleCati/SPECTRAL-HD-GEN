import { defineConfig, devices } from "@playwright/test";

/**
 * The offline test starts the production server itself (e2e/offline.spec.ts) so it can kill it.
 * Locally PW_CHANNEL=msedge uses the installed Edge; CI installs Playwright's Chromium.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 180_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    channel: process.env.PW_CHANNEL || undefined,
    viewport: { width: 1440, height: 1000 },
  },
});

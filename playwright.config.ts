import { defineConfig, devices } from "@playwright/test";
import { createVisualProjectConfig } from "./src/testing/visual-preset.ts";

const isCI = Boolean(process.env.CI);

export default defineConfig({
  ...createVisualProjectConfig({
    testDir: "./tests/visual",
    outputDir: "./test-results",
    use: { baseURL: "http://localhost:4173" },
    // The preset allows 2% of different pixels, which hid a whole control (the
    // arrows of a tab strip) behind the tolerance. Two runs of the whole suite
    // in the pinned container differ by 0 pixels (checked with
    // `maxDiffPixelRatio: 0`, 70 tests, both times), so 0.02% leaves room for
    // a font or driver update and still fails a moved or missing control.
    expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.0002 } },
  }),
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev-preview",
    url: "http://localhost:4173",
    reuseExistingServer: !isCI,
    timeout: 30_000,
  },
});

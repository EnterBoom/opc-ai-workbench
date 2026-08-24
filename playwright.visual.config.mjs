import { defineConfig } from "@playwright/test";
import browserConfig from "./playwright.config.mjs";

export default defineConfig({
  ...browserConfig,
  testDir: "./tests/visual",
  outputDir: "output/playwright/visual-results",
  snapshotPathTemplate: "{testDir}/__snapshots__/{arg}-{projectName}{ext}",
  use: {
    ...browserConfig.use,
    colorScheme: "light",
    deviceScaleFactor: 1,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  },
});

import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
import browserConfig from "./playwright.config.mjs";

const personalPort = 3311;
const personalBaseURL = `http://127.0.0.1:${personalPort}`;
const personalFixtureRoot = fileURLToPath(new URL("./tests/visual/fixtures/personal", import.meta.url));

export default defineConfig({
  ...browserConfig,
  testDir: "./tests/visual",
  outputDir: "output/playwright/visual-results",
  snapshotPathTemplate: "{testDir}/__snapshots__/{arg}-{projectName}{ext}",
  webServer: [
    ...browserConfig.webServer,
    {
      command: `npm run start -- -H 127.0.0.1 -p ${personalPort}`,
      url: personalBaseURL,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        OPC_DATA_BACKEND: "json",
        OPC_PROJECT_ROOT: personalFixtureRoot,
        OPC_DATA_DIR: personalFixtureRoot,
        OPC_KNOWLEDGE_ROOT: `${personalFixtureRoot}/knowledge-base`,
      },
    },
  ],
  use: {
    ...browserConfig.use,
    colorScheme: "light",
    deviceScaleFactor: 1,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  },
});

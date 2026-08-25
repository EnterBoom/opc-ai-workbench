import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
import browserConfig from "./playwright.config.mjs";

const personalPort = 3311;
const personalBaseURL = `http://127.0.0.1:${personalPort}`;
const personalFixtureRoot = fileURLToPath(new URL("./tests/visual/fixtures/personal", import.meta.url));
export const VISUAL_TEST_NOW = "2026-08-24T12:00:00+08:00";
export const VISUAL_TIME_PRELOAD = fileURLToPath(new URL("./tests/visual/fixed-time.cjs", import.meta.url));

export function visualServerEnv(existingEnv = {}) {
  const preload = `--require=${JSON.stringify(VISUAL_TIME_PRELOAD)}`;
  return {
    ...existingEnv,
    TZ: "Asia/Shanghai",
    OPC_VISUAL_TEST_NOW: VISUAL_TEST_NOW,
    NODE_OPTIONS: [existingEnv.NODE_OPTIONS ?? process.env.NODE_OPTIONS, preload].filter(Boolean).join(" "),
  };
}

const [mockServer, teamServer] = browserConfig.webServer;

export default defineConfig({
  ...browserConfig,
  testDir: "./tests/visual",
  outputDir: "output/playwright/visual-results",
  snapshotPathTemplate: "{testDir}/__snapshots__/{arg}-{projectName}{ext}",
  webServer: [
    {
      ...mockServer,
      env: {
        ...process.env,
        OPC_VISUAL_FIXTURE_DATE: "2026-08-24",
      },
    },
    {
      ...teamServer,
      env: visualServerEnv(teamServer.env),
    },
    {
      command: `npm run start -- -H 127.0.0.1 -p ${personalPort}`,
      url: personalBaseURL,
      reuseExistingServer: false,
      timeout: 30_000,
      env: visualServerEnv({
        ...process.env,
        OPC_DATA_BACKEND: "json",
        OPC_PROJECT_ROOT: personalFixtureRoot,
        OPC_DATA_DIR: personalFixtureRoot,
        OPC_KNOWLEDGE_ROOT: `${personalFixtureRoot}/knowledge-base`,
      }),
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

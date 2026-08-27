import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

const appPort = 3310;
const personalPort = 3311;
const personalProjectsPort = 3312;
const personalKnowledgePort = 3313;
const personalKnowledgeTodayPort = 3314;
const personalSecondaryPort = 3315;
const settingsUnavailablePort = 3316;
const mockPort = 54329;
const baseURL = `http://127.0.0.1:${appPort}`;
const personalBaseURL = `http://127.0.0.1:${personalPort}`;
const personalProjectsBaseURL = `http://127.0.0.1:${personalProjectsPort}`;
const personalKnowledgeBaseURL = `http://127.0.0.1:${personalKnowledgePort}`;
const personalKnowledgeTodayBaseURL = `http://127.0.0.1:${personalKnowledgeTodayPort}`;
const personalSecondaryBaseURL = `http://127.0.0.1:${personalSecondaryPort}`;
const personalFixtureRoot = fileURLToPath(new URL("./tests/visual/fixtures/personal", import.meta.url));
const personalKnowledgeFixtureRoot = fileURLToPath(new URL("./tests/browser/fixtures/personal-knowledge", import.meta.url));
const personalKnowledgeTodayFixtureRoot = fileURLToPath(new URL("./tests/browser/fixtures/personal-knowledge-today", import.meta.url));
const settingsWorkspacesFixtureRoot = fileURLToPath(new URL("./tests/visual/fixtures/settings-workspaces", import.meta.url));

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  outputDir: "output/playwright/test-results",
  reporter: "line",
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "off",
  },
  projects: [
    { name: "mobile-390", use: { viewport: { width: 390, height: 844 } } },
    { name: "tablet-1024", use: { viewport: { width: 1024, height: 768 } } },
    { name: "desktop-1440", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: `node tests/browser/mock-supabase.mjs ${mockPort}`,
      url: `http://127.0.0.1:${mockPort}/health`,
      reuseExistingServer: false,
      timeout: 10_000,
    },
    {
      command: `npm run start -- -H 127.0.0.1 -p ${appPort}`,
      url: `${baseURL}/login`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        OPC_DATA_BACKEND: "supabase",
        OPC_ALLOW_SELF_SIGNUP: "false",
        NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${mockPort}`,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "browser-regression-anon",
        SUPABASE_SERVICE_ROLE_KEY: "browser-regression-service-role",
        SALES_ASSISTANT_URL: "",
        SALES_ASSISTANT_SIGNING_SECRET: "",
        OPC_WORKSPACES_DIR: settingsWorkspacesFixtureRoot,
      },
    },
    {
      command: `npm run start -- -H 127.0.0.1 -p ${settingsUnavailablePort}`,
      url: `http://127.0.0.1:${settingsUnavailablePort}/login`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        OPC_DATA_BACKEND: "supabase",
        OPC_ALLOW_SELF_SIGNUP: "false",
        NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${mockPort}`,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "browser-regression-anon",
        SUPABASE_SERVICE_ROLE_KEY: "",
        SALES_ASSISTANT_URL: "",
        SALES_ASSISTANT_SIGNING_SECRET: "",
        OPC_WORKSPACES_DIR: settingsWorkspacesFixtureRoot,
      },
    },
    {
      command: `node tests/browser/start-personal.mjs ${personalPort}`,
      url: personalBaseURL,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `node tests/browser/start-personal-projects.mjs ${personalProjectsPort}`,
      url: personalProjectsBaseURL,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `npm run start -- -H 127.0.0.1 -p ${personalKnowledgePort}`,
      url: personalKnowledgeBaseURL,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        OPC_DATA_BACKEND: "json",
        OPC_PROJECT_ROOT: personalKnowledgeFixtureRoot,
        OPC_DATA_DIR: personalKnowledgeFixtureRoot,
        OPC_KNOWLEDGE_ROOT: `${personalKnowledgeFixtureRoot}/knowledge-base`,
      },
    },
    {
      command: `npm run start -- -H 127.0.0.1 -p ${personalKnowledgeTodayPort}`,
      url: personalKnowledgeTodayBaseURL,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        OPC_DATA_BACKEND: "json",
        OPC_PROJECT_ROOT: personalKnowledgeTodayFixtureRoot,
        OPC_DATA_DIR: personalKnowledgeTodayFixtureRoot,
        OPC_KNOWLEDGE_ROOT: `${personalFixtureRoot}/knowledge-base`,
      },
    },
    {
      command: `node tests/browser/start-personal-secondary.mjs ${personalSecondaryPort}`,
      url: personalSecondaryBaseURL,
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});

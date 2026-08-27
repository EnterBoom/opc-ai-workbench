import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import browserConfig from "../playwright.config.mjs";
import visualConfig, {
  VISUAL_TEST_NOW,
  VISUAL_TIME_PRELOAD,
  visualServerEnv,
} from "../playwright.visual.config.mjs";

const fixedIso = "2026-08-24T04:00:00.000Z";
const fixedEpoch = Date.parse(fixedIso);

function child(script, env = {}) {
  return spawnSync(process.execPath, ["--require", VISUAL_TIME_PRELOAD, "--eval", script], {
    encoding: "utf8",
    env: { ...process.env, TZ: "Asia/Shanghai", OPC_VISUAL_TEST_NOW: VISUAL_TEST_NOW, ...env },
  });
}

test("visual clock preserves the native Date contract", () => {
  const result = child(`
    const explicit = new Date("2025-01-01T00:00:00.000Z");
    const local = new Date(2025, 0, 1);
    console.log(JSON.stringify({
      constructed: new Date().toISOString(),
      now: Date.now(),
      called: Date(),
      calledEpoch: Date.parse(Date()),
      explicit: explicit.toISOString(),
      local: [local.getFullYear(), local.getMonth(), local.getDate()],
      parsed: Date.parse("2025-01-01T00:00:00.000Z"),
      utc: Date.UTC(2025, 0, 1),
      instance: new Date() instanceof Date,
      prototype: Object.getPrototypeOf(new Date()) === Date.prototype,
    }));
  `);
  assert.equal(result.status, 0, result.stderr);
  const value = JSON.parse(result.stdout);
  assert.equal(value.constructed, fixedIso);
  assert.equal(value.now, fixedEpoch);
  assert.match(value.called, /Mon Aug 24 2026/);
  assert.equal(value.calledEpoch, fixedEpoch);
  assert.equal(value.explicit, "2025-01-01T00:00:00.000Z");
  assert.deepEqual(value.local, [2025, 0, 1]);
  assert.equal(value.parsed, Date.parse("2025-01-01T00:00:00.000Z"));
  assert.equal(value.utc, Date.UTC(2025, 0, 1));
  assert.equal(value.instance, true);
  assert.equal(value.prototype, true);
});

test("visual clock preload is a no-op without its explicit environment flag", () => {
  const direct = spawnSync(process.execPath, ["--eval", "const native = Date; require(process.argv[1]); console.log(native === Date);", VISUAL_TIME_PRELOAD], {
    encoding: "utf8",
    env: { ...process.env, OPC_VISUAL_TEST_NOW: "" },
  });
  assert.equal(direct.status, 0, direct.stderr);
  assert.equal(direct.stdout.trim(), "true");
});

test("visual clock preload fails fast for an invalid instant", () => {
  const result = child("void 0", { OPC_VISUAL_TEST_NOW: "not-a-date" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Invalid OPC_VISUAL_TEST_NOW: not-a-date/);
});

test("visual config fixes only the Team and deterministic Personal Next servers", () => {
  assert.equal(visualConfig.webServer.length, 5);
  const [mock, team, personal, personalProjects, personalKnowledge] = visualConfig.webServer;
  assert.equal(mock.env?.OPC_VISUAL_TEST_NOW, undefined);
  assert.equal(mock.env.OPC_VISUAL_FIXTURE_DATE, "2026-08-24");
  assert.doesNotMatch(mock.env.NODE_OPTIONS || "", /fixed-time\.cjs/);
  for (const server of [team, personal, personalProjects, personalKnowledge]) {
    assert.equal(server.env.OPC_VISUAL_TEST_NOW, VISUAL_TEST_NOW);
    assert.equal(server.env.TZ, "Asia/Shanghai");
    assert.match(server.env.NODE_OPTIONS, new RegExp(VISUAL_TIME_PRELOAD.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.equal(team.env.OPC_DATA_BACKEND, "supabase");
  assert.equal(personal.env.OPC_DATA_BACKEND, "json");
  assert.equal(personalProjects.env.OPC_DATA_BACKEND, "json");
  assert.equal(personalKnowledge.env.OPC_DATA_BACKEND, "json");
  assert.notEqual(personalProjects.env.OPC_PROJECT_ROOT, personal.env.OPC_PROJECT_ROOT);
  assert.notEqual(personalKnowledge.env.OPC_PROJECT_ROOT, personal.env.OPC_PROJECT_ROOT);
});

test("normal browser config remains on the real clock", () => {
  for (const server of browserConfig.webServer) {
    assert.equal(server.env?.OPC_VISUAL_TEST_NOW, undefined);
    assert.equal(server.env?.OPC_VISUAL_FIXTURE_DATE, undefined);
    assert.doesNotMatch(server.env?.NODE_OPTIONS || "", /fixed-time\.cjs/);
  }
});

test("visual NODE_OPTIONS preserves existing options and quotes the absolute preload path", () => {
  const env = visualServerEnv({ NODE_OPTIONS: "--no-warnings" });
  assert.equal(env.NODE_OPTIONS, `--no-warnings --require=${JSON.stringify(VISUAL_TIME_PRELOAD)}`);
  assert.equal(VISUAL_TIME_PRELOAD.startsWith("/"), true);

  const temporaryRoot = mkdtempSync(path.join(os.tmpdir(), "opc visual clock "));
  const spacedPreload = path.join(temporaryRoot, "fixed time.cjs");
  copyFileSync(VISUAL_TIME_PRELOAD, spacedPreload);
  try {
    const result = spawnSync(process.execPath, ["--eval", "console.log(new Date().toISOString())"], {
      encoding: "utf8",
      env: {
        ...process.env,
        TZ: "Asia/Shanghai",
        OPC_VISUAL_TEST_NOW: VISUAL_TEST_NOW,
        NODE_OPTIONS: `--no-warnings --require=${JSON.stringify(spacedPreload)}`,
      },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), fixedIso);
  } finally {
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

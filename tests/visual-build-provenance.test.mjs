import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  ensureVisualBuild,
  VISUAL_BUILD_MARKER,
} from "../scripts/ensure-visual-build.mjs";

async function createFixture() {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), "opc-visual-build-"));
  await mkdir(path.join(rootDir, "app"), { recursive: true });
  await writeFile(path.join(rootDir, "package.json"), '{"scripts":{"build":"next build"}}\n');
  await writeFile(path.join(rootDir, "package-lock.json"), '{"lockfileVersion":3}\n');
  await writeFile(path.join(rootDir, "app/page.js"), "export default function Page() { return null; }\n");
  return rootDir;
}

async function withFixture(run) {
  const rootDir = await createFixture();
  try {
    await run(rootDir);
  } finally {
    await rm(rootDir, { recursive: true, force: true });
  }
}

function fakeBuilder(counter) {
  return async ({ rootDir }) => {
    counter.count += 1;
    await mkdir(path.join(rootDir, ".next"), { recursive: true });
    await writeFile(path.join(rootDir, ".next/build-id"), String(counter.count));
  };
}

test("missing provenance marker requires a canonical build", async () => {
  await withFixture(async (rootDir) => {
    const counter = { count: 0 };
    const result = await ensureVisualBuild({ rootDir, buildRunner: fakeBuilder(counter) });

    assert.equal(result.action, "build");
    assert.equal(result.reason, "missing-build");
    assert.equal(counter.count, 1);
    assert.equal(JSON.parse(await readFile(path.join(rootDir, VISUAL_BUILD_MARKER))).version, 1);
  });
});

test("matching provenance marker safely reuses the build", async () => {
  await withFixture(async (rootDir) => {
    const counter = { count: 0 };
    const buildRunner = fakeBuilder(counter);
    await ensureVisualBuild({ rootDir, buildRunner });
    const result = await ensureVisualBuild({ rootDir, buildRunner });

    assert.equal(result.action, "reuse");
    assert.equal(result.reason, "matching-marker");
    assert.equal(counter.count, 1);
  });
});

test("source content change invalidates provenance and rebuilds", async () => {
  await withFixture(async (rootDir) => {
    const counter = { count: 0 };
    const buildRunner = fakeBuilder(counter);
    await ensureVisualBuild({ rootDir, buildRunner });
    await writeFile(path.join(rootDir, "app/page.js"), "export default function Page() { return 'changed'; }\n");
    const result = await ensureVisualBuild({ rootDir, buildRunner });

    assert.equal(result.action, "build");
    assert.equal(result.reason, "fingerprint-mismatch");
    assert.equal(counter.count, 2);
  });
});

test("corrupt provenance marker is rejected and rebuilt", async () => {
  await withFixture(async (rootDir) => {
    const counter = { count: 0 };
    const buildRunner = fakeBuilder(counter);
    await ensureVisualBuild({ rootDir, buildRunner });
    await writeFile(path.join(rootDir, VISUAL_BUILD_MARKER), "{not-json\n");
    const result = await ensureVisualBuild({ rootDir, buildRunner });

    assert.equal(result.action, "build");
    assert.equal(result.reason, "corrupt-marker");
    assert.equal(counter.count, 2);
  });
});

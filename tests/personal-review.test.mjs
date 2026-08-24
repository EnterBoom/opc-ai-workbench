import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildDailyReview, buildWeeklyReview } from "../lib/review.mjs";

test("personal fixture builds deterministic reviews without mutation", async () => {
  const state = JSON.parse(await readFile(new URL("./visual/fixtures/personal/workspace.json", import.meta.url), "utf8"));
  const before = structuredClone(state);
  const reference = new Date("2026-08-24T12:00:00+08:00");

  const daily = buildDailyReview(state, reference);
  const weekly = buildWeeklyReview(state, reference);

  assert.equal(daily.date, "2026-08-24");
  assert.equal(daily.evidence.length, 1);
  assert.equal(weekly.range, "2026-08-18 至 2026-08-24");
  assert.equal(weekly.completed.length, 1);
  assert.deepEqual(state, before);
});

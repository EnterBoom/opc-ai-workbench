import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

function selectorEntries(css) {
  const entries = [];
  for (const match of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g)) {
    const prelude = match[1].trim();
    if (!prelude || prelude.startsWith("@") || /^(from|to|\d+%)$/.test(prelude)) continue;
    entries.push(...prelude.split(",").map((entry) => entry.trim()));
  }
  return entries;
}

test("Personal V5 owners are fully root scoped and do not create a second token system", async () => {
  for (const path of ["app/styles/v5/personal-shell.css", "app/styles/v5/personal-today.css"]) {
    const css = await read(path);
    const selectors = selectorEntries(css);
    assert.ok(selectors.length > 0, `${path} should contain selectors`);
    assert.equal(selectors.every((selector) => selector.startsWith(".personal-workspace-app")), true, path);
    assert.equal(css.includes("!important"), false, path);
    assert.equal(css.includes(":has("), false, path);
    assert.equal(css.includes("[href"), false, path);
    assert.equal(/--[a-z0-9-]+\s*:/.test(css), false, `${path} must only consume existing tokens`);
  }
});

test("Personal semantic root and V5 stylesheet order stay additive and bounded", async () => {
  const [page, layout] = await Promise.all([read("app/page.js"), read("app/layout.js")]);
  assert.match(page, /<main className="page-shell workspace-app personal-workspace-app">/);
  const order = [
    'import "./styles/v5/team-secondary.css";',
    'import "./styles/v5/personal-shell.css";',
    'import "./styles/v5/personal-today.css";',
    'import "./styles/v5/task-overlay.css";',
  ].map((entry) => layout.indexOf(entry));
  assert.equal(order.every((position) => position >= 0), true);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test("Personal Today keeps its navigation, data, planning, and New Task wiring", async () => {
  const [page, today] = await Promise.all([
    read("app/page.js"),
    read("components/personal-workspace/PersonalTodayView.js"),
  ]);
  for (const key of [
    "activeProjects", "closingProjects", "knowledgeReview", "runs", "newTask",
    "taskById", "projectById", "runById",
  ]) assert.match(page, new RegExp(`\\b${key}\\b`));
  for (const prop of [
    "activeProjects", "defaultProjectId", "initialKind", "initialSummary", "initialTitle", "workspaceId", "members",
  ]) assert.match(today, new RegExp(`\\b${prop}=`));
  for (const prop of ["monthCalendar", "timeline", "taskStatusLabels", "workspaceId", "projectsHref"]) {
    assert.match(today, new RegExp(`\\b${prop}=`));
  }
  assert.equal((today.match(/className="metric"/g) || []).length, 4);
  assert.equal((today.match(/className="attention-dot"/g) || []).length, 4);
  assert.equal((today.match(/<PersonalTaskCard/g) || []).length, 1);
});

test("Personal Today legacy metric and dashboard panel owners are retired", async () => {
  const globals = await read("app/globals.css");
  assert.equal(/^\.metric-grid(?:\s|\{|\.)/m.test(globals), false);
  assert.equal(/^\.dashboard-panel\s*\{/m.test(globals), false);
  assert.equal(/^\.dashboard-execution-grid\s*\{/m.test(globals), false);
  assert.equal(/^\.today-context-grid\s*\{/m.test(globals), false);
});

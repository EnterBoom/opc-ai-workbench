import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import postcss from "postcss";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("Management V5 keeps one bounded presentation owner and the frozen read-only contract", async () => {
  const [source, css, layout, route, globals, light] = await Promise.all([
    read("components/ManagementDashboard.js"),
    read("app/styles/v5/management.css"),
    read("app/layout.js"),
    read("app/management/[id]/page.js"),
    read("app/globals.css"),
    read("app/styles/light-operating-system.css"),
  ]);

  const selectors = [];
  const declarations = [];
  postcss.parse(css).walkRules((rule) => selectors.push(...rule.selectors));
  postcss.parse(css).walkDecls((declaration) => declarations.push(declaration));

  assert.ok(selectors.length > 0);
  assert.equal(selectors.every((selector) => selector.startsWith(".management-page")), true);
  assert.equal((css.match(/!important/g) || []).length, 0);
  assert.equal((css.match(/:has\(/g) || []).length, 0);
  assert.equal(declarations.filter((declaration) => declaration.prop.startsWith("--")).length, 0);
  assert.doesNotMatch(css, /#[a-zA-Z_-]|\[href|\[class\*=|view=|management-workspace-app/);
  assert.match(layout, /import "\.\/styles\/v5\/management\.css";/);

  for (const contract of [
    "management-hero", "management-attention", "management-report-command",
    "management-growth-section", "management-ai-section", "management-metric-grid",
    "management-risk-section", "management-projects-section", "management-members-section",
    "management-review-section",
  ]) assert.match(source, new RegExp(contract));

  assert.equal(/<form\b|\baction=|\bformAction=/.test(source), false);
  assert.doesNotMatch(source, /className="dashboard-panel-heading"|className="panel-index"|className="card management/);
  assert.match(route, /readManagementWorkspaceSnapshot/);
  assert.match(route, /buildManagementDashboard/);
  assert.match(route, /buildManagerInsights/);
  assert.doesNotMatch(route, /management\.css|management-subsection-heading/);

  for (const legacy of [
    "management-panel", "management-project", "management-member", "management-growth-list",
    "management-risk-grid", "management-project-grid", "management-review-grid",
    "management-result-grid", "management-metric-grid", "management-report-command",
  ]) {
    const pattern = new RegExp(`^\\s*\\.${legacy}(?:\\s|,|\\{|:)`, "m");
    assert.equal(pattern.test(globals), false, `globals:${legacy}`);
    assert.equal(pattern.test(light), false, `light:${legacy}`);
  }
});

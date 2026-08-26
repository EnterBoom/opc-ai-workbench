import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import postcss from "postcss";

const source = await readFile(
  new URL("../components/team-workspace/ReviewView.js", import.meta.url),
  "utf8",
);
const reviewCss = await readFile(
  new URL("../app/styles/v5/team-review.css", import.meta.url),
  "utf8",
);
const iaCss = await readFile(
  new URL("../app/styles/work-os-ia-overrides.css", import.meta.url),
  "utf8",
);

test("Team Review keeps its frozen evidence derivation and presentation order", () => {
  assert.match(source, /buildDailyReview\(state\)/);
  assert.match(source, /buildWeeklyReview\(state\)/);
  assert.match(source, /run\.runType === "growth"/);
  assert.match(
    source,
    /\[\.\.\.\(state\.workReports \|\| \[\]\)\]\.sort\(\(a, b\) =>\s*String\(b\.periodEnd\)\.localeCompare\(String\(a\.periodEnd\)\)/,
  );

  const orderedClasses = [
    "review-daily-panel",
    "review-weekly-panel",
    "review-history-panel",
    "review-growth-panel",
  ];
  let previousIndex = -1;
  for (const className of orderedClasses) {
    const index = source.indexOf(className);
    assert.ok(index > previousIndex, `${className} must preserve Review reading order`);
    previousIndex = index;
  }

  for (const field of [
    "daily.summary",
    "daily.blockers",
    "daily.nextActions",
    "daily.evidence",
    "weekly.summary",
    "weekly.completed",
    "weekly.recurringBlockers",
    "report.status",
    "report.reportType",
    "report.userId",
    "report.periodStart",
    "report.periodEnd",
    "report.content",
    "report.workflowState?.revisions",
    "run.completedAt",
    "run.subjectUserId",
    "run.summary",
    "run.artifact?.evidenceRefs",
  ]) {
    assert.ok(source.includes(field), `${field} must remain visible in Team Review`);
  }

  assert.doesNotMatch(source, /useState|useEffect|<form|<button|<Link/);
});

test("Team Review CSS has one scoped owner without a legacy Review chain", () => {
  const selectors = [];
  const declarations = [];
  postcss.parse(reviewCss).walkRules((rule) => selectors.push(...rule.selectors));
  postcss.parse(reviewCss).walkDecls((declaration) => declarations.push(declaration));

  assert.ok(selectors.length > 0);
  assert.ok(selectors.every((selector) => selector.startsWith(".team-workspace-app")));
  assert.equal((reviewCss.match(/!important/g) || []).length, 0);
  assert.equal((reviewCss.match(/:has\(/g) || []).length, 0);
  assert.equal(declarations.filter((declaration) => declaration.prop.startsWith("--")).length, 0);
  assert.doesNotMatch(reviewCss, /\[href|\[class\*=|view=review/);
  assert.doesNotMatch(iaCss, /review-history-panel|review-growth-panel|report-history-list/);
});

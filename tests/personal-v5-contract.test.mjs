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
  for (const path of ["app/styles/v5/personal-shell.css", "app/styles/v5/personal-today.css", "app/styles/v5/personal-projects.css", "app/styles/v5/personal-knowledge.css", "app/styles/v5/personal-secondary.css"]) {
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
    'import "./styles/v5/personal-projects.css";',
    'import "./styles/v5/personal-knowledge.css";',
    'import "./styles/v5/personal-secondary.css";',
    'import "./styles/v5/task-overlay.css";',
  ].map((entry) => layout.indexOf(entry));
  assert.equal(order.every((position) => position >= 0), true);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test("Personal Knowledge V5 preserves explicit human authority and retires legacy owners", async () => {
  const [knowledge, globals] = await Promise.all([
    read("components/personal-workspace/PersonalKnowledgeView.js"),
    read("app/globals.css"),
  ]);
  assert.match(knowledge, /className="workspace-section personal-knowledge-workbench"/);
  assert.equal((knowledge.match(/<form\b/g) || []).length, 11);
  assert.equal((knowledge.match(/<FormDialog\b/g) || []).length, 5);
  for (const action of [
    "applyOpcDistillationBatchAction", "confirmKnowledgeDocumentAction", "confirmKnowledgeDocumentsAction",
    "createOpcIntakeAction", "promoteAllOpcIntakesAction", "promoteOpcIntakeAction",
    "reviseKnowledgeDocumentAction", "startOpcDistillationBatchAction", "updateWorkspaceKnowledgeAction",
  ]) assert.match(knowledge, new RegExp(action));
  for (const key of ["knowledgeHrefs.overview", "knowledgeHrefs.organize", "knowledgeHrefs.distill", "knowledgeHrefs.chat", "knowledgeHrefs.review.questions", "knowledgeHrefs.review.documents", "knowledgeHrefs.review.intakes", "knowledgeHrefs.documentGroup.review", "knowledgeHrefs.documentGroup.draft", "knowledgeHrefs.documentGroup.gaps", "knowledgeHrefs.documentByPath"]) {
    assert.match(knowledge, new RegExp(key.replaceAll(".", "\\.")));
  }
  for (const selector of ["knowledge-grid", "knowledge-card", "knowledge-review", "knowledge-action-grid", "distillation-workspace", "proposal-card", "intake-select-row", "intake-list", "intake-item"]) {
    assert.equal(new RegExp(`^\\.${selector}(?:\\s|,|\\{|:)`, "m").test(globals), false, selector);
  }
});

test("Personal Projects V5 keeps its bounded presentation and rich Task contract", async () => {
  const [projects, task, globals] = await Promise.all([
    read("components/personal-workspace/PersonalProjectsView.js"),
    read("components/personal-workspace/PersonalTaskCard.js"),
    read("app/globals.css"),
  ]);
  assert.match(projects, /className="workspace-section personal-projects-workspace"/);
  assert.match(projects, /className="card project-card personal-project-object"/);
  for (const key of ["scopeByName", "projectById", "newTaskByProjectId", "retrospectiveByProjectId", "runById"]) {
    assert.match(projects, new RegExp(`projectHrefs\\.${key}`));
  }
  for (const action of [
    "createOpcProjectAction", "applyOpcDependencySuggestionsAction", "updateOpcProjectAction",
    "closeOpcProjectAction", "reopenOpcProjectAction", "createOpcProjectRetrospectiveAction",
  ]) assert.match(projects, new RegExp(action));
  assert.match(projects, /\[\s*\["active", "进行中"[\s\S]*\["closing", "待收尾"[\s\S]*\["done", "已完成"[\s\S]*\["archived", "已归档"/);
  assert.match(task, /<details className="task-detail"/);
  for (const capability of [
    "task-execution-grid", "task-checklist", "task-metrics", "legacy-task-panel", "codex-run-brief",
    "排期与依赖", "评论", "任务状态", "生成候选产物草稿",
  ]) assert.match(task, new RegExp(capability));
  assert.equal(globals.includes(".personal-projects-workspace"), false);
  assert.equal(/^\.project-layout(?:\s|\{|,)/m.test(globals), false);
  assert.equal(/^\.project-list(?:\s|\{|,)/m.test(globals), false);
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

test("Personal secondary views preserve business contracts and retire their old presentation owners", async () => {
  const [content, runs, review, globals, light, ia, management] = await Promise.all([
    read("components/personal-workspace/PersonalContentView.js"),
    read("components/personal-workspace/PersonalRunsView.js"),
    read("components/personal-workspace/PersonalReviewView.js"),
    read("app/globals.css"),
    read("app/styles/light-operating-system.css"),
    read("app/styles/work-os-ia-overrides.css"),
    read("components/ManagementDashboard.js"),
  ]);

  assert.match(content, /className="workspace-section personal-content-workflow"/);
  for (const stage of ["草稿", "已预测", "已拍摄", "已发布", "已复盘"]) assert.match(content, new RegExp(stage));
  for (const contract of ["content.items", "item.stage", "item.stageLabel", "item.nextAction", "item.scriptPath", "item.predictionPath", "item.videoDir", "itemTaskHrefs[item.id]", "newTaskHref"]) {
    assert.match(content, new RegExp(contract.replaceAll("[", "\\[").replaceAll("]", "\\]").replaceAll(".", "\\.")));
  }

  assert.match(runs, /className="workspace-section personal-runs-evidence"/);
  assert.match(runs, /action=\{acceptOpcRunAction\}/);
  assert.match(runs, /name="workspaceId" value=\{workspaceId\}/);
  assert.match(runs, /name="runId" value=\{run\.id\}/);
  for (const status of ["proposed", "accepted", "failed"]) assert.match(runs, new RegExp(`run\\.status === "${status}"`));
  assert.match(runs, /: "运行中"/);
  for (const contract of ["taskId", "createdAt", "error", "summary", "knowledgeGap", "inputRefs", "artifact", "artifactPath", "focusRunId"]) assert.match(runs, new RegExp(contract));
  assert.equal((runs.match(/<details\b/g) || []).length, 2);

  assert.match(review, /className="workspace-section personal-review-workspace"/);
  for (const selector of ["personal-review-grid", "personal-review-panel", "personal-review-heading", "personal-review-index"]) {
    assert.match(review, new RegExp(`className="${selector}"`));
  }
  for (const legacySelector of ["team-today-grid", "dashboard-focus-panel", "dashboard-panel-heading", "panel-index", 'className="card']) {
    assert.equal(review.includes(legacySelector), false, `Personal Review must retire ${legacySelector}`);
  }
  assert.match(review, /buildDailyReview\(state\)/);
  assert.match(review, /buildWeeklyReview\(state\)/);
  for (const contract of ["daily.summary", "daily.blockers", "daily.nextActions", "daily.evidence", "weekly.summary", "weekly.completed", "weekly.recurringBlockers", "weekly.evidenceCount"]) assert.match(review, new RegExp(contract.replace(".", "\\.")));
  assert.equal(/<form\b|<button\b|\baction=|\bformAction=/.test(review), false, "Personal Review remains read only");

  for (const [name, css] of [["globals", globals], ["light", light], ["ia", ia]]) {
    for (const selector of ["content-flow", "content-grid", "content-item", "run-list", "run-card", "team-today-grid"]) {
      assert.equal(new RegExp(`^\\s*\\.${selector}(?:\\s|,|\\{|:)`, "m").test(css), false, `${name}:${selector}`);
    }
  }
  assert.match(globals, /^\.dashboard-panel-heading/m);
  assert.match(management, /className="management-subsection-heading"/);
  assert.doesNotMatch(management, /className="dashboard-panel-heading"/);
});

test("browser Personal Projects fixture stays isolated from visual baseline provenance", async () => {
  const [config, launcher] = await Promise.all([
    read("playwright.config.mjs"),
    read("tests/browser/start-personal-projects.mjs"),
  ]);

  assert.match(config, /node tests\/browser\/start-personal-projects\.mjs/);
  assert.match(launcher, /tests\/visual\/fixtures\/personal-projects/);
  assert.match(launcher, /output\/playwright\/personal-projects-fixture/);
  assert.match(launcher, /await cp\(sourceRoot, fixtureRoot/);
});

test("browser Personal fixture stays isolated from the tracked visual baseline", async () => {
  const [config, launcher] = await Promise.all([
    read("playwright.config.mjs"),
    read("tests/browser/start-personal.mjs"),
  ]);

  assert.match(config, /node tests\/browser\/start-personal\.mjs/);
  assert.match(launcher, /tests\/visual\/fixtures\/personal/);
  assert.match(launcher, /output\/playwright\/personal-fixture/);
  assert.match(launcher, /await cp\(sourceRoot, fixtureRoot/);
});

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import test from "node:test";
import postcss from "postcss";

const read = (file) => fs.readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("Team secondary views keep their frozen product contracts", async () => {
  const [tools, knowledge, runs, content] = await Promise.all([
    read("components/team-workspace/ToolsView.js"),
    read("components/team-workspace/KnowledgeView.js"),
    read("components/team-workspace/RunsView.js"),
    read("components/team-workspace/ContentView.js"),
  ]);

  assert.match(tools, /process\.env\.SALES_ASSISTANT_URL\s*&&\s*process\.env\.SALES_ASSISTANT_SIGNING_SECRET/);
  assert.match(tools, /\["owner", "admin"\]\.includes\(state\.role\)[\s\S]*businessRole === "boss"/);
  assert.match(tools, /\(state\.managementScope\?\.directReportIds \|\| \[\]\)\.length > 0/);
  for (const target of [
    "/management/${state.workspaceId}",
    "/settings/members?team=${state.workspaceId}",
    "/settings/integrations?team=${state.workspaceId}",
    "/settings/workflows?team=${state.workspaceId}",
    'href(state.workspaceId, "knowledge")',
    'href(state.workspaceId, "runs")',
    "/api/tools/sales-assistant?team=${state.workspaceId}&project=${project.id}",
  ]) assert.ok(tools.includes(target), `missing frozen Tools target: ${target}`);
  assert.match(tools, /\["active", "waiting"\]\.includes\(project\.status\)/);
  assert.doesNotMatch(tools, /useState|useEffect|<button|<form/);

  assert.match(knowledge, /state\.knowledge\.length/);
  assert.match(knowledge, /state\.knowledge\.map\(\(item\) =>/);
  assert.match(knowledge, /item\.visibility === "team" \? "团队" : "私人"/);
  assert.match(knowledge, /item\.title/);
  assert.match(knowledge, /item\.status/);
  assert.match(knowledge, /当前范围没有可见知识/);

  assert.match(runs, /state\.runs\.length/);
  assert.match(runs, /state\.runs\.map\(\(run\) =>/);
  assert.match(runs, /id=\{`team-run-\$\{run\.id\}`\}/);
  assert.match(runs, /state\.tasks\.find\(\(task\) => task\.id === run\.taskId\)\?\.title/);
  assert.match(runs, /"团队任务"/);
  assert.match(runs, /run\.summary \|\| "暂无摘要"/);
  assert.match(runs, /还没有团队执行记录/);

  assert.match(content, /className="workspace-section team-content-boundary"/);
  assert.match(content, /团队 Workspace 不会自动读取或共享个人内容素材/);
  assert.match(content, /href="\/\?view=content"/);
  assert.match(content, /回到本地个人工作台/);
});

test("Team secondary CSS keeps its scoped owner while migrated Personal views retire shared legacy", async () => {
  const [css, personalKnowledge, personalSecondary, light, company, globals] = await Promise.all([
    read("app/styles/v5/team-secondary.css"),
    read("app/styles/v5/personal-knowledge.css"),
    read("app/styles/v5/personal-secondary.css"),
    read("app/styles/light-operating-system.css"),
    read("app/styles/company-pilot.css"),
    read("app/globals.css"),
  ]);
  const root = postcss.parse(css);
  const selectors = [];
  root.walkRules((rule) => selectors.push(...(rule.selectors || [rule.selector])));
  assert.ok(selectors.length > 0);
  assert.ok(selectors.every((selector) => selector.trim().startsWith(".team-workspace-app")));
  assert.ok(selectors.every((selector) => !selector.includes(":has(")));
  assert.ok(selectors.every((selector) => !/\[href|view=|data-view|workspace-route/.test(selector)));
  root.walkDecls((decl) => {
    assert.notEqual(decl.important, true, `${decl.prop} must not use !important`);
    assert.ok(!decl.prop.startsWith("--"), `new token declaration is not allowed: ${decl.prop}`);
  });
  for (const section of ["/* Tools */", "/* Knowledge */", "/* Runs */", "/* Content */"]) {
    assert.ok(css.includes(section), `missing CSS owner section ${section}`);
  }

  assert.doesNotMatch(light, /\.tool-shortcuts|\.tool-shortcut/);
  assert.doesNotMatch(company, /\.tool-library-card|\.tool-project-links/);
  assert.match(company, /\.tool-kicker/);
  assert.match(personalSecondary, /\.personal-workspace-app \.personal-runs-evidence \.run-list/);
  assert.doesNotMatch(light, /\.run-list/);
  assert.doesNotMatch(globals, /^\.run-list(?:\s|,|\{)/m);
  assert.match(personalKnowledge, /\.personal-workspace-app \.personal-knowledge-workbench \.knowledge-grid/);
  assert.doesNotMatch(light, /\.knowledge-grid/);
  assert.doesNotMatch(globals, /^\.knowledge-grid(?:\s|,|\{)/m);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

test("work reports live in My Work and orchestration lives in settings", async () => {
  const [workspace, today, tools, settings, page, management] = await Promise.all([
    fs.readFile(new URL("../components/TeamWorkspace.js", import.meta.url), "utf8"),
    fs.readFile(new URL("../components/team-workspace/TodayView.js", import.meta.url), "utf8"),
    fs.readFile(new URL("../components/team-workspace/ToolsView.js", import.meta.url), "utf8"),
    fs.readFile(new URL("../app/settings/workflows/page.js", import.meta.url), "utf8"),
    fs.readFile(new URL("../app/page.js", import.meta.url), "utf8"),
    fs.readFile(new URL("../components/ManagementDashboard.js", import.meta.url), "utf8"),
  ]);
  assert.match(today, /function DailyPlanPanel/);
  assert.match(today, /saveTeamReportDraftAction/);
  assert.doesNotMatch(workspace, /function ReportsView/);
  assert.match(tools, /function ToolsView[\s\S]*const canManageWorkflows\s*=/);
  assert.match(settings, /工作协同规则/);
  assert.match(settings, /businessRole === "boss"/);
  assert.match(page, /\["reports", "ai"\]/);
  assert.match(management, /canManageWorkflows/);
  assert.doesNotMatch(management, /view=reports/);
});

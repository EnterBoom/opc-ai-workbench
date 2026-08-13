import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import * as opc from "../lib/opc.mjs";
import { normalizeTeamSnapshot, tasksForMember } from "../lib/team-collaboration.mjs";
import { normalizeWorkItem, taskProgress } from "../lib/domain/work-items.mjs";
import { buildDailyReview, buildWeeklyReview } from "../lib/review.mjs";
import { buildManagementDashboard } from "../lib/management-dashboard.mjs";
import { buildEmployeeInsights, buildManagerInsights } from "../lib/insights.mjs";

const workspaceId = "11111111-1111-4111-8111-111111111111";

async function isolatedOpc() {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "opc-v2-test-"));
  process.env.OPC_PROJECT_ROOT = path.join(temp, "project");
  process.env.OPC_DATA_DIR = path.join(temp, "data");
  process.env.OPC_KNOWLEDGE_ROOT = path.join(temp, "knowledge");
  process.env.OPC_CODEX_BIN = path.join(temp, "missing-codex");
  return temp;
}

test("migration 006 contains V2 work data DDL", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "006_v2_work_data.sql"), "utf8");
  assert.match(sql, /alter table public\.tasks alter column project_id drop not null/i);
  assert.match(sql, /work_type text not null default 'project' check \(work_type in \('project', 'routine', 'adhoc'\)\)/i);
  assert.match(sql, /create table if not exists public\.work_events/i);
  assert.match(sql, /create table if not exists public\.work_results/i);
  assert.match(sql, /create table if not exists public\.departments/i);
  assert.match(sql, /create table if not exists public\.project_members/i);
  assert.match(sql, /add column if not exists department_id/i);
  assert.match(sql, /add column if not exists manager_id/i);
  assert.match(sql, /add column if not exists position_title/i);
  assert.match(sql, /create policy work_events_insert/i);
  assert.doesNotMatch(sql, /create policy work_events_update|create policy work_events_delete/i);
});

test("member can create a non-project routine task and events are append-only", async () => {
  await isolatedOpc();
  const task = await opc.createTask({
    title: "例会准备",
    summary: "整理本周数据并列出待确认事项",
    workType: "routine",
    plannedDate: "2026-08-07",
    assigneeId: "vanya",
    metrics: [{ name: "完成项", targetValue: 1, unit: "项" }],
    checklist: [{ title: "完成例会准备" }]
  });
  assert.equal(task.workType, "routine");
  assert.equal(task.projectId, "");
  let state = await opc.readOpcState();
  assert.equal(state.tasks.find((item) => item.id === task.id).workType, "routine");
  assert.equal(state.workEvents.length, 1);
  assert.equal(state.workEvents[0].eventType, "task_created");
  assert.equal(state.workEvents[0].workItemId, task.id);

  await opc.updateTask({ taskId: task.id, status: "in_progress" });
  state = await opc.readOpcState();
  const created = state.workEvents.filter((event) => event.eventType === "task_created");
  const changed = state.workEvents.filter((event) => event.eventType === "status_changed");
  assert.equal(created.length, 1);
  assert.equal(changed.length, 1);
  assert.equal(changed[0].fromState, "inbox");
  assert.equal(changed[0].toState, "in_progress");
  const firstId = state.workEvents[0].id;
  assert.equal(state.workEvents.find((event) => event.id === firstId).eventType, "task_created");
});

test("work result submission records the outcome without touching task status", async () => {
  await isolatedOpc();
  const task = await opc.createTask({
    title: "素材确认",
    summary: "确认本周投放素材",
    workType: "adhoc",
    assigneeId: "vanya",
    metrics: [{ name: "完成项", targetValue: 1, unit: "项" }],
    checklist: [{ title: "完成素材确认" }]
  });
  const result = await opc.submitWorkResult({
    workItemId: task.id,
    userId: "vanya",
    summary: "三组素材确认通过，明早投放",
    issues: "等待乙方最终交付图",
    nextAction: "明天 10 点投放"
  });
  const state = await opc.readOpcState();
  assert.equal(state.workResults.length, 1);
  assert.equal(state.workResults[0].id, result.id);
  assert.equal(state.workResults[0].workItemId, task.id);
  assert.equal(state.tasks.find((item) => item.id === task.id).status, "inbox");
  assert.equal(state.workEvents.some((event) => event.eventType === "result_submitted"), true);
});

test("team snapshot maps V2 task and result fields", () => {
  const state = normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" }, workspaceId, role: "member", userId: "a",
    workspace_members: [{ user_id: "a", role: "member", profiles: { display_name: "阿雅" } }],
    projects: [],
    tasks: [{ id: "t1", project_id: null, work_type: "adhoc", planned_date: "2026-08-07", completed_at: null, result_status: "pending", assignee_id: "a", end_date: null, status: "in_progress" }],
    task_metrics: [], task_checklist: [],
    work_results: [{ id: "w1", work_item_id: "t1", user_id: "a", summary: "已确认", submitted_at: "2026-08-07T00:00:00Z" }],
    work_events: [{ id: "e1", work_item_id: "t1", event_type: "status_changed", from_state: "planned", to_state: "in_progress" }]
  });
  assert.equal(state.tasks[0].workType, "adhoc");
  assert.equal(state.tasks[0].projectId, null);
  assert.equal(state.workResults[0].workItemId, "t1");
  assert.equal(state.workEvents[0].eventType, "status_changed");
});

test("Today includes member's non-project tasks", () => {
  const state = normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" }, workspaceId, role: "member", userId: "a",
    workspace_members: [{ user_id: "a", role: "member", profiles: { display_name: "阿雅" } }],
    projects: [],
    tasks: [{ id: "t1", project_id: null, work_type: "adhoc", assignee_id: "a", status: "in_progress" }],
    task_metrics: [], task_checklist: [], work_results: [], work_events: []
  });
  assert.equal(tasksForMember(state).length, 1);
});

test("domain work item normalizes V2 fields and progress stays structured", () => {
  const item = normalizeWorkItem({
    id: "t1", workType: "routine", status: "in_progress", priority: "high",
    metrics: [{ targetValue: 2, actualValue: 2 }],
    checklist: [{ done: true }, { done: true }]
  });
  assert.equal(item.workType, "routine");
  assert.equal(item.projectId, "");
  const progress = taskProgress(item);
  assert.equal(progress.checklistComplete, true);
  assert.equal(progress.resultStatus, "met");
});

test("project collaboration objects: milestone, risk, decision, project member", async () => {
  await isolatedOpc();
  const project = await opc.createProject({ name: "R3 协同项目", goal: "验证项目协同对象", workflow: "product" });
  const milestone = await opc.createMilestone({ projectId: project.id, title: "第一里程碑", dueDate: "2026-08-10" });
  assert.equal(milestone.status, "pending");
  const updated = await opc.updateMilestoneStatus(milestone.id, "in_progress");
  assert.equal(updated.status, "in_progress");
  const risk = await opc.createRisk({ projectId: project.id, title: "素材可能延期", severity: "high", ownerId: "vanya" });
  assert.equal(risk.severity, "high");
  const riskUpdated = await opc.updateRiskStatus(risk.id, "mitigated");
  assert.equal(riskUpdated.status, "mitigated");
  const decision = await opc.createDecision({ projectId: project.id, title: "投放渠道", decision: "先跑小红书 + 抖音双渠道", decidedBy: "vanya" });
  assert.equal(decision.decision, "先跑小红书 + 抖音双渠道");
  await opc.addProjectMember(project.id, "vanya", "owner");
  const state = await opc.readOpcState();
  assert.equal(state.projectMilestones.length, 1);
  assert.equal(state.projectRisks[0].status, "mitigated");
  assert.equal(state.projectDecisions.length, 1);
  assert.equal(state.projectMembers[0].userId, "vanya");
});

test("team snapshot maps project milestones, risks, decisions and members", () => {
  const state = normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" }, workspaceId, role: "owner", userId: "a",
    workspace_members: [{ user_id: "a", role: "owner", profiles: { display_name: "阿雅" } }],
    projects: [{ id: "p1", owner_id: "a" }],
    tasks: [], task_metrics: [], task_checklist: [], work_results: [], work_events: [],
    project_milestones: [{ id: "m1", project_id: "p1", title: "里程碑一", due_date: "2026-08-10", status: "in_progress" }],
    project_risks: [{ id: "r1", project_id: "p1", title: "风险一", severity: "high", status: "open" }],
    project_decisions: [{ id: "d1", project_id: "p1", title: "决策一", decision: "结论", decided_by: "a" }],
    project_members: [{ project_id: "p1", user_id: "a", project_role: "owner" }]
  });
  assert.equal(state.projectMilestones[0].dueDate, "2026-08-10");
  assert.equal(state.projectRisks[0].severity, "high");
  assert.equal(state.projectDecisions[0].decidedBy, "a");
  assert.equal(state.projectMembers[0].projectRole, "owner");
});

test("migration 007 contains project collaboration DDL and workspace-scoped policies", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "007_v2_project_collaboration.sql"), "utf8");
  assert.match(sql, /create table if not exists public\.project_milestones/i);
  assert.match(sql, /create table if not exists public\.project_risks/i);
  assert.match(sql, /create table if not exists public\.project_decisions/i);
  assert.match(sql, /exists \(select 1 from public\.projects project where project\.id = project_id and public\.is_workspace_member\(project\.workspace_id\)\)/i);
});

test("daily and weekly review are built from results and events without mutating state", async () => {
  const state = normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" }, workspaceId, role: "member", userId: "a",
    workspace_members: [{ user_id: "a", role: "member", profiles: { display_name: "阿雅" } }],
    projects: [{ id: "p1", name: "增长项目", status: "active" }],
    tasks: [{ id: "t1", project_id: "p1", title: "素材确认", status: "in_progress", completed_at: null, end_date: "2026-08-07" }],
    task_metrics: [], task_checklist: [],
    work_results: [{ id: "w1", work_item_id: "t1", user_id: "a", summary: "三组素材通过", next_action: "明早投放", submitted_at: "2026-08-07T09:00:00Z" }],
    work_events: [{ id: "e1", work_item_id: "t1", event_type: "status_changed", from_state: "planned", to_state: "in_progress", created_at: "2026-08-07T08:00:00Z" }]
  });
  const daily = buildDailyReview(state, new Date("2026-08-07T12:00:00+08:00"));
  assert.equal(daily.summary.includes("提交结果 1 条"), true);
  assert.equal(daily.evidence.length >= 1, true);
  const weekly = buildWeeklyReview(state, new Date("2026-08-07T12:00:00+08:00"));
  assert.equal(weekly.summary.includes("提交 1 条结果"), true);
  assert.equal(state.tasks[0].status, "in_progress");
});

test("management dashboard exposes needs-attention and project health", () => {
  const dashboard = buildManagementDashboard({
    workspace: { id: workspaceId, name: "运营组" }, workspaceId, role: "owner",
    members: [{ id: "a", name: "阿雅", role: "owner" }],
    projects: [{ id: "p1", name: "增长项目", status: "active", currentStage: "执行" }],
    tasks: [{ id: "t1", projectId: "p1", title: "逾期任务", status: "in_progress", endDate: "2026-08-01" }],
    runs: [], taskDependencies: [],
    projectRisks: [{ id: "r1", projectId: "p1", title: "素材延期", severity: "high", status: "open" }],
    projectMilestones: [{ id: "m1", projectId: "p1", title: "上线", dueDate: "2026-08-10", status: "pending" }]
  }, { today: "2026-08-07" });
  assert.equal(dashboard.attention.some((item) => item.kind === "逾期任务"), true);
  assert.equal(dashboard.attention.some((item) => item.kind === "高风险"), true);
  assert.equal(dashboard.projectHealth[0].nextMilestone, "上线");
  assert.equal(dashboard.projectHealth[0].needsAttention, true);
});

test("employee insights warn on overdue and blockers without mutating state", () => {
  const state = normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" }, workspaceId, role: "member", userId: "a",
    workspace_members: [{ user_id: "a", role: "member", profiles: { display_name: "阿雅" } }],
    projects: [{ id: "p1", name: "增长项目", status: "active" }],
    tasks: [
      { id: "t1", project_id: "p1", title: "逾期任务", status: "in_progress", assignee_id: "a", end_date: "2026-08-01" },
      { id: "t2", project_id: "p1", title: "等待素材", status: "waiting", assignee_id: "a", blocker: "等设计图", end_date: "2026-08-10" }
    ],
    task_metrics: [], task_checklist: [], work_results: [], work_events: []
  });
  const insights = buildEmployeeInsights(state, new Date("2026-08-07T12:00:00+08:00"));
  assert.equal(insights.some((item) => item.type === "risk_warning"), true);
  assert.equal(insights.some((item) => item.type === "blocker_reminder"), true);
  assert.equal(state.tasks[0].status, "in_progress");
});

test("manager insights detect stalled projects and recurring blockers", () => {
  const state = normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" }, workspaceId, role: "owner", userId: "a",
    workspace_members: [{ user_id: "a", role: "owner", profiles: { display_name: "阿雅" } }],
    projects: [{ id: "p1", name: "增长项目", status: "active" }],
    tasks: [
      { id: "t1", project_id: "p1", title: "任务一", status: "waiting", blocker: "等设计图" },
      { id: "t2", project_id: "p1", title: "任务二", status: "waiting", blocker: "等设计图" }
    ],
    task_metrics: [], task_checklist: [], work_results: [], work_events: []
  });
  const insights = buildManagerInsights(state, new Date("2026-08-07T12:00:00+08:00"));
  assert.equal(insights.some((item) => item.type === "stalled_project"), true);
  assert.equal(insights.some((item) => item.type === "recurring_blocker"), true);
});

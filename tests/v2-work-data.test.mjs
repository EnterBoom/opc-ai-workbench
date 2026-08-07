import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import * as opc from "../lib/opc.mjs";
import { normalizeTeamSnapshot, tasksForMember } from "../lib/team-collaboration.mjs";
import { normalizeWorkItem, taskProgress } from "../lib/domain/work-items.mjs";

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

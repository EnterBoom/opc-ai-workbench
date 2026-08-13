import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import test from "node:test";
import { currentWorkTasks } from "../lib/domain/work-items.mjs";
import { buildWorkbenchView } from "../lib/workbench-view.mjs";
import { buildEmployeeInsights } from "../lib/insights.mjs";
import { buildManagementDashboard } from "../lib/management-dashboard.mjs";
import {
  collaboratingTasksForMember,
  tasksForMember,
  tasksWaitingOnMember
} from "../lib/team-collaboration.mjs";

function fixture(status = "archived") {
  return {
    workspace: { id: "w1", name: "工作台" },
    workspaceId: "w1",
    role: "owner",
    userId: "a",
    members: [{ id: "a", name: "A", role: "owner" }, { id: "b", name: "B", role: "member" }],
    projects: [
      { id: "active", name: "当前项目", status: "active", ownerId: "a" },
      { id: "history", name: "历史项目", status, ownerId: "a" }
    ],
    tasks: [
      { id: "active-task", projectId: "active", title: "当前任务", status: "in_progress", assigneeId: "a", endDate: "2026-08-12", priority: "high" },
      { id: "history-task", projectId: "history", title: "历史未完成任务", status: "waiting", assigneeId: "a", waitingOnUserId: "b", endDate: "2026-08-01", priority: "high", blocker: "旧阻塞" },
      { id: "history-collab", projectId: "history", title: "历史协作", status: "in_progress", assigneeId: "b", waitingOnUserId: "a" },
      { id: "standalone", projectId: "", workType: "adhoc", title: "临时任务", status: "planned", assigneeId: "a", plannedDate: "2026-08-13" },
      { id: "orphan", projectId: "missing", title: "孤儿任务", status: "in_progress", assigneeId: "a" }
    ],
    taskCollaborators: [{ taskId: "history-collab", userId: "a" }],
    taskDependencies: [], runs: [], projectRisks: [], projectMilestones: []
  };
}

test("V2.3.1 current work keeps active and standalone work but fails closed for inactive and orphaned project tasks", () => {
  for (const status of ["closing", "done", "archived"]) {
    assert.deepEqual(currentWorkTasks(fixture(status)).map((task) => task.id), ["active-task", "standalone"]);
  }
  const restored = fixture("active");
  assert.deepEqual(currentWorkTasks(restored).map((task) => task.id), ["active-task", "history-task", "history-collab", "standalone"]);
  assert.equal(restored.tasks.find((task) => task.id === "history-task").status, "waiting");
});

test("V2.3.1 Today, collaboration and AI share the same current-work boundary", () => {
  const state = fixture();
  const view = buildWorkbenchView(state, { todayKey: "2026-08-13", focusTasks: state.tasks });
  assert.deepEqual(view.accountable.map((task) => task.id), ["active-task", "standalone"]);
  assert.deepEqual(view.top.map((task) => task.id), ["active-task", "standalone"]);
  assert.deepEqual(tasksForMember(state).map((task) => task.id), ["active-task", "standalone"]);
  assert.deepEqual(collaboratingTasksForMember(state), []);
  assert.deepEqual(tasksWaitingOnMember(state), []);
  const insightText = buildEmployeeInsights(state, new Date("2026-08-13T04:00:00Z")).map((item) => item.content).join(" ");
  assert.match(insightText, /当前任务/);
  assert.doesNotMatch(insightText, /历史未完成任务|历史协作|孤儿任务/);
});

test("V2.3.1 management excludes inactive-project work while retaining closeout/history objects", () => {
  const state = fixture("closing");
  const dashboard = buildManagementDashboard(state, { today: "2026-08-13" });
  assert.deepEqual(dashboard.risks.overdue.map((task) => task.id), ["active-task"]);
  assert.equal(dashboard.members.find((member) => member.id === "a").active, 2);
  assert.equal(dashboard.attention.some((item) => item.title === "历史未完成任务"), false);
  assert.equal(dashboard.risks.closeouts.some((project) => project.id === "history"), true);
  assert.equal(dashboard.projectResults.some((project) => project.id === "history"), true);
});

test("Migration 011 filters current work, retires invalid reminders and preserves service-role execution", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "011_current_work_consistency.sql"), "utf8");
  assert.match(sql, /create or replace function public\.enqueue_due_notifications\(today_key date\) returns integer/i);
  assert.match(sql, /task\.project_id is null and task\.work_type in \('routine', 'adhoc'\)/i);
  assert.match(sql, /project\.status in \('active', 'waiting'\)/i);
  assert.match(sql, /notification\.read_at is null/i);
  assert.match(sql, /outbox\.status in \('pending', 'processing'\)/i);
  assert.match(sql, /security definer[\s\S]*set search_path = public, pg_temp/i);
  assert.match(sql, /revoke all on function public\.enqueue_due_notifications\(date\) from public, anon, authenticated/i);
  assert.match(sql, /grant execute on function public\.enqueue_due_notifications\(date\) to service_role/i);
  assert.doesNotMatch(sql, /delete from public\.(notifications|notification_outbox)/i);
});

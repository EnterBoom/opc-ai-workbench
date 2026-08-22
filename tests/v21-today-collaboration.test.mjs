import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  collaboratorIdsForTask,
  normalizeTeamSnapshot,
  tasksPlannedForMember
} from "../lib/team-collaboration.mjs";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const userA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const userB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function baseSnapshot(overrides = {}) {
  return normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" },
    workspaceId,
    role: "owner",
    userId: userA,
    workspace_members: [
      { user_id: userA, role: "owner", department_id: "d1", manager_id: "", position_title: "内容运营负责人", profiles: { display_name: "阿雅" } },
      { user_id: userB, role: "member", department_id: "d1", manager_id: userA, position_title: "文案", profiles: { display_name: "小林" } }
    ],
    projects: [],
    tasks: [],
    task_metrics: [],
    task_checklist: [],
    work_results: [],
    work_events: [],
    departments: [{ id: "d1", name: "内容运营", workspace_id: workspaceId }],
    task_collaborators: [],
    ...overrides
  });
}

test("V2.1 snapshot reads org and task collaboration relations", () => {
  const state = baseSnapshot({
    tasks: [
      { id: "t1", project_id: null, created_by: userB, waiting_on_user_id: userB, assignee_id: userA, end_date: null, status: "in_progress" }
    ],
    task_collaborators: [
      { workspace_id: workspaceId, task_id: "t1", user_id: userB, created_at: "2026-08-08T00:00:00Z" }
    ]
  });
  assert.equal(state.members[0].departmentId, "d1");
  assert.equal(state.members[0].positionTitle, "内容运营负责人");
  assert.equal(state.members[1].managerId, userA);
  assert.equal(state.departments[0].name, "内容运营");
  assert.equal(state.tasks[0].createdBy, userB);
  assert.equal(state.tasks[0].waitingOnUserId, userB);
  assert.deepEqual(collaboratorIdsForTask(state, "t1"), [userB]);
});

test("V2.1 Today items are filtered by planned_date, not all unfinished tasks", () => {
  const state = baseSnapshot({
    tasks: [
      { id: "t-today", project_id: null, planned_date: "2026-08-08", assignee_id: userA, status: "in_progress", end_date: null },
      { id: "t-tomorrow", project_id: null, planned_date: "2026-08-09", assignee_id: userA, status: "in_progress", end_date: null },
      { id: "t-null", project_id: null, planned_date: "", assignee_id: userA, status: "in_progress", end_date: null }
    ]
  });
  const today = tasksPlannedForMember(state, "2026-08-08");
  assert.deepEqual(today.map((task) => task.id), ["t-today"]);
  assert.equal(today.some((task) => task.id === "t-tomorrow"), false);
  assert.equal(today.some((task) => task.id === "t-null"), false);
});

test("V2.1 migration 008 contains collaboration schema, indexes and RLS", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "008_v21_today_collaboration.sql"), "utf8");
  assert.match(sql, /add column if not exists created_by/i);
  assert.match(sql, /add column if not exists waiting_on_user_id/i);
  assert.match(sql, /create table if not exists public\.task_collaborators/i);
  assert.match(sql, /create index if not exists tasks_planned_date_idx/i);
  assert.match(sql, /create index if not exists tasks_waiting_on_user_idx/i);
  assert.match(sql, /create policy task_collaborators_read/i);
  assert.match(sql, /create trigger tasks_waiting_on_event/i);
  assert.match(sql, /create trigger task_collaborators_event/i);
});

test("V2.1 Today quick-add form pins returnView=today and plannedDate=today", async () => {
  const source = await fs.readFile(path.join(process.cwd(), "components", "team-workspace", "TodayView.js"), "utf8");
  const actionSource = await fs.readFile(path.join(process.cwd(), "app", "actions.js"), "utf8");
  assert.match(source, /name="returnView" value="today"/);
  assert.match(source, /name="plannedDate" value=\{today\}/);
  assert.match(source, /name="assigneeId" value=\{state\.userId\}/);
  assert.match(source, /className="today-quick-add"/);
  assert.match(source, /<MemberCheckboxPicker members=\{state\.members\}/);
  assert.doesNotMatch(source, /multiple\s+size=\{2\}/);
  assert.match(actionSource, /const plannedDateInput = String\(formData\.get\("plannedDate"\) \|\| ""\)\s*\.trim\(\)\s*\.slice\(0, 10\);/);
  assert.match(actionSource, /const plannedDate =\s*plannedDateInput \|\| \(returnView === "today" \? teamTodayDate\(\) : null\);/);
  assert.match(actionSource, /redirect\(\s*returnView === "today"/);
});

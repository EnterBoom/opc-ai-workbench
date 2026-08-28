import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  collaboratingTasksForMember,
  normalizeTeamSnapshot,
  tasksMemberIsWaitingFor,
  tasksWaitingOnMember
} from "../lib/team-collaboration.mjs";
import { shiftDateKey, workspaceDateKey } from "../lib/workspace-time.mjs";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const userA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const userB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function stateWith(overrides = {}) {
  return normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" },
    workspaceId,
    role: "member",
    userId: userA,
    workspace_members: [
      { user_id: userA, role: "member", profiles: { display_name: "阿雅" } },
      { user_id: userB, role: "member", profiles: { display_name: "小林" } }
    ],
    projects: [],
    tasks: [],
    task_metrics: [],
    task_checklist: [],
    task_dependencies: [],
    comments: [],
    notifications: [],
    assistant_runs: [],
    knowledge_items: [],
    work_results: [],
    work_events: [],
    departments: [],
    project_members: [],
    project_milestones: [],
    project_risks: [],
    project_decisions: [],
    task_collaborators: [],
    ...overrides
  });
}

test("V2.2 collaborator tasks enter collaborator workflow", () => {
  const state = stateWith({
    tasks: [
      { id: "t-collab", project_id: null, assignee_id: userB, status: "in_progress", title: "协作任务" },
      { id: "t-owned", project_id: null, assignee_id: userA, status: "in_progress", title: "主责任务" }
    ],
    task_collaborators: [
      { workspace_id: workspaceId, task_id: "t-collab", user_id: userA }
    ]
  });
  assert.deepEqual(collaboratingTasksForMember(state).map((task) => task.id), ["t-collab"]);
});

test("V2.2 waiting-on-me tasks enter waiting workflow", () => {
  const state = stateWith({
    tasks: [
      { id: "t-wait", project_id: null, assignee_id: userB, waiting_on_user_id: userA, status: "waiting", title: "等我确认" },
      { id: "t-other", project_id: null, assignee_id: userB, waiting_on_user_id: userB, status: "waiting", title: "等别人" }
    ]
  });
  assert.deepEqual(tasksWaitingOnMember(state).map((task) => task.id), ["t-wait"]);
});

test("V2.2 waiting-for-others stays in the accountable pool", () => {
  const state = stateWith({
    tasks: [
      { id: "t-blocked", project_id: null, assignee_id: userA, waiting_on_user_id: userB, status: "waiting", title: "等小林" },
      { id: "t-free", project_id: null, assignee_id: userA, status: "in_progress", title: "自己推进" }
    ]
  });
  assert.deepEqual(tasksMemberIsWaitingFor(state).map((task) => task.id), ["t-blocked"]);
});

test("V2.2 workspace date key is deterministic in Asia/Shanghai", () => {
  assert.equal(workspaceDateKey("2026-08-08T16:30:00Z"), "2026-08-09");
  assert.equal(shiftDateKey("2026-08-09", -6), "2026-08-03");
});

test("V2.2 project-created tasks no longer default planned_date to today", async () => {
  const source = await fs.readFile(path.join(process.cwd(), "app", "actions.js"), "utf8");
  assert.match(source, /plannedDateInput/);
  assert.match(source, /returnView === "today"\s*\?\s*teamTodayDate\(\)\s*:\s*null/);
});

test("V2.2 collaborator replacement stays atomic even for an empty array", async () => {
  const source = await fs.readFile(path.join(process.cwd(), "app", "actions.js"), "utf8");
  const updateStart = source.indexOf("export async function updateTeamTaskAction");
  const updateEnd = source.indexOf("export async function submitTeamWorkResultAction", updateStart);
  const block = source.slice(updateStart, updateEnd);
  assert.match(block, /await updateTaskDetails\([\s\S]+collaboratorIds/);
  assert.doesNotMatch(block, /if \(collaboratorIds\.length\)/);
});

test("V2.2 migration uses safe OLD/NEW branches and adds collaboration notifications", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "009_v22_collaboration_loop.sql"), "utf8");
  assert.match(sql, /if tg_op = 'DELETE'/i);
  assert.match(sql, /old\.task_id/i);
  assert.match(sql, /notify_task_collaborator_added/i);
  assert.match(sql, /notify_task_waiting_on_user/i);
  assert.match(sql, /waiting-on user must belong to workspace/i);
});

test("V2.2 management page feeds raw state into manager insights", async () => {
  const page = await fs.readFile(path.join(process.cwd(), "app", "management", "[id]", "page.js"), "utf8");
  const component = await fs.readFile(path.join(process.cwd(), "components", "ManagementDashboard.js"), "utf8");
  assert.match(page, /buildManagerInsights\(state\)/);
  assert.match(page, /managerInsights=/);
  assert.doesNotMatch(component, /buildManagerInsights\(dashboard\)/);
});

test("primary navigation exposes only Today and Projects plus the permission-aware Team entry", async () => {
  const source = await fs.readFile(path.join(process.cwd(), "components", "TopNav.js"), "utf8");
  assert.match(source, /label: "今天"/);
  assert.match(source, /label: "项目"/);
  assert.match(source, /className="team-entry"/);
  assert.match(source, /团队成员 \/ 我的组织信息/);
  assert.match(source, /canViewManagement \? \([\s\S]*管理态势/);
  assert.match(source, /canManageWorkflows \? \([\s\S]*协作规则/);
  assert.doesNotMatch(source, /label: "复盘"/);
  assert.doesNotMatch(source, /label: "更多"/);
  assert.doesNotMatch(source, /label: "管理态势"/);
  assert.doesNotMatch(source, /label: "每日结算"/);
  assert.doesNotMatch(source, /label: "AI 教练"/);
  assert.match(source, /currentTeamWorkspace\?\.kind === "team"/);
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  assertTeamIds,
  mentionedMemberIds,
  normalizeTeamSnapshot,
  normalizeTeamWorkspace,
  tasksForMember
} from "../lib/team-collaboration.mjs";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const userA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const userB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

test("team snapshot maps members, owners, assignees and nested task data", () => {
  const state = normalizeTeamSnapshot({
    workspace: { id: workspaceId, name: "运营组", kind: "team" }, workspaceId, role: "member", userId: userA,
    workspace_members: [
      { user_id: userA, role: "member", profiles: { email: "a@example.com", display_name: "阿雅" } },
      { user_id: userB, role: "owner", profiles: [{ email: "b@example.com", display_name: "小林" }] }
    ],
    projects: [{ id: "p1", owner_id: userA, current_stage: "执行", next_action: "跟进" }],
    tasks: [{ id: "t1", project_id: "p1", assignee_id: userB, end_date: "2026-08-05", status: "planned" }],
    task_metrics: [{ id: "m1", task_id: "t1", target_value: 10, actual_value: 8 }],
    task_checklist: [{ id: "c1", task_id: "t1", completed_at: "2026-08-05T00:00:00Z" }],
    task_dependencies: [{ id: "d1", predecessor_task_id: "t1", successor_task_id: "t2", lag_days: 1 }],
    assistant_runs: [{ id: "r1", task_id: "t1", created_at: "2026-08-05T00:00:00Z" }]
  });
  assert.equal(state.members[0].name, "阿雅");
  assert.equal(state.projects[0].ownerId, userA);
  assert.equal(state.tasks[0].assigneeId, userB);
  assert.equal(state.tasks[0].metrics.length, 1);
  assert.equal(state.tasks[0].metrics[0].actualValue, 8);
  assert.equal(state.tasks[0].checklist.length, 1);
  assert.equal(state.taskDependencies[0].successorTaskId, "t2");
  assert.equal(state.runs[0].taskId, "t1");
});

test("Today is member-specific and includes their unassigned owned-project tasks", () => {
  const base = {
    userId: userA,
    projects: [{ id: "p1", ownerId: userA, status: "active" }, { id: "p2", ownerId: userB, status: "active" }],
    tasks: [
      { id: "mine", projectId: "p2", assigneeId: userA, status: "planned" },
      { id: "owned", projectId: "p1", assigneeId: "", status: "in_progress" },
      { id: "other", projectId: "p2", assigneeId: userB, status: "planned" },
      { id: "done", projectId: "p1", assigneeId: userA, status: "done" }
    ]
  };
  assert.deepEqual(tasksForMember(base).map((task) => task.id), ["mine", "owned"]);
  assert.deepEqual(tasksForMember({ ...base, userId: userB }).map((task) => task.id), ["other"]);
});

test("mentions only resolve exact current-workspace member names and never notify the author", () => {
  const members = [{ id: userA, name: "阿雅" }, { id: userB, name: "小林" }, { id: workspaceId, name: "林" }];
  assert.deepEqual(mentionedMemberIds("@小林 请看，@不存在 不处理", members, userA), [userB]);
  assert.deepEqual(mentionedMemberIds("@阿雅 自己不用提醒", members, userA), []);
});

test("team workspace rows and UUID boundaries stay explicit", () => {
  assert.deepEqual(normalizeTeamWorkspace({ role: "admin", workspaces: { id: workspaceId, name: "团队" } }), { id: workspaceId, name: "团队", role: "admin" });
  assert.doesNotThrow(() => assertTeamIds(workspaceId, userA));
  assert.throws(() => assertTeamIds("local-workspace"), /ID 无效/);
});

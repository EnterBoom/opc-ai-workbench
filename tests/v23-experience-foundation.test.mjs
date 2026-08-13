import assert from "node:assert/strict";
import test from "node:test";
import { CORE_WORKBENCH_VIEWS, PERSONAL_TOOL_VIEWS, buildWorkbenchView, resolvePerspective } from "../lib/workbench-view.mjs";

const state = {
  workspace: { id: "w1", name: "演示团队" },
  userId: "a",
  members: [{ id: "a", name: "A" }, { id: "b", name: "B" }],
  projects: [{ id: "p1", name: "项目一", status: "active", ownerId: "a" }],
  tasks: [
    { id: "owned", projectId: "p1", title: "我主责", status: "planned", assigneeId: "a", priority: "high", plannedDate: "2026-08-12" },
    { id: "collab", projectId: "p1", title: "我协作", status: "planned", assigneeId: "b" },
    { id: "waiting", projectId: "p1", title: "等我处理", status: "waiting", assigneeId: "b", waitingOnUserId: "a" },
    { id: "blocked", projectId: "p1", title: "我等待别人", status: "waiting", assigneeId: "a", waitingOnUserId: "b" }
  ],
  taskCollaborators: [{ taskId: "collab", userId: "a" }]
};

test("V2.3 shared workbench model keeps four collaboration pools and Top 3", () => {
  const view = buildWorkbenchView(state, { todayKey: "2026-08-12" });
  assert.deepEqual(view.accountable.map((task) => task.id), ["owned", "blocked"]);
  assert.deepEqual(view.collaborating.map((task) => task.id), ["collab"]);
  assert.deepEqual(view.waitingOnMe.map((task) => task.id), ["waiting"]);
  assert.deepEqual(view.waitingForOthers.map((task) => task.id), ["blocked"]);
  assert.deepEqual(view.top.map((task) => task.id), ["owned", "waiting"]);
});

test("V2.3 navigation shares core views, preserves tools and gates team perspective", () => {
  assert.deepEqual(CORE_WORKBENCH_VIEWS.map((item) => item.view), ["today", "projects", "review", "ai"]);
  assert.deepEqual(PERSONAL_TOOL_VIEWS.map((item) => item.view), ["content", "knowledge", "runs"]);
  assert.equal(resolvePerspective("team", "member"), "mine");
  assert.equal(resolvePerspective("team", "admin"), "team");
  assert.equal(resolvePerspective("team", "owner"), "team");
});

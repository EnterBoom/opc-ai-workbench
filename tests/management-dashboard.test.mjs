import test from "node:test";
import assert from "node:assert/strict";
import { buildManagementDashboard } from "../lib/management-dashboard.mjs";

const workspaceId = "11111111-1111-4111-8111-111111111111";

function fixture(role = "owner") {
  return {
    workspace: { id: workspaceId, name: "运营团队", kind: "team" },
    workspaceId,
    role,
    members: [
      { id: "owner", name: "负责人", email: "private@example.com", role: "owner" },
      { id: "member", name: "成员", email: "member@example.com", role: "member" }
    ],
    projects: [
      { id: "p1", name: "增长项目", goal: "验证增长", status: "active", ownerId: "owner", deadline: "2026-08-20" },
      { id: "p2", name: "交付项目", goal: "完成交付", status: "closing", ownerId: "member" },
      { id: "p3", name: "历史项目", goal: "沉淀结论", status: "done", ownerId: "owner", closeoutSummary: "素材等待反复影响交付。", completedAt: "2026-08-03T00:00:00Z" }
    ],
    tasks: [
      { id: "t1", projectId: "p1", title: "逾期任务", status: "in_progress", assigneeId: "member", endDate: "2026-08-01", blocker: "素材迟到", checklist: [{ done: true }, { done: false }], metrics: [{ name: "线索", operator: "gte", targetValue: 10, actualValue: 12 }, { name: "回复", operator: "gte", targetValue: 5, actualValue: null }] },
      { id: "t2", projectId: "p1", title: "等待任务", status: "waiting", assigneeId: "member", endDate: "2026-08-10", blocker: "素材迟到", checklist: [], metrics: [{ name: "转化", operator: "gte", targetValue: 20, actualValue: 15 }] },
      { id: "t3", projectId: "p2", title: "已完成交付", status: "done", assigneeId: "owner", endDate: "2026-08-02", checklist: [{ done: true }], metrics: [{ name: "交付", operator: "eq", targetValue: 1, actualValue: 1 }] },
      { id: "t4", projectId: "p3", title: "已复盘任务", status: "done", assigneeId: "owner", checklist: [], metrics: [] }
    ],
    taskDependencies: [{ id: "d1", predecessorTaskId: "t1", successorTaskId: "t2", type: "FS", lagDays: 0 }],
    runs: [{ id: "r1", taskId: "t2", status: "proposed", summary: "候选分析", artifact: { private: "不得进入驾驶舱" }, createdAt: "2026-08-04T00:00:00Z" }],
    knowledge: [{ id: "k1", visibility: "private", content: "私人知识不得进入驾驶舱" }]
  };
}

test("management dashboard aggregates existing objects and keeps drill-down links", () => {
  const dashboard = buildManagementDashboard(fixture(), { today: "2026-08-05" });
  assert.deepEqual(dashboard.totals.taskCompletion, { done: 2, total: 4, percent: 50 });
  assert.deepEqual(dashboard.totals.metricAttainment, { done: 2, total: 4, percent: 50 });
  assert.equal(dashboard.totals.pendingMetrics, 1);
  assert.equal(dashboard.risks.overdue.length, 1);
  assert.equal(dashboard.risks.waiting.length, 1);
  assert.equal(dashboard.risks.dependencies.length, 1);
  assert.equal(dashboard.risks.closeouts.length, 1);
  assert.equal(dashboard.risks.proposedRuns.length, 1);
  assert.equal(dashboard.retrospectives.length, 1);
  assert.equal(dashboard.repeatedIssues[0].tasks.length, 2);
  assert.match(dashboard.risks.overdue[0].href, /team-task-t1/);
  assert.match(dashboard.projectResults[0].href, /team-project-p1/);
});

test("management selector is owner/admin only and excludes private source payloads", () => {
  assert.doesNotThrow(() => buildManagementDashboard(fixture("admin"), { today: "2026-08-05" }));
  assert.throws(() => buildManagementDashboard(fixture("member"), { today: "2026-08-05" }), /无权/);
  const serialized = JSON.stringify(buildManagementDashboard(fixture(), { today: "2026-08-05" }));
  assert.doesNotMatch(serialized, /private@example\.com|member@example\.com|私人知识不得进入驾驶舱|不得进入驾驶舱/);
});

test("empty workspace reports zero denominators without inventing percentages", () => {
  const empty = buildManagementDashboard({ ...fixture(), projects: [], tasks: [], taskDependencies: [], runs: [] }, { today: "2026-08-05" });
  assert.deepEqual(empty.totals.taskCompletion, { done: 0, total: 0, percent: 0 });
  assert.deepEqual(empty.totals.metricAttainment, { done: 0, total: 0, percent: 0 });
  assert.deepEqual(empty.projectResults, []);
  assert.deepEqual(empty.repeatedIssues, []);
});

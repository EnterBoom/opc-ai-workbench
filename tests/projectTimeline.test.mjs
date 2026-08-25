import test from "node:test";
import assert from "node:assert/strict";
import { buildProjectTimeline } from "../lib/projectTimeline.mjs";

const referenceDate = () => new Date("2026-08-24T12:00:00");

function fixture() {
  const projects = [
    {
      id: "active-project",
      name: "进行中项目",
      status: "active",
      startDate: "2026-08-22",
      deadline: "2026-08-23",
      createdAt: "2026-08-20T09:00:00"
    },
    {
      id: "done-project",
      name: "已完成项目",
      status: "done",
      startDate: "2026-08-21",
      deadline: "2026-08-23",
      createdAt: "2026-08-20T09:00:00"
    }
  ];
  const tasks = [
    {
      id: "done-task",
      projectId: "active-project",
      status: "done",
      dueAt: "2026-08-22",
      checklist: []
    },
    {
      id: "active-task",
      projectId: "active-project",
      status: "in_progress",
      dueAt: "2026-08-24",
      startDate: "2026-08-23",
      endDate: "2026-08-25",
      checklist: [
        { id: "one", title: "一", done: true },
        { id: "two", title: "二", done: false }
      ]
    }
  ];
  const dependencies = [{
    predecessorTaskId: "done-task",
    successorTaskId: "active-task",
    conflict: true
  }];
  return { projects, tasks, dependencies };
}

test("project timeline uses a fixed local-date window without mutating the reference date", () => {
  const reference = referenceDate();
  const before = reference.getTime();
  const timeline = buildProjectTimeline([], [], [], 10, reference);

  assert.equal(timeline.todayIndex, 3);
  assert.equal(timeline.days.length, 10);
  assert.equal(timeline.days[0].key, "2026-08-21");
  assert.equal(timeline.days[3].key, "2026-08-24");
  assert.equal(timeline.days[3].isToday, true);
  assert.equal(reference.getTime(), before);
});

test("project timeline preserves project progress, overdue state, task bars, and conflicts", () => {
  const { projects, tasks, dependencies } = fixture();
  const timeline = buildProjectTimeline(projects, tasks, dependencies, 10, referenceDate());
  const activeRow = timeline.rows[0];
  const doneRow = timeline.rows[1];
  const activeBar = activeRow.taskBars.find((bar) => bar.task.id === "active-task");

  assert.equal(activeRow.progress, 50);
  assert.equal(activeRow.overdue, true);
  assert.equal(doneRow.overdue, false);
  assert.equal(activeBar.start, 2);
  assert.equal(activeBar.end, 4);
  assert.equal(activeBar.progress, 50);
  assert.deepEqual(activeBar.conflicts, dependencies);
});

test("project timeline keeps cumulative today nodes and exact non-today nodes", () => {
  const { projects, tasks, dependencies } = fixture();
  const timeline = buildProjectTimeline(projects, tasks, dependencies, 10, referenceDate());
  const row = timeline.rows[0];
  const todayNode = row.nodes.find((node) => node.isToday);
  const august22Node = row.nodes.find((node) => node.key === "2026-08-22");

  assert.deepEqual(todayNode.tasks.map((task) => task.id), ["done-task", "active-task"]);
  assert.deepEqual(august22Node.tasks.map((task) => task.id), ["done-task"]);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {
  buildGrowthTrajectory,
  buildProgressProposals,
  dailyPlanTaskId,
  formatPlanItems,
  isDailyPlanCorrection,
  looksLikeDailyPlan,
  parseDailyPlanItems,
  parseAIProgressProposals,
  prepareDailyPlanSubmission,
  reportSchedulePhase,
  removedPlanTaskIds,
  submittedReportWorkflow,
} from "../lib/role-work-loop.mjs";

test("daily report intent recognizes a structured task arrangement and its follow-up correction", () => {
  const report =
    "📋【张世宇】【2026年8月22日】任务安排\n核心目标：\n🚨【A类（关键必须完成）】\nA1: 培训workbuddy\nA2: 知识库完善\nA3: 周报\nA4: 系统上线";
  assert.equal(looksLikeDailyPlan(report), true);
  assert.equal(isDailyPlanCorrection("刚才那个就是工作日报"), true);
  assert.equal(looksLikeDailyPlan("今天做了点工作"), false);
});

test("daily report intent recognizes an actionable Markdown report without numbered lines", () => {
  const report =
    "# P1 验收日报（2026-08-23）\n## 今日重点\n今天完成 P1 飞书闭环验收，\n包括检查日报同步和直属管理者编辑。\n## 说明\n暂无，这是测试计划。";
  assert.equal(looksLikeDailyPlan(report), true);
});

test("daily schedule uses exact Shanghai phases and configured weekdays", () => {
  const policy = {
    active_weekdays: [6],
    prompt_time: "10:20",
    followup_time: "10:40",
    due_time: "11:00",
  };
  assert.equal(
    reportSchedulePhase(policy, new Date("2026-08-22T02:19:00Z")),
    "",
  );
  assert.equal(
    reportSchedulePhase(policy, new Date("2026-08-22T02:20:00Z")),
    "prompt",
  );
  assert.equal(
    reportSchedulePhase(policy, new Date("2026-08-22T02:40:00Z")),
    "followup",
  );
  assert.equal(
    reportSchedulePhase(policy, new Date("2026-08-22T03:00:00Z")),
    "due",
  );
  assert.equal(
    reportSchedulePhase(policy, new Date("2026-08-23T02:40:00Z")),
    "",
  );
});

test("plan parser keeps project, routine and adhoc semantics without guessing ambiguous projects", () => {
  const projects = [
    { id: "p1", name: "系统上线", status: "active", department_id: null },
    { id: "p2", name: "私域发售", status: "waiting", department_id: "d1" },
  ];
  const tasks = [
    {
      id: "r1",
      assignee_id: "u1",
      title: "承接私域聊天",
      work_type: "routine",
      status: "in_progress",
    },
  ];
  const parsed = parseDailyPlanItems(
    "[公司主线:系统上线] 完成服务器验收\n[日常] 承接私域聊天\n[临时] 整理培训材料",
    { projects, tasks, userId: "u1" },
  );
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(
    parsed.items.map((item) => item.kind),
    ["project", "routine", "adhoc"],
  );
  assert.equal(parsed.items[0].projectId, "p1");
  assert.equal(parsed.items[1].taskId, "r1");
  assert.match(formatPlanItems(parsed.items), /\[公司主线:系统上线\]/);
});

test("progress proposals never mutate and routine work records a daily result", () => {
  const previousReport = {
    user_id: "u1",
    workflow_state: {
      plan_items: [
        { taskId: "p-task", title: "完成服务器验收", kind: "project" },
        { taskId: "routine", title: "承接私域聊天", kind: "routine" },
      ],
    },
  };
  const proposals = buildProgressProposals({
    previousReport,
    tasks: [
      { id: "p-task", status: "in_progress" },
      { id: "routine", status: "in_progress" },
    ],
    feedback: "全部完成，私域聊天也正常承接",
  });
  assert.equal(proposals[0].action, "complete");
  assert.equal(proposals[1].action, "record_result");
});

test("progress fallback never treats negation or partial completion as done", () => {
  const previousReport = {
    user_id: "u1",
    workflow_state: {
      plan_items: [{ taskId: "task-1", title: "完成系统验收", kind: "project" }],
    },
  };
  const tasks = [{ id: "task-1", status: "in_progress" }];
  assert.equal(
    buildProgressProposals({ previousReport, tasks, feedback: "今天没有完成系统验收，明天继续" })[0].action,
    "continue",
  );
  assert.equal(
    buildProgressProposals({ previousReport, tasks, feedback: "今天只完成一部分，剩下的明天做" })[0].action,
    "continue",
  );
});

test("AI progress output is restricted to the previous plan and valid actions", () => {
  const items = [
    { taskId: "task-1", title: "上线页面", kind: "project" },
    { taskId: "task-2", title: "承接咨询", kind: "routine" },
  ];
  const proposals = parseAIProgressProposals(
    JSON.stringify([
      { task_id: "task-1", action: "waiting", blocker: "等待素材" },
      { task_id: "task-2", result_summary: "完成 12 个咨询" },
    ]),
    items,
    "今天有反馈",
  );
  assert.deepEqual(proposals.map((item) => item.action), ["waiting", "record_result"]);
  assert.throws(() =>
    parseAIProgressProposals(
      JSON.stringify([{ task_id: "other", action: "complete" }]),
      items,
    ),
  );
});

test("growth trajectory is evidence based and contains no score or ranking", () => {
  const growth = buildGrowthTrajectory(
    {
      tasks: [
        {
          id: "t1",
          assignee_id: "u1",
          title: "上线",
          status: "done",
          work_type: "project",
        },
        {
          id: "t2",
          assignee_id: "u1",
          title: "日常沟通",
          status: "waiting",
          blocker: "等待素材",
          work_type: "routine",
        },
      ],
      work_events: [{ id: "e1", user_id: "u1", work_item_id: "t1" }],
      work_results: [{ id: "r1", user_id: "u1", work_item_id: "t2" }],
      work_reports: [{ id: "w1", user_id: "u1", status: "submitted" }],
    },
    "u1",
    new Date("2026-08-22T04:00:00Z"),
  );
  assert.deepEqual(growth.progress, ["上线"]);
  assert.deepEqual(growth.recurringBlockers, ["等待素材"]);
  assert.equal("score" in growth, false);
  assert.equal("rank" in growth, false);
});

test("web and Feishu submissions share parsing and preserve explicit revisions", () => {
  const prepared = prepareDailyPlanSubmission("[临时] 完成发布前检查", {
    userId: "u1",
    tasks: [],
    projects: [],
  });
  assert.deepEqual(prepared.errors, []);
  assert.equal(prepared.items[0].kind, "adhoc");
  assert.match(prepared.content, /\[临时\] 完成发布前检查/);
  const report = {
    content: "1. [临时] 原计划",
    workflow_state: { phase: "submitted", plan_items: [{ title: "原计划" }] },
  };
  const workflow = submittedReportWorkflow(report, prepared.items, {
    source: "feishu",
    revision: true,
    now: new Date("2026-08-22T04:00:00Z"),
  });
  assert.equal(workflow.submission_source, "feishu");
  assert.equal(workflow.revisions.length, 1);
  assert.equal(workflow.revisions[0].previous_content, report.content);
  assert.deepEqual(
    removedPlanTaskIds(
      { workflow_state: { plan_items: [{ taskId: "old", kind: "adhoc" }, { taskId: "routine", kind: "routine" }] } },
      prepared.items,
    ),
    ["old"],
  );
  const taskId = dailyPlanTaskId({
    workspaceId: "workspace",
    userId: "user",
    reportId: "report",
    item: prepared.items[0],
  });
  assert.equal(taskId, dailyPlanTaskId({ workspaceId: "workspace", userId: "user", reportId: "report", item: prepared.items[0] }));
  assert.match(taskId, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test("migration 017 keeps the RPC contract and removes direct-manager writes", async () => {
  const sql = await fs.readFile(
    new URL("../supabase/migrations/017_restrict_report_schedule_management.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /create or replace function public\.save_report_schedule/);
  assert.match(sql, /public\.is_business_boss\(target_workspace, caller\)/);
  assert.match(sql, /array\['owner','admin'\]::public\.workspace_role\[\]/);
  assert.match(sql, /security definer set search_path = ''/);
  assert.match(sql, /revoke execute[\s\S]+from public, anon/);
  assert.doesNotMatch(sql, /manager_id\s*=\s*caller/);
});

test("migration 016 separates business Boss, secures growth and preserves human confirmation", async () => {
  const sql = await fs.readFile(
    new URL("../supabase/migrations/016_role_work_loop.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /business_role in \('employee', 'boss'\)/);
  assert.match(sql, /active_weekdays/);
  assert.match(sql, /prompt_time/);
  assert.match(sql, /followup_time/);
  assert.match(sql, /workflow_state jsonb/);
  assert.match(sql, /run_type in \('task', 'growth'\)/);
  assert.match(sql, /can_view_growth/);
  assert.match(sql, /security definer set search_path = ''/);
  assert.match(sql, /revoke execute .* from public, anon/);
  assert.doesNotMatch(sql, /create type public\.workspace_role.*boss/);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {
  interpretDailyPlan,
  parseAIPlanCandidates,
  parseDailyPlanItems,
  validateDailyPlanCandidates,
} from "../lib/role-work-loop.mjs";

const projects = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "系统上线",
    status: "active",
    department_id: null,
  },
];
const tasks = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    assignee_id: "user-a",
    title: "完善销售知识库索引",
    summary: "补齐课程与负责人",
    work_type: "routine",
    status: "in_progress",
  },
];

test("structural report text never becomes a task", () => {
  const parsed = parseDailyPlanItems(
    "# 工作日报（2026-08-22）\n## 今日重点\n1. [临时] 完成发布验收\n## 结果\n暂无\n## 下一步\n按计划推进上述事项",
    { projects, tasks, userId: "user-a" },
  );
  assert.deepEqual(parsed.items.map((item) => item.title), ["完成发布验收"]);
});

test("AI candidates cannot turn a Markdown report heading into a task", () => {
  const result = validateDailyPlanCandidates(
    [
      {
        title: "P1 验收日报（2026-08-23）",
        evidenceText: "# P1 验收日报（2026-08-23）",
      },
      {
        title: "完成 P1 飞书闭环验收",
        evidenceText: "今天完成 P1 飞书闭环验收",
      },
    ],
    { projects, tasks, userId: "user-a" },
  );
  assert.deepEqual(result.items.map((item) => item.title), ["完成 P1 飞书闭环验收"]);
});

test("AI interpretation merges semantic work and requires confirmation only for new work", async () => {
  const fetchImpl = async () =>
    new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                items: [
                  {
                    title: "完善销售知识库索引",
                    summary: "补齐课程与负责人",
                    kind: "routine",
                    existingTaskId: tasks[0].id,
                    evidenceText: "知识库完善，补齐缺失课程和负责人",
                  },
                  {
                    title: "完成服务器发布验收",
                    summary: "检查网页与 Worker",
                    kind: "project",
                    projectName: "系统上线",
                    evidenceText: "系统上线后检查网页和 Worker",
                  },
                ],
                ignoredSegments: ["# 工作日报（2026-08-22）", "## 今日重点"],
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  const result = await interpretDailyPlan(
    "# 工作日报（2026-08-22）\n知识库完善，补齐缺失课程和负责人。系统上线后检查网页和 Worker。",
    {
      projects,
      tasks,
      userId: "user-a",
      providerId: "deepseek",
      env: { DEEPSEEK_API_KEY: "test-key" },
      fetchImpl,
    },
  );
  assert.deepEqual(result.items.map((item) => item.matchStatus), ["existing_exact", "new"]);
  assert.equal(result.requiresConfirmation, true);
  assert.deepEqual(result.ignoredSegments, ["# 工作日报（2026-08-22）", "## 今日重点"]);
});

test("unique existing work submits without an extra confirmation", () => {
  const parsed = parseAIPlanCandidates(
    JSON.stringify({
      items: [
        {
          title: tasks[0].title,
          existingTaskId: tasks[0].id,
          kind: "routine",
          evidenceText: "今天继续完善知识库",
        },
      ],
    }),
    { projects, tasks, userId: "user-a" },
  );
  assert.equal(parsed.requiresConfirmation, false);
  assert.equal(parsed.items[0].taskId, tasks[0].id);
});

test("ambiguous project candidates fail closed until a project is selected", () => {
  const result = validateDailyPlanCandidates(
    [{ title: "推进发售准备", kind: "project", evidenceText: "推进发售准备" }],
    { projects, tasks, userId: "user-a" },
  );
  assert.equal(result.items[0].matchStatus, "ambiguous");
  assert.equal(result.errors.length, 1);
});

test("AI outage preserves manual control and performs no inferred task extraction", async () => {
  const result = await interpretDailyPlan("今天把系统发布完", {
    projects,
    tasks,
    userId: "user-a",
  });
  assert.equal(result.aiUnavailable, true);
  assert.deepEqual(result.items, []);
});

test("Feishu confirmation formats the same validated plan and growth failure stays non-blocking", async () => {
  const source = await fs.readFile(
    path.join(process.cwd(), "lib", "feishu-team.mjs"),
    "utf8",
  );
  assert.match(source, /clean = formatPlanItems\(parsed\.items\)/);
  assert.match(source, /try \{\s+await request\("\/rest\/v1\/assistant_runs"/);
});

test("Today UI is compact, URL-addressable and never exposes a native expanded member list", async () => {
  const component = await fs.readFile(
    path.join(process.cwd(), "components", "team-workspace", "TodayView.js"),
    "utf8",
  );
  const drawer = await fs.readFile(
    path.join(
      process.cwd(),
      "components",
      "team-workspace",
      "TaskEditDrawer.js",
    ),
    "utf8",
  );
  const page = await fs.readFile(path.join(process.cwd(), "app", "page.js"), "utf8");
  assert.match(component, /className="today-primary-grid"/);
  assert.match(component, /className="today-task-map"/);
  assert.match(component, /<TaskEditDrawer[\s\S]*?returnView="today"/);
  assert.match(component, /href\(state\.workspaceId, "today", \{ task: task\.id \}\)/);
  assert.match(drawer, /className="task-edit-drawer"/);
  assert.match(drawer, /修改当天计划任务时，日报会同步更新/);
  assert.doesNotMatch(`${component}\n${drawer}`, /multiple\s+size=\{2\}/);
  assert.match(page, /focusTaskId=\{String\(params\?\.task \|\| ""\)\}/);
});

test("Migration 018 keeps privileged task edits private and permission scoped", async () => {
  const sql = await fs.readFile(
    path.join(process.cwd(), "supabase", "migrations", "018_task_edit_authorization.sql"),
    "utf8",
  );
  assert.match(sql, /create schema if not exists opc_private/i);
  assert.match(sql, /opc_private\.can_edit_task/i);
  assert.match(sql, /task\.assignee_id = target_actor/i);
  assert.match(sql, /subject\.manager_id = target_actor/i);
  assert.match(sql, /actor\.business_role = 'boss'/i);
  assert.match(sql, /project\.owner_id = target_actor/i);
  assert.match(sql, /language sql security invoker set search_path = ''/i);
  assert.match(sql, /revoke execute[\s\S]+from public, anon/i);
  assert.match(sql, /previous_content/i);
  assert.match(sql, /task_details_changed/i);
  assert.doesNotMatch(sql, /has_workspace_role\([\s\S]{0,120}owner/i);
});

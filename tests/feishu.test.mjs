import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { parseFeishuCommand } from "../lib/feishu.mjs";
import { workspaceDateKey } from "../lib/workspace-time.mjs";
import {
  buildMemberToday,
  deliverTeamOutbox,
  processTeamFeishuMessage,
  redactFeishuText,
  reportReminderRecipients,
  teamFeishuStatus
} from "../lib/feishu-team.mjs";

const projectId = "11111111-1111-4111-8111-111111111111";
const taskA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const taskB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function event(openId, messageId, text) {
  return {
    sender: { sender_type: "user", sender_id: { open_id: openId } },
    message: { message_type: "text", message_id: messageId, chat_id: `chat-${openId}`, content: JSON.stringify({ text }) }
  };
}

function fakeService({ tasks = [], workRecords = [], bindings } = {}) {
  const claimed = new Set();
  const calls = { complete: 0, wait: 0, confirmPlan: 0, records: [], finish: [] };
  return {
    calls,
    async getBinding(openId) { return bindings ? bindings[openId] || null : { user_id: "user-a", workspace_id: "workspace-a", open_id: openId, chat_id: `chat-${openId}` }; },
    async claimEvent(messageId) { if (claimed.has(messageId)) return false; claimed.add(messageId); return true; },
    async finishEvent(...args) { calls.finish.push(args); },
    async readSnapshot() { return { projects: [{ id: projectId, name: "项目", status: "active" }], tasks, workRecords, checklist: [] }; },
    async createWorkRecord(binding, content, messageId) { calls.records.push({ binding, content, messageId }); return { id: "record-1" }; },
    async completeTask(_binding, id) { calls.complete += 1; return { id, title: tasks.find((item) => item.id === id)?.title }; },
    async waitTask(_binding, id) { calls.wait += 1; return { id, title: tasks.find((item) => item.id === id)?.title }; },
    async confirmDailyPlan() { calls.confirmPlan += 1; return { status: "submitted" }; }
  };
}

test("Feishu parser keeps explicit mutations and recognizes work-assistant entries", () => {
  assert.deepEqual(parseFeishuCommand("绑定工作台 a1b2c3d4e5f6"), { type: "bind", code: "a1b2c3d4e5f6" });
  assert.deepEqual(parseFeishuCommand("完成 aaaaaa"), { type: "complete", reference: "aaaaaa" });
  assert.deepEqual(parseFeishuCommand("等待 数据测算 | 缺少成交率"), { type: "wait", reference: "数据测算", blocker: "缺少成交率" });
  assert.equal(parseFeishuCommand("等待 数据测算").type, "record");
  assert.equal(parseFeishuCommand("帮我把差不多做完的任务都关掉").type, "record");
  assert.deepEqual(parseFeishuCommand("日报"), { type: "report_draft", reportType: "daily_plan" });
  assert.deepEqual(parseFeishuCommand("周报"), { type: "report_draft", reportType: "weekly" });
  assert.deepEqual(parseFeishuCommand("双周报"), { type: "report_draft", reportType: "biweekly" });
  assert.deepEqual(parseFeishuCommand("确认今日计划"), { type: "confirm_daily_plan" });
  assert.deepEqual(parseFeishuCommand("提交今日计划：完成知识库更新"), { type: "report_submit", reportType: "daily_plan", content: "完成知识库更新" });
  assert.deepEqual(parseFeishuCommand("修改日报：完成知识库更新并补充验收"), { type: "report_revise", reportType: "daily_plan", content: "完成知识库更新并补充验收" });
  assert.equal(parseFeishuCommand("复盘").type, "review");
  assert.deepEqual(parseFeishuCommand("工作记录：今天完成两个脚本"), { type: "record", content: "今天完成两个脚本" });
});

test("member Today never includes another assignee's tasks", () => {
  const today = buildMemberToday({
    projects: [{ id: projectId, status: "active" }],
    tasks: [
      { id: taskA, project_id: projectId, title: "A", status: "in_progress", priority: "high", end_date: "2000-01-01", assignee_id: "user-a" },
      { id: taskB, project_id: projectId, title: "B", status: "in_progress", priority: "high", end_date: "2000-01-01", assignee_id: "user-b" }
    ]
  }, "user-a", "2026-08-05");
  assert.deepEqual(today.overdue.map((task) => task.id), [taskA]);
});

test("member Today keeps assigned work that has no project", () => {
  const today = buildMemberToday({ projects: [], tasks: [
    { id: taskA, project_id: null, title: "临时事项", status: "in_progress", priority: "normal", assignee_id: "user-a" }
  ] }, "user-a", "2026-08-19");
  assert.deepEqual(today.recommended.map((task) => task.id), [taskA]);
});

test("report reminders only target active members with a real Feishu conversation", () => {
  const assignments = [
    { policy_id: "p1", user_id: "u1" },
    { policy_id: "p1", user_id: "u2" },
    { policy_id: "p1", user_id: "u3" },
    { policy_id: "p2", user_id: "u1" }
  ];
  const recipients = reportReminderRecipients(assignments, [{ user_id: "u1" }, { user_id: "u2" }], [{ user_id: "u1", chat_id: "oc_real" }, { user_id: "u2", chat_id: "" }], "p1");
  assert.deepEqual(recipients, [{ policy_id: "p1", user_id: "u1" }]);
});

test("duplicate events do not repeat business mutations and ambiguous references do not mutate", async () => {
  const service = fakeService({ tasks: [{ id: taskA, project_id: projectId, title: "数据测算", status: "in_progress", assignee_id: "user-a" }] });
  const sent = [];
  const sendText = async (...args) => sent.push(args);
  await processTeamFeishuMessage({ data: event("open-a", "message-1", "完成 数据测算"), service, sendText });
  assert.equal(service.calls.complete, 1);
  assert.deepEqual(await processTeamFeishuMessage({ data: event("open-a", "message-1", "完成 数据测算"), service, sendText }), { duplicate: true });
  assert.equal(service.calls.complete, 1);

  const ambiguous = fakeService({ tasks: [
    { id: taskA, project_id: projectId, title: "数据测算 A", status: "in_progress", assignee_id: "user-a" },
    { id: taskB, project_id: projectId, title: "数据测算 B", status: "in_progress", assignee_id: "user-a" }
  ] });
  const result = await processTeamFeishuMessage({ data: event("open-a", "message-2", "完成 数据测算"), service: ambiguous, sendText });
  assert.equal(result.userError, true);
  assert.equal(ambiguous.calls.complete, 0);
});

test("daily-plan confirmation is idempotent at the Feishu event boundary", async () => {
  const service = fakeService();
  const sendText = async () => {};
  await processTeamFeishuMessage({
    data: event("open-a", "confirm-plan-1", "确认今日计划"),
    service,
    sendText,
  });
  assert.equal(service.calls.confirmPlan, 1);
  assert.deepEqual(
    await processTeamFeishuMessage({
      data: event("open-a", "confirm-plan-1", "确认今日计划"),
      service,
      sendText,
    }),
    { duplicate: true },
  );
  assert.equal(service.calls.confirmPlan, 1);
});

test("free work text is persisted as a member work record", async () => {
  const service = fakeService();
  const sent = [];
  await processTeamFeishuMessage({
    data: event("open-a", "record-message", "今天完成两个脚本，第三个在等资料"),
    service,
    sendText: async (chatId, text) => sent.push({ chatId, text })
  });
  assert.equal(service.calls.records.length, 1);
  assert.equal(service.calls.records[0].content, "今天完成两个脚本，第三个在等资料");
  assert.equal(service.calls.records[0].messageId, "record-message");
  assert.match(sent[0].text, /^已保存为个人工作记录。/);
});

test("help works before binding while work writes stay bound", async () => {
  const service = fakeService({ bindings: {} });
  const sent = [];
  const sendText = async (_chatId, text) => sent.push(text);
  assert.equal((await processTeamFeishuMessage({ data: event("open-new", "help-unbound", "帮助"), service, sendText })).command, "help");
  assert.match(sent[0], /你还没有绑定珠峰 AI Work OS/);
  assert.match(sent[0], /联系团队管理员/);
  assert.match(sent[0], /账号与集成/);
  assert.match(sent[0], /绑定工作台 12位绑定码/);
  assert.deepEqual(await processTeamFeishuMessage({ data: event("open-new", "record-unbound", "今天完成两个脚本"), service, sendText }), { unbound: true });
  assert.equal(service.calls.records.length, 0);
  assert.match(sent[1], /你还没有绑定珠峰 AI Work OS/);
});

test("existing binding backfills its Feishu conversation", async () => {
  const service = fakeService({ bindings: {
    "open-a": { user_id: "user-a", workspace_id: "workspace-a", open_id: "open-a", chat_id: "" }
  } });
  let ensured = 0;
  service.ensureBinding = async (openId, chatId) => {
    ensured += 1;
    return { user_id: "user-a", workspace_id: "workspace-a", open_id: openId, chat_id: chatId };
  };
  const result = await processTeamFeishuMessage({ data: event("open-a", "help-backfill", "帮助"), service, sendText: async () => {} });
  assert.equal(ensured, 1);
  assert.equal(result.binding.chat_id, "chat-open-a");
});

test("different Feishu users receive only their own Today", async () => {
  const bindings = {
    "open-a": { user_id: "user-a", workspace_id: "workspace-a", open_id: "open-a", chat_id: "chat-a" },
    "open-b": { user_id: "user-b", workspace_id: "workspace-a", open_id: "open-b", chat_id: "chat-b" }
  };
  const tasks = [
    { id: taskA, project_id: projectId, title: "只给 A", status: "in_progress", assignee_id: "user-a" },
    { id: taskB, project_id: projectId, title: "只给 B", status: "in_progress", assignee_id: "user-b" }
  ];
  const workRecords = [
    { id: "record-a", user_id: "user-a", raw_text: "A 的跃迁知识库记录", record_date: workspaceDateKey() },
    { id: "record-b", user_id: "user-b", raw_text: "B 的私密工作记录", record_date: workspaceDateKey() }
  ];
  const service = fakeService({ tasks, workRecords, bindings });
  const sent = [];
  const sendText = async (chatId, text) => sent.push({ chatId, text });
  await processTeamFeishuMessage({ data: event("open-a", "today-a", "今日任务"), service, sendText });
  await processTeamFeishuMessage({ data: event("open-b", "today-b", "今日任务"), service, sendText });
  assert.match(sent[0].text, /只给 A/);
  assert.doesNotMatch(sent[0].text, /只给 B/);
  assert.match(sent[0].text, /A 的跃迁知识库记录/);
  assert.doesNotMatch(sent[0].text, /B 的私密工作记录/);
  assert.match(sent[1].text, /只给 B/);
  assert.doesNotMatch(sent[1].text, /只给 A/);
  assert.match(sent[1].text, /B 的私密工作记录/);
  assert.doesNotMatch(sent[1].text, /A 的跃迁知识库记录/);
});

test("outbox failures are logged for retry without throwing or rolling back business data", async () => {
  const row = { id: "outbox-1", chat_id: "chat-a", title: "提醒", body: "任务" };
  let attempts = 0;
  const finishes = [];
  const service = {
    async claimOutbox() { return [row]; },
    async finishOutbox(...args) { finishes.push(args); }
  };
  await deliverTeamOutbox(service, async () => { attempts += 1; throw new Error("network down"); });
  await deliverTeamOutbox(service, async () => { attempts += 1; });
  assert.equal(attempts, 2);
  assert.deepEqual(finishes.map((item) => item.slice(0, 2)), [["outbox-1", false], ["outbox-1", true]]);
  assert.match(finishes[0][2], /network down/);
});

test("unconfigured state, privacy redaction and work-record migration stay explicit", async () => {
  assert.deepEqual(teamFeishuStatus({ OPC_DATA_BACKEND: "json" }).missing, ["FEISHU_APP_ID", "FEISHU_APP_SECRET"]);
  const team = teamFeishuStatus({ OPC_DATA_BACKEND: "supabase", FEISHU_APP_ID: "id", FEISHU_APP_SECRET: "secret" });
  assert.equal(team.enabled, false);
  assert.deepEqual(team.missing, ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]);
  assert.equal(redactFeishuText("读取 /Users/example/private/note.md"), "读取 [已隐藏本机路径]");

  const notificationSql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "004_feishu_notification_loop.sql"), "utf8");
  assert.match(notificationSql, /claim_feishu_event/);
  assert.match(notificationSql, /for update of outbox skip locked/i);
  assert.match(notificationSql, /attempts >= 5/);
  assert.match(notificationSql, /tasks_assignment_notification/);
  assert.match(notificationSql, /comment_mentions_notification/);
  assert.match(notificationSql, /assistant_runs_status_notification/);
  assert.match(notificationSql, /if tg_table_name = 'tasks' then/);
  assert.match(notificationSql, /blocker = left\(btrim\(blocker_text\), 600\)/);
  assert.doesNotMatch(notificationSql, /left\(comment_row\.body/);

  const workRecordSql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "012_feishu_work_records.sql"), "utf8");
  assert.match(workRecordSql, /create table if not exists public\.work_records/i);
  assert.match(workRecordSql, /feishu_create_work_record/i);
  assert.match(workRecordSql, /unique \(workspace_id, source, source_message_id\)/i);
  assert.match(workRecordSql, /workspace_members member/i);
  assert.match(workRecordSql, /revoke execute on function public\.feishu_create_work_record\(text, text, text\) from public, anon, authenticated/i);

  const bindingFixSql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "013_feishu_binding_code_pgcrypto.sql"), "utf8");
  assert.match(bindingFixSql, /extensions\.gen_random_bytes\(6\)/i);
  assert.match(bindingFixSql, /extensions\.digest\(raw_code, 'sha256'\)/i);
  assert.match(bindingFixSql, /extensions\.digest\(lower\(btrim\(raw_code\)\), 'sha256'\)/i);

  const bindingBoundarySql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "014_feishu_team_workspace_binding.sql"), "utf8");
  assert.match(bindingBoundarySql, /kind = 'team'/i);
  const bindingPanel = await fs.readFile(path.join(process.cwd(), "app", "settings", "integrations", "FeishuBindingPanel.js"), "utf8");
  assert.match(bindingPanel, /workspace\?\.kind === "team"/);
});

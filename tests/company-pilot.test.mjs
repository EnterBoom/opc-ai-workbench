import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { configuredAIProviders } from "../lib/ai-provider.mjs";
import { buildRuleReportDraft, reportDueAt, reportWindow } from "../lib/reporting.mjs";

test("company pilot report windows keep daily plans separate from completed work", () => {
  const reference = new Date("2026-08-19T02:00:00Z");
  assert.deepEqual(reportWindow("daily_plan", reference), { start: "2026-08-19", end: "2026-08-19", days: 1 });
  assert.equal(reportWindow("weekly", reference).days, 7);
  assert.equal(reportWindow("biweekly", reference).days, 14);
  const draft = buildRuleReportDraft({ tasks: [{ id: "t1", title: "更新知识库", assignee_id: "u1", planned_date: "2026-08-19", status: "planned" }], work_records: [], work_results: [], work_events: [] }, "u1", "daily_plan", reference);
  assert.match(draft.content, /今日重点/);
  assert.match(draft.content, /更新知识库/);
  assert.doesNotMatch(draft.content, /完成：更新知识库/);
  assert.equal(reportDueAt({ due_time: "11:00" }, "2026-08-19"), "2026-08-19T03:00:00.000Z");
});

test("AI provider registry exposes configured models without exposing keys", () => {
  const providers = configuredAIProviders({ DEEPSEEK_API_KEY: "secret", DEEPSEEK_MODEL: "deepseek-chat" });
  assert.deepEqual(providers.map((item) => item.id), ["deepseek"]);
  assert.equal(JSON.stringify(providers).includes("secret"), false);
});

test("company pilot migration preserves active membership, report privacy and delivery boundaries", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase/migrations/015_company_pilot_work_os.sql"), "utf8");
  assert.match(sql, /workspace_members add column if not exists active boolean/);
  assert.match(sql, /where workspace_id = target and user_id = auth\.uid\(\) and active = true/);
  assert.match(sql, /policy\.visibility = 'workspace'/);
  assert.match(sql, /report_policy_viewers viewer/);
  assert.match(sql, /create table if not exists public\.project_modules/);
  assert.match(sql, /create table if not exists public\.delivery_cohorts/);
  assert.match(sql, /public\.can_access_project/);
});

test("Feishu SSO, directory sync and tool launch stay server controlled", async () => {
  const [auth, directory, tool] = await Promise.all([
    fs.readFile(path.join(process.cwd(), "app/api/auth/[mode]/route.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), "lib/feishu-directory.mjs"), "utf8"),
    fs.readFile(path.join(process.cwd(), "app/api/tools/sales-assistant/route.js"), "utf8")
  ]);
  assert.match(auth, /opc_feishu_oauth_state/);
  assert.match(auth, /authorization_code/);
  assert.match(auth, /new URL\("\/account\/workspaces", `\$\{origin\}\/`\)/);
  assert.doesNotMatch(auth, /new URL\("\/account\/workspaces", request\.url\)/);
  assert.match(directory, /feishu_user_id/);
  assert.match(directory, /active: false/);
  assert.match(directory, /provisionDirectoryMember/);
  assert.match(directory, /accounts\.zhufeng\.invalid/);
  assert.match(directory, /report_policy_members\?on_conflict=policy_id,user_id/);
  assert.match(directory, /role: memberRoles\.get\(item\.user_id\) \|\| "member"/);
  assert.match(directory, /if \(chatId\) \{\s+await service\("\/rest\/v1\/feishu_user_bindings\?on_conflict=user_id"/);
  assert.doesNotMatch(directory, /body: JSON\.stringify\(\{ \.\.\.identity, password \}\)/);
  assert.match(tool, /createHmac\("sha256"/);
  assert.match(tool, /exp: Math\.floor\(Date\.now\(\) \/ 1000\) \+ 300/);
  assert.doesNotMatch(tool, /SUPABASE_SERVICE_ROLE_KEY/);
});

test("production filing footer is configured without hardcoding a filing number", async () => {
  const [layout, envExample] = await Promise.all([
    fs.readFile(path.join(process.cwd(), "app/layout.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), ".env.example"), "utf8")
  ]);
  assert.match(layout, /NEXT_PUBLIC_ICP_NUMBER/);
  assert.match(layout, /https:\/\/beian\.miit\.gov\.cn\//);
  assert.match(layout, /icpNumber \?/);
  assert.match(envExample, /^NEXT_PUBLIC_ICP_NUMBER=$/m);
  assert.doesNotMatch(layout, /[\u4e00-\u9fa5]ICP备\d+号/);
});

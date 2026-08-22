import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  BackendError,
  assertSelfSignupAllowed,
  provisionWorkspaceMember,
  removeWorkspaceMember,
  selfSignupAllowed,
  setWorkspaceMemberRole,
  updateWorkspaceMemberOrg
} from "../lib/backend/supabase.mjs";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const memberId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const targetId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const env = {
  OPC_DATA_BACKEND: "supabase",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "server-only"
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

async function memberFetch(url) {
  const pathname = new URL(url).pathname;
  if (pathname === "/auth/v1/user") return json({ id: memberId, app_metadata: {}, user_metadata: {} });
  if (pathname === "/rest/v1/workspace_members") return json([{ role: "member" }]);
  return json([]);
}

test("V2.2.5 self signup defaults off and returns the API's 403 error contract", () => {
  assert.equal(selfSignupAllowed({}), false);
  assert.equal(selfSignupAllowed({ OPC_ALLOW_SELF_SIGNUP: "false" }), false);
  assert.equal(selfSignupAllowed({ OPC_ALLOW_SELF_SIGNUP: "true" }), true);

  assert.throws(
    () => assertSelfSignupAllowed({ OPC_ALLOW_SELF_SIGNUP: "false" }),
    (error) => error instanceof BackendError && error.status === 403 && error.code === "SELF_SIGNUP_DISABLED"
  );
});

test("V2.2.5 normal members cannot forge member administration operations", async () => {
  const options = { env, fetchImpl: memberFetch };
  const denied = (error) => error instanceof BackendError && error.status === 403;
  await assert.rejects(() => provisionWorkspaceMember("token", workspaceId, { email: "new@example.com", displayName: "New", role: "member" }, options), denied);
  await assert.rejects(() => setWorkspaceMemberRole("token", workspaceId, targetId, "admin", options), denied);
  await assert.rejects(() => updateWorkspaceMemberOrg("token", workspaceId, targetId, { position_title: "运营" }, options), denied);
  await assert.rejects(() => removeWorkspaceMember("token", workspaceId, targetId, options), denied);
});

test("V2.2.5 UI exposes a dedicated members page and preserves one-time password handoff", async () => {
  const [login, authForm, memberPage, provision, passwordForm, authRoute, topNav] = await Promise.all([
    fs.readFile(path.join(process.cwd(), "app/login/page.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), "components/AuthForm.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), "app/settings/members/page.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), "components/ProvisionMemberForm.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), "components/PasswordChangeForm.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), "app/api/auth/[mode]/route.js"), "utf8"),
    fs.readFile(path.join(process.cwd(), "components/TopNav.js"), "utf8")
  ]);
  assert.match(login, /selfSignupAllowed/);
  assert.match(authForm, /allowSignup \?/);
  assert.match(memberPage, /团队成员/);
  assert.match(memberPage, /canManage \? <FormDialog label="＋ 添加成员"/);
  assert.match(topNav, /settings\/members\?team=/);
  assert.match(topNav, /const localWorkspacesEnabled = !backendStatus\(\)\.enabled/);
  assert.match(topNav, /localWorkspacesEnabled && !isDemo \?[\s\S]{0,300}Vanya 工作台<small>本地个人<\/small>/);
  assert.match(provision, /临时密码刷新后不能再次查看/);
  assert.match(provision, /navigator\.clipboard\.writeText/);
  assert.doesNotMatch(provision, /localStorage|sessionStorage/);
  assert.match(passwordForm, /result\.redirectTo/);
  assert.match(authRoute, /redirectTo: "\/account\/workspaces"/);
  assert.match(authRoute, /signInWithPassword\(\{ email: user\.email, password \}\)/);
});

test("V2.2.5 provisioning uses the server-only Auth Admin path, never public signup", async () => {
  const backend = await fs.readFile(path.join(process.cwd(), "lib", "backend", "supabase.mjs"), "utf8");
  const start = backend.indexOf("export async function provisionWorkspaceMember");
  const end = backend.indexOf("export async function changePasswordWithServiceRole", start);
  const provision = backend.slice(start, end);
  assert.match(provision, /serviceRequest\("\/auth\/v1\/admin\/users"/);
  assert.match(provision, /email_confirm:\s*true/);
  assert.match(provision, /must_change_password:\s*true/);
  assert.doesNotMatch(provision, /\/auth\/v1\/signup|signUpWithEmail/);
  assert.equal(backend.includes("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY"), false);
});

test("V2.2.5 migrations stay intact when Zhufeng V0.1 adds later migrations", async () => {
  const migrations = (await fs.readdir(path.join(process.cwd(), "supabase/migrations"))).sort();
  assert.deepEqual(migrations.filter((name) => !/^(011|012|013|014|015|016|017|018)_/.test(name)), [
    "001_opc_v1.sql",
    "002_team_backend.sql",
    "003_collaboration_actions.sql",
    "004_feishu_notification_loop.sql",
    "005_runner_security.sql",
    "006_v2_work_data.sql",
    "007_v2_project_collaboration.sql",
    "008_v21_today_collaboration.sql",
    "009_v22_collaboration_loop.sql",
    "010_v224_notification_trigger_security.sql"
  ]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("011_")), ["011_current_work_consistency.sql"]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("012_")), ["012_feishu_work_records.sql"]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("013_")), ["013_feishu_binding_code_pgcrypto.sql"]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("014_")), ["014_feishu_team_workspace_binding.sql"]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("015_")), ["015_company_pilot_work_os.sql"]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("016_")), ["016_role_work_loop.sql"]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("017_")), ["017_restrict_report_schedule_management.sql"]);
  assert.deepEqual(migrations.filter((name) => name.startsWith("018_")), ["018_task_edit_authorization.sql"]);
});

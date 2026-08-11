import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const migrationDir = path.join(process.cwd(), "supabase", "migrations");
const migrationPath = path.join(migrationDir, "010_v224_notification_trigger_security.sql");
const smokePath = path.join(process.cwd(), "tests", "v224-notification-security.sql");

const historicalHashes = {
  "001_opc_v1.sql": "481a6ac4e75a9aba7d9e416c446bfd3e77018ab53ffbfc31237aa77bf93508ff",
  "002_team_backend.sql": "7d1ee07421f4b5d3cede5a1856601d3bf76518b925bb4e22d31f12248289e690",
  "003_collaboration_actions.sql": "36913c1195ea8357f838e0c76b6a56d571138e7c4bfd5ed461cd585d3f9e4ff7",
  "004_feishu_notification_loop.sql": "23f616653d7849e16e98fc6ef79019f52cee6eeff382a2604eee49380e50d19a",
  "005_runner_security.sql": "4085b5a49caf335f38403601df5662631fba1773cfa0a2a2ec9345492e27059f",
  "006_v2_work_data.sql": "b6981b4da063cc680a73209ca28ab02f305ff03373d4ea6ba5e9dace1c630065",
  "007_v2_project_collaboration.sql": "67a51c93ec6aeb79f2367494cfdbdcc85691678c1a176bf3ad0ce0027192152e",
  "008_v21_today_collaboration.sql": "a35d1769f0288368b0f574b5cec7cca87aa8c17959745e3541480b057d3dbadf",
  "009_v22_collaboration_loop.sql": "ade7e7f71770363fa06c645837875e17843f74480c8d29e176419f31d86672d4"
};

function functionDefinition(sql, name) {
  const start = sql.indexOf(`create or replace function public.${name}() returns trigger`);
  assert.notEqual(start, -1, `${name} definition is missing`);
  const end = sql.indexOf("end $$;", start);
  assert.notEqual(end, -1, `${name} definition is incomplete`);
  return sql.slice(start, end + "end $$;".length);
}

test("V2.2.4 keeps migrations 001-009 immutable", async () => {
  for (const [file, expected] of Object.entries(historicalHashes)) {
    const content = await fs.readFile(path.join(migrationDir, file));
    assert.equal(createHash("sha256").update(content).digest("hex"), expected, file);
  }
});

test("Migration 010 privileges only validated notification trigger functions", async () => {
  const sql = await fs.readFile(migrationPath, "utf8");
  const functions = [
    "enqueue_notification_outbox",
    "notify_task_assignment",
    "notify_task_collaborator_added",
    "notify_task_waiting_on_user",
    "notify_comment_mention",
    "notify_codex_status"
  ];
  for (const name of functions) {
    const definition = functionDefinition(sql, name);
    assert.match(definition, /language plpgsql\s+security definer\s+set search_path = public, pg_temp/);
    assert.match(definition, /trigger-only/);
    assert.match(sql, new RegExp(`revoke all on function public\\.${name}\\(\\) from public, anon, authenticated, service_role;`));
  }

  assert.match(functionDefinition(sql, "notify_task_assignment"), /task\.assignee_id = new\.assignee_id/);
  assert.match(functionDefinition(sql, "notify_task_collaborator_added"), /member\.user_id = new\.user_id/);
  assert.match(functionDefinition(sql, "notify_task_waiting_on_user"), /task\.waiting_on_user_id = new\.waiting_on_user_id/);
  assert.match(functionDefinition(sql, "notify_comment_mention"), /member\.user_id = comment_row\.author_id/);
  assert.match(functionDefinition(sql, "notify_codex_status"), /member\.workspace_id = new\.workspace_id and member\.user_id = recipient/);
  assert.match(functionDefinition(sql, "enqueue_notification_outbox"), /notification\.id = new\.id/);
});

test("Migration 010 removes generic client notification and outbox inserts", async () => {
  const sql = await fs.readFile(migrationPath, "utf8");
  assert.match(sql, /drop policy if exists notifications_insert on public\.notifications;/);
  assert.match(sql, /drop policy if exists notification_outbox_insert on public\.notification_outbox;/);
  assert.match(sql, /revoke insert on table public\.notifications from public, anon, authenticated;/);
  assert.match(sql, /revoke insert on table public\.notification_outbox from public, anon, authenticated;/);
  assert.doesNotMatch(sql, /create policy/i);
  assert.doesNotMatch(sql, /disable row level security/i);
});

test("V2.2.4 SQL smoke uses authenticated business mutations and rolls back", async () => {
  const sql = await fs.readFile(smokePath, "utf8");
  assert.match(sql, /set local role authenticated;/i);
  assert.match(sql, /insert into public\.tasks/);
  assert.match(sql, /type = 'assignment'/);
  assert.match(sql, /type = 'collaboration'/);
  assert.match(sql, /type = 'waiting_on_you'/);
  assert.match(sql, /authenticated notification forgery was not denied/);
  assert.match(sql, /authenticated outbox forgery was not denied/);
  assert.match(sql, /cross-workspace assignee was accepted/);
  assert.match(sql, /cross-workspace collaborator was accepted/);
  assert.match(sql, /cross-workspace waiting target was accepted/);
  assert.match(sql, /rollback;\s*$/i);
});

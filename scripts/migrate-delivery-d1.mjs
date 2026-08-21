import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).filter((arg) => arg.startsWith("--")).map((arg) => { const [key, ...rest] = arg.slice(2).split("="); return [key, rest.length ? rest.join("=") : true]; }));
const sourceDb = args.db ? path.resolve(String(args.db)) : "";
const workspaceId = String(args.workspace || "");
const projectId = String(args.project || "");
const apply = args.apply === true;
if (!sourceDb || !existsSync(sourceDb) || !/^[0-9a-f-]{36}$/i.test(workspaceId) || !/^[0-9a-f-]{36}$/i.test(projectId)) {
  console.error("用法：npm run migrate:delivery -- --db=/absolute/source.sqlite --workspace=<uuid> --project=<uuid> [--apply]");
  process.exit(2);
}

function rows(table) {
  const output = execFileSync("sqlite3", ["-json", sourceDb, `select * from ${table}`], { encoding: "utf8" }).trim();
  return output ? JSON.parse(output) : [];
}

function stableUuid(kind, value) {
  const bytes = crypto.createHash("sha256").update(`${kind}:${value}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

const source = Object.fromEntries(["members","cohorts","groups","learners","day_plans","day_plan_publications","progress","exceptions","exception_events"].map((table) => [table, rows(table)]));
const ids = {
  cohort: new Map(source.cohorts.map((item) => [item.id, stableUuid("delivery-cohort", item.id)])),
  group: new Map(source.groups.map((item) => [item.id, stableUuid("delivery-group", item.id)])),
  learner: new Map(source.learners.map((item) => [item.id, stableUuid("delivery-learner", item.id)])),
  plan: new Map(source.day_plans.map((item) => [item.id, stableUuid("delivery-plan", item.id)])),
  exception: new Map(source.exceptions.map((item) => [item.id, stableUuid("delivery-exception", item.id)]))
};
const counts = Object.fromEntries(Object.entries(source).map(([table, data]) => [table, data.length]));
console.log(`跃迁 D1 读取完成：${JSON.stringify(counts)}。模式：${apply ? "APPLY" : "DRY_RUN"}`);
if (!apply) process.exit(0);

const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!base || !key) throw new Error("缺少 Supabase 服务端配置");
const headers = { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "resolution=merge-duplicates,return=minimal" };
const readHeaders = { apikey: key, authorization: `Bearer ${key}` };
async function upsert(table, body, onConflict = "id") {
  if (!body.length) return;
  const response = await fetch(`${base}/rest/v1/${table}?on_conflict=${onConflict}`, { method: "POST", headers, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${table} 迁移失败：${response.status} ${await response.text()}`);
}
const profilesResponse = await fetch(`${base}/rest/v1/profiles?select=id,email`, { headers: readHeaders });
if (!profilesResponse.ok) throw new Error(`成员映射读取失败：${profilesResponse.status}`);
const profiles = await profilesResponse.json();
const userByEmail = new Map((profiles || []).map((item) => [String(item.email || "").toLowerCase(), item.id]));

await upsert("project_modules", [{ workspace_id: workspaceId, project_id: projectId, module_key: "delivery" }], "project_id,module_key");
await upsert("delivery_cohorts", source.cohorts.map((item) => ({ id: ids.cohort.get(item.id), workspace_id: workspaceId, project_id: projectId, name: item.name, pre_start_date: item.pre_start_date, offline_start_date: item.offline_start_date, post_start_date: item.post_start_date, status: item.status, archived_at: item.archived_at || null, archived_by: userByEmail.get(String(item.archived_by || "").toLowerCase()) || null, created_at: item.created_at, updated_at: item.updated_at })));
await upsert("delivery_groups", source.groups.map((item) => ({ id: ids.group.get(item.id), cohort_id: ids.cohort.get(item.cohort_id), name: item.name, coach_user_id: userByEmail.get(String(item.coach_email || "").toLowerCase()) || null, created_at: item.created_at, updated_at: item.updated_at })));
await upsert("delivery_learners", source.learners.map((item) => ({ id: ids.learner.get(item.id), group_id: ids.group.get(item.group_id), name: item.name, note: item.note || "", created_at: item.created_at, updated_at: item.updated_at })));
await upsert("delivery_day_plans", source.day_plans.map((item) => ({ id: ids.plan.get(item.id), cohort_id: ids.cohort.get(item.cohort_id), phase: item.phase, day_number: item.day_number, label: item.label, title: item.title, coach_action: item.coach_action || "", group_announcement: item.group_announcement || "", materials: item.materials || "", learner_instructions: item.learner_instructions || "", reminder: item.reminder || "", goal: item.goal || "", deliverable: item.deliverable || "", acceptance: item.acceptance || "", due_date: item.due_date, sort_order: item.sort_order, configured: Boolean(item.configured), has_unpublished_changes: Boolean(item.has_unpublished_changes), created_at: item.created_at, updated_at: item.updated_at })));
await upsert("delivery_day_plan_publications", source.day_plan_publications.map((item) => ({ day_plan_id: ids.plan.get(item.day_plan_id), snapshot: { title: item.title, coach_action: item.coach_action, group_announcement: item.group_announcement, materials: item.materials, learner_instructions: item.learner_instructions, reminder: item.reminder, goal: item.goal, deliverable: item.deliverable, acceptance: item.acceptance, due_date: item.due_date }, published_by: userByEmail.get(String(item.published_by || "").toLowerCase()) || null, published_at: item.published_at })), "day_plan_id");
await upsert("delivery_progress", source.progress.map((item) => ({ id: stableUuid("delivery-progress", item.id), learner_id: ids.learner.get(item.learner_id), day_plan_id: ids.plan.get(item.day_plan_id), status: item.status, evidence_url: item.evidence_url || "", evidence_note: item.evidence_note || "", updated_by: userByEmail.get(String(item.updated_by || "").toLowerCase()) || null, created_at: item.created_at, updated_at: item.updated_at })));
await upsert("delivery_exceptions", source.exceptions.map((item) => ({ id: ids.exception.get(item.id), learner_id: item.learner_id ? ids.learner.get(item.learner_id) : null, group_id: ids.group.get(item.group_id), day_plan_id: item.day_plan_id ? ids.plan.get(item.day_plan_id) : null, created_by: userByEmail.get(String(item.created_by || "").toLowerCase()), problem: item.problem, request: item.request, status: item.status, resolution: item.resolution || "", handled_by: userByEmail.get(String(item.handled_by || "").toLowerCase()) || null, created_at: item.created_at, updated_at: item.updated_at })).filter((item) => item.created_by));
await upsert("delivery_exception_events", source.exception_events.map((item) => ({ id: stableUuid("delivery-exception-event", item.id), exception_id: ids.exception.get(item.exception_id), actor_id: userByEmail.get(String(item.actor_email || "").toLowerCase()), action: item.action, detail: item.detail || "", created_at: item.created_at })).filter((item) => item.actor_id));

const targetIds = {
  delivery_cohorts: [...ids.cohort.values()],
  delivery_groups: [...ids.group.values()],
  delivery_learners: [...ids.learner.values()],
  delivery_day_plans: [...ids.plan.values()],
  delivery_day_plan_publications: source.day_plan_publications.map((item) => ids.plan.get(item.day_plan_id)),
  delivery_progress: source.progress.map((item) => stableUuid("delivery-progress", item.id)),
  delivery_exceptions: [...ids.exception.values()],
  delivery_exception_events: source.exception_events.map((item) => stableUuid("delivery-exception-event", item.id))
};
const targetCounts = {};
for (const [table, expectedIds] of Object.entries(targetIds)) {
  if (!expectedIds.length) { targetCounts[table] = 0; continue; }
  const keyColumn = table === "delivery_day_plan_publications" ? "day_plan_id" : "id";
  // ponytail: one ID filter is enough for the current 50-row source; chunk if a future cohort reaches gateway URL limits.
  const params = new URLSearchParams({ select: keyColumn, [keyColumn]: `in.(${expectedIds.join(",")})` });
  const response = await fetch(`${base}/rest/v1/${table}?${params}`, { headers: readHeaders });
  if (!response.ok) throw new Error(`迁移核对读取失败：${table} ${response.status}`);
  const data = await response.json();
  targetCounts[table] = Array.isArray(data) ? data.length : -1;
  if (targetCounts[table] !== expectedIds.length) throw new Error(`迁移核对失败：${table} expected=${expectedIds.length} actual=${targetCounts[table]}`);
}
console.log(`跃迁交付迁移完成：${JSON.stringify(targetCounts)}。源 D1 未修改。`);

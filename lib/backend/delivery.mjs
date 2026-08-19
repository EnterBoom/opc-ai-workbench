import crypto from "node:crypto";
import { BackendError, assertWorkspaceAccess, supabaseRequest } from "./supabase.mjs";

function uuid(value, label) {
  if (!/^[0-9a-f-]{36}$/i.test(String(value || ""))) throw new BackendError(`${label} 无效`, 400);
  return value;
}

function text(value, label, max = 1000) {
  const clean = String(value || "").trim().slice(0, max);
  if (!clean) throw new BackendError(`${label}不能为空`, 400);
  return clean;
}

async function assertProject(accessToken, workspaceId, projectId, options = {}) {
  await assertWorkspaceAccess(accessToken, workspaceId, undefined, options);
  uuid(projectId, "项目 ID");
  const rows = await supabaseRequest(`/rest/v1/projects?${new URLSearchParams({ select: "id", id: `eq.${projectId}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`, { token: accessToken, ...options });
  if (!rows?.length) throw new BackendError("项目不在当前 Workspace", 403);
}

async function insert(table, body, accessToken, options = {}) {
  const rows = await supabaseRequest(`/rest/v1/${table}`, { method: "POST", token: accessToken, body, headers: { prefer: "return=representation" }, ...options });
  return rows?.[0] || body;
}

export async function enableDeliveryModule(accessToken, workspaceId, projectId, options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, ["owner", "admin"], options);
  await assertProject(accessToken, workspaceId, projectId, options);
  const body = { workspace_id: workspaceId, project_id: projectId, module_key: "delivery", enabled_by: access.user.id };
  const rows = await supabaseRequest("/rest/v1/project_modules?on_conflict=project_id,module_key", { method: "POST", token: accessToken, body, headers: { prefer: "resolution=merge-duplicates,return=representation" }, ...options });
  return rows?.[0] || body;
}

export async function createDeliveryCohort(accessToken, workspaceId, projectId, input, options = {}) {
  await assertProject(accessToken, workspaceId, projectId, options);
  return insert("delivery_cohorts", { id: crypto.randomUUID(), workspace_id: workspaceId, project_id: projectId, name: text(input.name, "营期名称", 120), pre_start_date: input.preStartDate, offline_start_date: input.offlineStartDate, post_start_date: input.postStartDate, status: "active" }, accessToken, options);
}

export async function createDeliveryGroup(accessToken, workspaceId, projectId, input, options = {}) {
  await assertProject(accessToken, workspaceId, projectId, options);
  return insert("delivery_groups", { id: crypto.randomUUID(), cohort_id: uuid(input.cohortId, "营期 ID"), name: text(input.name, "小组名称", 120), coach_user_id: input.coachUserId ? uuid(input.coachUserId, "教练 ID") : null }, accessToken, options);
}

export async function createDeliveryLearner(accessToken, workspaceId, projectId, input, options = {}) {
  await assertProject(accessToken, workspaceId, projectId, options);
  return insert("delivery_learners", { id: crypto.randomUUID(), group_id: uuid(input.groupId, "小组 ID"), name: text(input.name, "学员姓名", 80), note: String(input.note || "").trim().slice(0, 600) }, accessToken, options);
}

export async function createDeliveryDayPlan(accessToken, workspaceId, projectId, input, options = {}) {
  await assertProject(accessToken, workspaceId, projectId, options);
  const phase = ["pre_online", "offline_camp", "post_online"].includes(input.phase) ? input.phase : "pre_online";
  return insert("delivery_day_plans", { id: crypto.randomUUID(), cohort_id: uuid(input.cohortId, "营期 ID"), phase, day_number: Number(input.dayNumber), label: text(input.label, "日程标签", 40), title: text(input.title, "日程标题", 160), coach_action: String(input.coachAction || "").trim().slice(0, 2000), group_announcement: String(input.groupAnnouncement || "").trim().slice(0, 3000), goal: String(input.goal || "").trim().slice(0, 1000), deliverable: String(input.deliverable || "").trim().slice(0, 1000), acceptance: String(input.acceptance || "").trim().slice(0, 1000), due_date: input.dueDate, sort_order: Number(input.sortOrder || input.dayNumber), configured: true }, accessToken, options);
}

export async function updateDeliveryProgress(accessToken, workspaceId, projectId, input, options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, undefined, options);
  await assertProject(accessToken, workspaceId, projectId, options);
  const status = ["not_started", "in_progress", "needs_revision", "passed"].includes(input.status) ? input.status : "not_started";
  const evidenceUrl = String(input.evidenceUrl || "").trim();
  if (evidenceUrl && !evidenceUrl.startsWith("https://")) throw new BackendError("证据链接必须使用 HTTPS", 400);
  const evidenceNote = String(input.evidenceNote || "").trim().slice(0, 2000);
  if (status === "passed" && !evidenceUrl && !evidenceNote) throw new BackendError("标记已通过时必须填写证据", 400);
  const body = { id: crypto.randomUUID(), learner_id: uuid(input.learnerId, "学员 ID"), day_plan_id: uuid(input.dayPlanId, "日程 ID"), status, evidence_url: evidenceUrl, evidence_note: evidenceNote, updated_by: access.user.id, updated_at: new Date().toISOString() };
  const rows = await supabaseRequest("/rest/v1/delivery_progress?on_conflict=learner_id,day_plan_id", { method: "POST", token: accessToken, body, headers: { prefer: "resolution=merge-duplicates,return=representation" }, ...options });
  return rows?.[0] || body;
}

export async function createDeliveryException(accessToken, workspaceId, projectId, input, options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, undefined, options);
  await assertProject(accessToken, workspaceId, projectId, options);
  return insert("delivery_exceptions", { id: crypto.randomUUID(), learner_id: input.learnerId ? uuid(input.learnerId, "学员 ID") : null, group_id: uuid(input.groupId, "小组 ID"), day_plan_id: input.dayPlanId ? uuid(input.dayPlanId, "日程 ID") : null, created_by: access.user.id, problem: text(input.problem, "当前问题", 2000), request: text(input.request, "需要支持", 2000), status: "open" }, accessToken, options);
}

import crypto from "node:crypto";
import { configuredAIProviders } from "../ai-provider.mjs";
import { buildReportDraft, reportDueAt, REPORT_TYPES } from "../reporting.mjs";
import { BackendError, assertWorkspaceAccess, readWorkspaceSnapshot, supabaseRequest } from "./supabase.mjs";

function uuid(value, label) {
  if (!/^[0-9a-f-]{36}$/i.test(String(value || ""))) throw new BackendError(`${label} 无效`, 400);
  return value;
}

export async function createWorkReportDraft(accessToken, workspaceId, type, options = {}) {
  if (!REPORT_TYPES.has(type)) throw new BackendError("报告类型无效", 400);
  const access = await assertWorkspaceAccess(accessToken, workspaceId, undefined, options);
  const snapshot = await readWorkspaceSnapshot(accessToken, workspaceId, options);
  const policy = (snapshot.report_policies || []).find((item) => item.report_type === type && item.enabled && (snapshot.report_policy_members || []).some((member) => member.policy_id === item.id && member.user_id === access.user.id));
  if (!policy) throw new BackendError("当前账号没有分配该报告策略", 403);
  const settings = snapshot.workspace_ai_settings?.[0] || {};
  const available = configuredAIProviders(options.env || process.env);
  const selected = available.find((item) => item.id === settings.provider_id) || available[0];
  const draft = await buildReportDraft({ snapshot, userId: access.user.id, type, providerId: selected?.id || "", model: settings.model || selected?.model || "", env: options.env || process.env, fetchImpl: options.fetchImpl || fetch });
  const row = {
    id: crypto.randomUUID(), workspace_id: workspaceId, policy_id: policy.id, user_id: access.user.id,
    report_type: type, period_start: draft.start, period_end: draft.end,
    due_at: reportDueAt(policy, draft.end), status: "draft", content: draft.content,
    evidence_refs: draft.evidence.map(({ type: evidenceType, id }) => ({ type: evidenceType, id })), generated_by: draft.generatedBy,
    updated_at: new Date().toISOString()
  };
  const result = await supabaseRequest("/rest/v1/work_reports?on_conflict=workspace_id,user_id,report_type,period_start,period_end", { method: "POST", token: accessToken, body: row, headers: { prefer: "resolution=merge-duplicates,return=representation" }, ...options });
  return result?.[0] || row;
}

export async function submitWorkReport(accessToken, workspaceId, reportId, content, options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, undefined, options);
  uuid(reportId, "报告 ID");
  const clean = String(content || "").trim().slice(0, 12000);
  if (!clean) throw new BackendError("报告内容不能为空", 400);
  const now = new Date();
  const query = new URLSearchParams({ id: `eq.${reportId}`, workspace_id: `eq.${workspaceId}`, user_id: `eq.${access.user.id}` });
  const current = await supabaseRequest(`/rest/v1/work_reports?${new URLSearchParams({ select: "due_at", ...Object.fromEntries(query) })}`, { token: accessToken, ...options });
  if (!current?.length) throw new BackendError("报告不存在或不属于当前账号", 404);
  const status = now > new Date(current[0].due_at) ? "late" : "submitted";
  const result = await supabaseRequest(`/rest/v1/work_reports?${query}`, { method: "PATCH", token: accessToken, body: { content: clean, status, submitted_at: now.toISOString(), updated_at: now.toISOString() }, headers: { prefer: "return=representation" }, ...options });
  return result?.[0];
}

export async function saveReportPolicy(accessToken, workspaceId, input, options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, ["owner", "admin"], options);
  const type = String(input.type || "");
  if (!REPORT_TYPES.has(type)) throw new BackendError("报告类型无效", 400);
  const visibility = input.visibility === "restricted" ? "restricted" : "workspace";
  const dueTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(input.dueTime || "")) ? input.dueTime : "11:00";
  const policy = {
    id: input.id && /^[0-9a-f-]{36}$/i.test(input.id) ? input.id : crypto.randomUUID(),
    workspace_id: workspaceId, name: String(input.name || "").trim().slice(0, 120), report_type: type,
    due_weekday: input.dueWeekday ? Number(input.dueWeekday) : null, due_time: dueTime,
    reminder_minutes: Math.max(0, Math.min(10080, Number(input.reminderMinutes ?? 60))),
    visibility, enabled: true, created_by: access.user.id, updated_at: new Date().toISOString()
  };
  if (!policy.name) throw new BackendError("策略名称不能为空", 400);
  const saved = await supabaseRequest("/rest/v1/report_policies?on_conflict=id", { method: "POST", token: accessToken, body: policy, headers: { prefer: "resolution=merge-duplicates,return=representation" }, ...options });
  const policyId = saved?.[0]?.id || policy.id;
  for (const table of ["report_policy_members", "report_policy_viewers"]) {
    await supabaseRequest(`/rest/v1/${table}?policy_id=eq.${policyId}`, { method: "DELETE", token: accessToken, ...options });
  }
  const memberIds = [...new Set((input.memberIds || []).map(String).filter((id) => /^[0-9a-f-]{36}$/i.test(id)))];
  const viewerIds = [...new Set((input.viewerIds || []).map(String).filter((id) => /^[0-9a-f-]{36}$/i.test(id)))];
  if (memberIds.length) await supabaseRequest("/rest/v1/report_policy_members", { method: "POST", token: accessToken, body: memberIds.map((userId) => ({ policy_id: policyId, user_id: userId })), ...options });
  if (visibility === "restricted" && viewerIds.length) await supabaseRequest("/rest/v1/report_policy_viewers", { method: "POST", token: accessToken, body: viewerIds.map((userId) => ({ policy_id: policyId, user_id: userId })), ...options });
  return saved?.[0] || policy;
}

export async function saveWorkspaceAISettings(accessToken, workspaceId, providerId, model, options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, ["owner", "admin"], options);
  const provider = configuredAIProviders(options.env || process.env).find((item) => item.id === providerId);
  if (!provider) throw new BackendError("所选 AI Provider 未在服务器配置", 400);
  const body = { workspace_id: workspaceId, provider_id: provider.id, model: String(model || provider.model).slice(0, 120), updated_by: access.user.id, updated_at: new Date().toISOString() };
  const rows = await supabaseRequest("/rest/v1/workspace_ai_settings?on_conflict=workspace_id", { method: "POST", token: accessToken, body, headers: { prefer: "resolution=merge-duplicates,return=representation" }, ...options });
  return rows?.[0] || body;
}

import {
  BackendError,
  assertWorkspaceAccess,
  supabaseRequest
} from "./supabase.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/i;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9][A-Za-z0-9:_-]{7,127}$/;
const COMPLETION_KEY = /^[A-Za-z0-9][A-Za-z0-9:_-]{7,191}$/;
const KNOWLEDGE_REF = /^kbref:[A-Za-z0-9_-]{22,128}$/;

function invalid(condition, message) {
  if (condition) throw new BackendError(message, 400);
}

function uuid(value, label) {
  invalid(!UUID.test(String(value || "")), `${label} 无效`);
  return value;
}

function runnerToken(value, label = "Runner token") {
  invalid(!TOKEN.test(String(value || "")), `${label} 无效`);
  return value;
}

function rpc(name, body, token = "", options = {}) {
  return supabaseRequest(`/rest/v1/rpc/${name}`, {
    method: "POST",
    token,
    body,
    ...options
  });
}

export function isOpaqueKnowledgeRef(value) {
  return KNOWLEDGE_REF.test(String(value || ""));
}

export async function registerWorkspaceRunner(accessToken, workspaceId, name, options = {}) {
  await assertWorkspaceAccess(accessToken, uuid(workspaceId, "Workspace ID"), ["owner", "admin"], options);
  const cleanName = String(name || "").trim().slice(0, 120);
  invalid(!cleanName, "Runner 名称不能为空");
  return rpc("register_workspace_runner", { p_workspace_id: workspaceId, p_name: cleanName }, accessToken, options);
}

export async function revokeWorkspaceRunner(accessToken, workspaceId, runnerId, options = {}) {
  await assertWorkspaceAccess(accessToken, uuid(workspaceId, "Workspace ID"), ["owner", "admin"], options);
  uuid(runnerId, "Runner ID");
  await rpc("revoke_workspace_runner", { p_workspace_id: workspaceId, p_runner_id: runnerId }, accessToken, options);
}

export async function enqueueRunnerJob(accessToken, workspaceId, input, options = {}) {
  await assertWorkspaceAccess(accessToken, uuid(workspaceId, "Workspace ID"), ["owner", "admin", "member"], options);
  const knowledgeRefs = [...new Set(Array.isArray(input?.knowledgeRefs) ? input.knowledgeRefs : [])];
  invalid(knowledgeRefs.length > 10 || knowledgeRefs.some((ref) => !isOpaqueKnowledgeRef(ref)), "知识引用无效");
  invalid(!IDEMPOTENCY_KEY.test(String(input?.idempotencyKey || "")), "幂等键无效");
  invalid(!["task_artifact", "content_draft"].includes(input?.action), "Runner 动作无效");
  const maxAttempts = Number(input?.maxAttempts ?? 3);
  invalid(!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10, "最大尝试次数无效");
  return rpc("enqueue_runner_job", {
    p_workspace_id: workspaceId,
    p_task_id: uuid(input?.taskId, "任务 ID"),
    p_action: input.action,
    p_idempotency_key: input.idempotencyKey,
    p_knowledge_refs: knowledgeRefs,
    p_max_attempts: maxAttempts
  }, accessToken, options);
}

export async function acceptAssistantRun(accessToken, workspaceId, runId, options = {}) {
  await assertWorkspaceAccess(accessToken, uuid(workspaceId, "Workspace ID"), ["owner", "admin", "member"], options);
  return rpc("accept_assistant_run", { p_workspace_id: workspaceId, p_run_id: uuid(runId, "Run ID") }, accessToken, options);
}

export function claimRunnerJob(token, leaseSeconds = 120, options = {}) {
  const seconds = Math.max(15, Math.min(900, Number(leaseSeconds) || 120));
  return rpc("claim_runner_job", { p_token: runnerToken(token), p_lease_seconds: seconds }, "", options);
}

export function renewRunnerJob(token, jobId, leaseToken, leaseSeconds = 120, options = {}) {
  const seconds = Math.max(15, Math.min(900, Number(leaseSeconds) || 120));
  return rpc("renew_runner_job", {
    p_token: runnerToken(token),
    p_job_id: uuid(jobId, "Runner job ID"),
    p_lease_token: runnerToken(leaseToken, "租约 token"),
    p_lease_seconds: seconds
  }, "", options);
}

export function completeRunnerJob(token, jobId, input, options = {}) {
  invalid(!COMPLETION_KEY.test(String(input?.completionKey || "")), "回传幂等键无效");
  invalid(!["proposed", "failed"].includes(input?.status), "回传状态无效");
  return rpc("complete_runner_job", {
    p_token: runnerToken(token),
    p_job_id: uuid(jobId, "Runner job ID"),
    p_lease_token: runnerToken(input?.leaseToken, "租约 token"),
    p_completion_key: input.completionKey,
    p_status: input.status,
    p_result: input.status === "proposed" ? input.result : {},
    p_error: input.status === "failed" ? String(input.error || "Runner 执行失败").slice(0, 3000) : ""
  }, "", options);
}

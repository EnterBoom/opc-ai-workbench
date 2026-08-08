import { mentionedMemberIds } from "../team-collaboration.mjs";

const ROLES = new Set(["owner", "admin", "member"]);
const SNAPSHOT_CACHE = new Map();
const SNAPSHOT_TTL_MS = 30000;
const WRITABLE_TABLES = new Set([
  "projects",
  "tasks",
  "task_metrics",
  "task_checklist",
  "task_dependencies",
  "comments",
  "knowledge_items",
  "work_events",
  "work_results",
  "departments",
  "project_members",
  "project_milestones",
  "project_risks",
  "project_decisions",
  "task_collaborators"
]);

export class BackendError extends Error {
  constructor(message, status = 500, details = "") {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.details = details;
  }
}

export function backendStatus(env = process.env) {
  const requestedMode = env.OPC_DATA_BACKEND || "json";
  const mode = ["json", "supabase"].includes(requestedMode) ? requestedMode : "invalid";
  const missing = [
    !env.NEXT_PUBLIC_SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL",
    !env.NEXT_PUBLIC_SUPABASE_ANON_KEY && "NEXT_PUBLIC_SUPABASE_ANON_KEY"
  ].filter(Boolean);
  const enabled = mode === "supabase" && missing.length === 0;
  return {
    mode,
    enabled,
    missing,
    message: enabled
      ? "Supabase 团队后端已启用"
      : mode === "invalid"
        ? `数据后端配置无效：${requestedMode}`
        : mode !== "supabase"
        ? "Supabase 未启用：当前使用本地 JSON 个人工作台"
        : `Supabase 未启用：缺少 ${missing.join("、")}`
  };
}

function assertUuid(value, label) {
  if (!/^[0-9a-f-]{36}$/i.test(String(value || ""))) throw new BackendError(`${label} 无效`, 400);
  return value;
}

export function requireSupabase(env = process.env) {
  const status = backendStatus(env);
  if (!status.enabled) throw new BackendError(status.message, 503);
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, ""),
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  };
}

function responseMessage(result, fallback) {
  return result?.msg || result?.message || result?.error_description || result?.error || fallback;
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function supabaseRequest(path, {
  method = "GET",
  token = "",
  body,
  headers = {},
  env = process.env,
  fetchImpl = fetch
} = {}) {
  const config = requireSupabase(env);
  if (method !== "GET") SNAPSHOT_CACHE.clear();
  const response = await fetchImpl(`${config.url}${path}`, {
    method,
    headers: {
      apikey: config.anonKey,
      authorization: `Bearer ${token || config.anonKey}`,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...headers
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const result = await parseResponse(response);
  if (!response.ok) {
    throw new BackendError(
      responseMessage(result, "Supabase 请求失败"),
      response.status,
      typeof result === "string" ? result : result?.details || ""
    );
  }
  return result;
}

export async function signUpWithEmail({ email, password, redirectTo = "", env, fetchImpl } = {}) {
  const suffix = redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : "";
  return supabaseRequest(`/auth/v1/signup${suffix}`, {
    method: "POST",
    body: { email, password },
    env,
    fetchImpl
  });
}

export async function signInWithPassword({ email, password, env, fetchImpl } = {}) {
  return supabaseRequest("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
    env,
    fetchImpl
  });
}

export async function verifyEmailToken({ tokenHash, type = "signup", env, fetchImpl } = {}) {
  return supabaseRequest("/auth/v1/verify", {
    method: "POST",
    body: { token_hash: tokenHash, type },
    env,
    fetchImpl
  });
}

export async function refreshAuthSession({ refreshToken, env, fetchImpl } = {}) {
  return supabaseRequest("/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    body: { refresh_token: refreshToken },
    env,
    fetchImpl
  });
}

export async function signOut({ accessToken, env, fetchImpl } = {}) {
  return supabaseRequest("/auth/v1/logout", {
    method: "POST",
    token: accessToken,
    env,
    fetchImpl
  });
}

export async function getAuthenticatedUser(accessToken, options = {}) {
  if (!accessToken) throw new BackendError("请先登录", 401);
  const user = await supabaseRequest("/auth/v1/user", { token: accessToken, ...options });
  if (!user?.id) throw new BackendError("登录状态无效", 401);
  return user;
}

export function roleCan(role, action) {
  if (!ROLES.has(role)) return false;
  if (["delete_workspace", "manage_owner"].includes(action)) return role === "owner";
  if (["manage_workspace", "manage_members", "invite"].includes(action)) {
    return role === "owner" || role === "admin";
  }
  return action === "read" || action === "write";
}

export async function assertWorkspaceAccess(accessToken, workspaceId, allowedRoles = [...ROLES], options = {}) {
  assertUuid(workspaceId, "Workspace ID");
  const user = await getAuthenticatedUser(accessToken, options);
  const query = new URLSearchParams({
    select: "role",
    workspace_id: `eq.${workspaceId}`,
    user_id: `eq.${user.id}`,
    limit: "1"
  });
  const rows = await supabaseRequest(`/rest/v1/workspace_members?${query}`, {
    token: accessToken,
    ...options
  });
  const role = rows?.[0]?.role;
  if (!role) throw new BackendError("无权访问该 Workspace", 403);
  if (!allowedRoles.includes(role)) throw new BackendError("当前角色无权执行此操作", 403);
  return { user, role, workspaceId };
}

export async function listTeamWorkspaces(accessToken, options = {}) {
  await getAuthenticatedUser(accessToken, options);
  const query = new URLSearchParams({
    select: "role,workspaces(id,name,kind,owner_id,created_at)",
    order: "created_at.desc"
  });
  return supabaseRequest(`/rest/v1/workspace_members?${query}`, {
    token: accessToken,
    ...options
  });
}

async function rpc(name, body, accessToken, options = {}) {
  return supabaseRequest(`/rest/v1/rpc/${name}`, {
    method: "POST",
    token: accessToken,
    body,
    ...options
  });
}

export async function createTeamWorkspace(accessToken, name, options = {}) {
  const cleanName = String(name || "").trim().slice(0, 120);
  if (!cleanName) throw new BackendError("团队 Workspace 名称不能为空", 400);
  await getAuthenticatedUser(accessToken, options);
  return rpc("create_team_workspace", { team_name: cleanName }, accessToken, options);
}

export async function createWorkspaceInvitation(accessToken, workspaceId, email, role = "member", options = {}) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) throw new BackendError("邀请邮箱无效", 400);
  if (!["admin", "member"].includes(role)) throw new BackendError("邀请角色只能是 admin 或 member", 400);
  await assertWorkspaceAccess(accessToken, workspaceId, ["owner", "admin"], options);
  return rpc("create_workspace_invitation", {
    target_workspace: workspaceId,
    target_email: cleanEmail,
    target_role: role
  }, accessToken, options);
}

export async function acceptWorkspaceInvitation(accessToken, token, options = {}) {
  const cleanToken = String(token || "").trim();
  if (!/^[A-Za-z0-9_-]{32,256}$/.test(cleanToken)) throw new BackendError("邀请令牌无效", 400);
  await getAuthenticatedUser(accessToken, options);
  return rpc("accept_workspace_invitation", { invitation_token: cleanToken }, accessToken, options);
}

export async function setWorkspaceMemberRole(accessToken, workspaceId, userId, role, options = {}) {
  if (!["admin", "member"].includes(role)) throw new BackendError("成员角色只能是 admin 或 member", 400);
  assertUuid(userId, "成员 ID");
  await assertWorkspaceAccess(accessToken, workspaceId, ["owner", "admin"], options);
  return rpc("set_workspace_member_role", {
    target_workspace: workspaceId,
    target_user: userId,
    target_role: role
  }, accessToken, options);
}

export async function removeWorkspaceMember(accessToken, workspaceId, userId, options = {}) {
  assertUuid(userId, "成员 ID");
  await assertWorkspaceAccess(accessToken, workspaceId, ["owner", "admin"], options);
  return rpc("remove_workspace_member", {
    target_workspace: workspaceId,
    target_user: userId
  }, accessToken, options);
}

export async function createFeishuBindingCode(accessToken, workspaceId, options = {}) {
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  return rpc("create_feishu_binding_code", { target_workspace: workspaceId }, accessToken, options);
}

function workspaceQuery(workspaceId, select = "*") {
  return new URLSearchParams({ select, workspace_id: `eq.${workspaceId}` });
}

export async function readWorkspaceSnapshot(accessToken, workspaceId, options = {}) {
  const cacheKey = `${workspaceId}:${String(accessToken).slice(0, 16)}:${options.allowedRoles?.join(",") || "all"}`;
  const cached = SNAPSHOT_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.at < SNAPSHOT_TTL_MS) return cached.value;
  const { allowedRoles = [...ROLES], ...requestOptions } = options;
  const access = await assertWorkspaceAccess(accessToken, workspaceId, allowedRoles, requestOptions);
  const tables = {
    workspace_members: "workspace_id,user_id,role,department_id,manager_id,position_title,created_at,profiles!workspace_members_user_id_fkey(email,display_name)",
    projects: "*",
    tasks: "*",
    task_metrics: "*",
    task_checklist: "*",
    task_dependencies: "*",
    comments: "*",
    notifications: "*",
    assistant_runs: "*",
    knowledge_items: "*",
    work_events: "*",
    work_results: "*",
    departments: "*",
    project_members: "*",
    project_milestones: "*",
    project_risks: "*",
    project_decisions: "*",
    task_collaborators: "*"
  };
  const entries = await Promise.all(Object.entries(tables).map(async ([table, select]) => {
    const query = table === "work_results" || table.startsWith("project_")
      ? new URLSearchParams({ select })
      : workspaceQuery(workspaceId, select);
    return [
      table,
      await supabaseRequest(`/rest/v1/${table}?${query}`, {
        token: accessToken,
        ...requestOptions
      })
    ];
  }));
  const [workspace] = await Promise.all([
    supabaseRequest(`/rest/v1/workspaces?${new URLSearchParams({ select: "*", id: `eq.${workspaceId}`, limit: "1" })}`, {
      token: accessToken,
      ...requestOptions
    })
  ]);
  const data = Object.fromEntries(entries);
  const projectIds = new Set((data.projects || []).map((project) => project.id));
  const taskIds = new Set((data.tasks || []).map((task) => task.id));
  data.project_members = (data.project_members || []).filter((item) => projectIds.has(item.project_id));
  data.project_milestones = (data.project_milestones || []).filter((item) => projectIds.has(item.project_id));
  data.project_risks = (data.project_risks || []).filter((item) => projectIds.has(item.project_id));
  data.project_decisions = (data.project_decisions || []).filter((item) => projectIds.has(item.project_id));
  data.work_results = (data.work_results || []).filter((item) => taskIds.has(item.work_item_id));
  const value = { workspace: workspace?.[0], workspaceId, role: access.role, userId: access.user.id, ...data };
  SNAPSHOT_CACHE.set(cacheKey, { at: Date.now(), value });
  if (SNAPSHOT_CACHE.size > 50) SNAPSHOT_CACHE.clear();
  return value;
}

export function readManagementWorkspaceSnapshot(accessToken, workspaceId, options = {}) {
  return readWorkspaceSnapshot(accessToken, workspaceId, { ...options, allowedRoles: ["owner", "admin"] });
}

export async function insertWorkspaceRow(accessToken, table, workspaceId, row, options = {}) {
  if (!WRITABLE_TABLES.has(table)) throw new BackendError("该数据表不允许通过团队适配器写入", 400);
  const access = await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  if (row?.workspace_id && row.workspace_id !== workspaceId) {
    throw new BackendError("拒绝跨 Workspace 写入", 403);
  }
  if (["projects", "tasks"].includes(table)) assertUuid(row?.id, `${table} ID`);
  const projectScoped = new Set(["project_members", "project_milestones", "project_risks", "project_decisions"]);
  if (table === "tasks" || projectScoped.has(table)) {
    if (row?.project_id) {
      assertUuid(row.project_id, "项目 ID");
      const project = await supabaseRequest(`/rest/v1/projects?${new URLSearchParams({ select: "id", id: `eq.${row.project_id}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`, {
        token: accessToken,
        ...options
      });
      if (!project?.length) throw new BackendError("任务所属项目不在当前 Workspace", 403);
    }
  }
  if (table === "work_results") {
    assertUuid(row?.work_item_id, "任务 ID");
    const task = await supabaseRequest(`/rest/v1/tasks?${new URLSearchParams({ select: "id", id: `eq.${row.work_item_id}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`, {
      token: accessToken,
      ...options
    });
    if (!task?.length) throw new BackendError("结果所属任务不在当前 Workspace", 403);
  }
  if (table === "task_collaborators") {
    assertUuid(row?.task_id, "任务 ID");
    const task = await supabaseRequest(`/rest/v1/tasks?${new URLSearchParams({ select: "id", id: `eq.${row.task_id}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`, {
      token: accessToken,
      ...options
    });
    if (!task?.length) throw new BackendError("协作任务不在当前 Workspace", 403);
  }
  const ownedRow = table === "comments"
    ? { ...row, author_id: access.user.id }
    : table === "knowledge_items"
      ? { ...row, owner_id: access.user.id }
      : table === "tasks"
        ? { ...row, created_by: access.user.id }
        : table === "work_results"
          ? { ...row, user_id: access.user.id }
      : row;
  const projectScopedBody = projectScoped.has(table) || table === "work_results" || table === "task_collaborators";
  const body = projectScopedBody ? ownedRow : { ...ownedRow, workspace_id: workspaceId };
  return supabaseRequest(`/rest/v1/${table}`, {
    method: "POST",
    token: accessToken,
    body,
    headers: { prefer: "return=representation" },
    ...options
  });
}

export async function updateWorkspaceRow(accessToken, table, workspaceId, id, patch, options = {}) {
  if (!WRITABLE_TABLES.has(table)) throw new BackendError("该数据表不允许通过团队适配器写入", 400);
  assertUuid(id, `${table} ID`);
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  if (patch?.workspace_id && patch.workspace_id !== workspaceId) {
    throw new BackendError("拒绝跨 Workspace 写入", 403);
  }
  const projectScopedUpdate = table === "work_results" || table.startsWith("project_");
  const query = new URLSearchParams(projectScopedUpdate ? { id: `eq.${id}` } : { id: `eq.${id}`, workspace_id: `eq.${workspaceId}` });
  return supabaseRequest(`/rest/v1/${table}?${query}`, {
    method: "PATCH",
    token: accessToken,
    body: projectScopedUpdate ? patch : { ...patch, workspace_id: workspaceId },
    headers: { prefer: "return=representation" },
    ...options
  });
}

export async function updateWorkspaceMemberOrg(accessToken, workspaceId, userId, patch, options = {}) {
  await assertWorkspaceAccess(accessToken, workspaceId, ["owner", "admin"], options);
  assertUuid(userId, "成员 ID");
  return supabaseRequest(`/rest/v1/rpc/update_workspace_member_org`, {
    method: "POST",
    token: accessToken,
    body: {
      target_workspace: workspaceId,
      target_user: userId,
      target_department: patch?.department_id || null,
      target_manager: patch?.manager_id || null,
      target_position_title: String(patch?.position_title || "").trim().slice(0, 120)
    },
    ...options
  });
}

export async function replaceTaskCollaborators(accessToken, workspaceId, taskId, userIds = [], options = {}) {
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  assertUuid(taskId, "任务 ID");
  const task = await supabaseRequest(`/rest/v1/tasks?${new URLSearchParams({ select: "id", id: `eq.${taskId}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`, {
    token: accessToken,
    ...options
  });
  if (!task?.length) throw new BackendError("任务不在当前 Workspace", 403);
  const cleanIds = [...new Set(userIds.filter(Boolean).map((id) => assertUuid(id, "协作人 ID")))];
  const members = await supabaseRequest(`/rest/v1/workspace_members?${workspaceQuery(workspaceId, "user_id")}`, {
    token: accessToken,
    ...options
  });
  const memberIds = new Set(members.map((item) => item.user_id));
  if (cleanIds.some((id) => !memberIds.has(id))) throw new BackendError("协作人必须是当前 Workspace 成员", 403);
  const existing = await supabaseRequest(`/rest/v1/task_collaborators?${new URLSearchParams({ select: "task_id,user_id", task_id: `eq.${taskId}`, workspace_id: `eq.${workspaceId}` })}`, {
    token: accessToken,
    ...options
  });
  const existingIds = new Set((existing || []).map((item) => item.user_id));
  const toAdd = cleanIds.filter((id) => !existingIds.has(id));
  const toRemove = [...existingIds].filter((id) => !cleanIds.includes(id));
  const results = [];
  for (const userId of toAdd) {
    results.push(await supabaseRequest(`/rest/v1/task_collaborators`, {
      method: "POST",
      token: accessToken,
      body: { workspace_id: workspaceId, task_id: taskId, user_id: userId },
      ...options
    }));
  }
  if (toRemove.length) {
    const removeQuery = new URLSearchParams({ task_id: `eq.${taskId}`, workspace_id: `eq.${workspaceId}`, user_id: `in.(${toRemove.join(",")})` });
    await supabaseRequest(`/rest/v1/task_collaborators?${removeQuery}`, {
      method: "DELETE",
      token: accessToken,
      ...options
    });
  }
  return { added: toAdd, removed: toRemove, results };
}

export async function createWorkspaceComment(accessToken, workspaceId, input, options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  const body = String(input?.body || "").trim().slice(0, 2000);
  if (!body) throw new BackendError("评论不能为空", 400);
  if (!["project", "task", "run"].includes(input?.targetType)) throw new BackendError("评论对象无效", 400);
  assertUuid(input?.targetId, "评论对象 ID");
  const members = await supabaseRequest(`/rest/v1/workspace_members?${workspaceQuery(workspaceId, "user_id,profiles!workspace_members_user_id_fkey(email,display_name)")}`, {
    token: accessToken,
    ...options
  });
  const normalizedMembers = (members || []).map((member) => {
    const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles || {};
    return {
      id: member.user_id,
      name: profile.display_name || profile.email?.split("@")[0] || ""
    };
  });
  return rpc("create_workspace_comment", {
    target_workspace: workspaceId,
    comment_target_type: input.targetType,
    comment_target_id: input.targetId,
    comment_body: body,
    mentioned_users: mentionedMemberIds(body, normalizedMembers, access.user.id)
  }, accessToken, options);
}

export async function markWorkspaceNotificationsRead(accessToken, workspaceId, ids = [], options = {}) {
  const access = await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  const selected = [...new Set(ids.filter(Boolean).map((id) => assertUuid(id, "通知 ID")))];
  const query = new URLSearchParams({
    workspace_id: `eq.${workspaceId}`,
    user_id: `eq.${access.user.id}`,
    ...(selected.length ? { id: `in.(${selected.join(",")})` } : {})
  });
  return supabaseRequest(`/rest/v1/notifications?${query}`, {
    method: "PATCH",
    token: accessToken,
    body: { read_at: new Date().toISOString() },
    headers: { prefer: "return=representation" },
    ...options
  });
}

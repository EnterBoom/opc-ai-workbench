import { mentionedMemberIds } from "../team-collaboration.mjs";
import { createHash, randomUUID } from "node:crypto";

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
  "task_collaborators",
]);

export class BackendError extends Error {
  constructor(message, status = 500, details = "", code = "") {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

export function backendStatus(env = process.env) {
  const requestedMode = env.OPC_DATA_BACKEND || "json";
  const mode = ["json", "supabase"].includes(requestedMode)
    ? requestedMode
    : "invalid";
  const missing = [
    !env.NEXT_PUBLIC_SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL",
    !env.NEXT_PUBLIC_SUPABASE_ANON_KEY && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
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
          : `Supabase 未启用：缺少 ${missing.join("、")}`,
  };
}

function assertUuid(value, label) {
  if (!/^[0-9a-f-]{36}$/i.test(String(value || "")))
    throw new BackendError(`${label} 无效`, 400);
  return value;
}

export function requireSupabase(env = process.env) {
  const status = backendStatus(env);
  if (!status.enabled) throw new BackendError(status.message, 503);
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, ""),
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

export function serviceRoleStatus(env = process.env) {
  return {
    enabled: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
    message: env.SUPABASE_SERVICE_ROLE_KEY
      ? "账号 provisioning 已启用"
      : "缺少 SUPABASE_SERVICE_ROLE_KEY，暂不能创建或绑定成员账号",
  };
}

export function selfSignupAllowed(env = process.env) {
  return String(env.OPC_ALLOW_SELF_SIGNUP || "").toLowerCase() === "true";
}

export async function listWorkspaceFeishuBindingStatus(
  accessToken,
  workspaceId,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    undefined,
    options,
  );
  const membership = await supabaseRequest(
    `/rest/v1/workspace_members?${new URLSearchParams({
      select: "business_role",
      workspace_id: `eq.${workspaceId}`,
      user_id: `eq.${access.user.id}`,
      active: "eq.true",
      limit: "1",
    })}`,
    { token: accessToken, ...options },
  );
  const canManage =
    ["owner", "admin"].includes(access.role) ||
    membership?.[0]?.business_role === "boss";
  if (!canManage) throw new BackendError("工作协同规则管理权限不足", 403);
  const rows = await serviceRequest(
    `/rest/v1/feishu_user_bindings?${new URLSearchParams({
      select: "user_id,chat_id,updated_at",
      workspace_id: `eq.${workspaceId}`,
    })}`,
    options,
  );
  return (rows || []).map((item) => ({
    userId: item.user_id,
    bound: Boolean(item.chat_id),
    updatedAt: item.updated_at || "",
  }));
}

export function assertSelfSignupAllowed(env = process.env) {
  if (!selfSignupAllowed(env)) {
    throw new BackendError(
      "账号由团队管理员统一创建，请联系管理员。",
      403,
      "",
      "SELF_SIGNUP_DISABLED",
    );
  }
}

function responseMessage(result, fallback) {
  return (
    result?.msg ||
    result?.message ||
    result?.error_description ||
    result?.error ||
    fallback
  );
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

async function serviceRequest(
  path,
  {
    method = "GET",
    body,
    headers = {},
    env = process.env,
    fetchImpl = fetch,
  } = {},
) {
  const config = requireSupabase(env);
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey)
    throw new BackendError(
      "服务端未配置 SUPABASE_SERVICE_ROLE_KEY",
      503,
      "",
      "SERVICE_ROLE_REQUIRED",
    );
  if (method !== "GET") SNAPSHOT_CACHE.clear();
  const response = await fetchImpl(`${config.url}${path}`, {
    method,
    headers: {
      apikey: serviceRoleKey,
      authorization: `Bearer ${serviceRoleKey}`,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await parseResponse(response);
  if (!response.ok) {
    throw new BackendError(
      responseMessage(result, "Supabase 服务端请求失败"),
      response.status,
      typeof result === "string" ? result : result?.details || "",
      "SUPABASE_ADMIN_REQUEST_FAILED",
    );
  }
  return result;
}

export async function supabaseRequest(
  path,
  {
    method = "GET",
    token = "",
    body,
    headers = {},
    env = process.env,
    fetchImpl = fetch,
  } = {},
) {
  const config = requireSupabase(env);
  if (method !== "GET") SNAPSHOT_CACHE.clear();
  const response = await fetchImpl(`${config.url}${path}`, {
    method,
    headers: {
      apikey: config.anonKey,
      authorization: `Bearer ${token || config.anonKey}`,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await parseResponse(response);
  if (!response.ok) {
    throw new BackendError(
      responseMessage(result, "Supabase 请求失败"),
      response.status,
      typeof result === "string" ? result : result?.details || "",
    );
  }
  return result;
}

export async function signUpWithEmail({
  email,
  password,
  redirectTo = "",
  env,
  fetchImpl,
} = {}) {
  const suffix = redirectTo
    ? `?redirect_to=${encodeURIComponent(redirectTo)}`
    : "";
  return supabaseRequest(`/auth/v1/signup${suffix}`, {
    method: "POST",
    body: { email, password },
    env,
    fetchImpl,
  });
}

export async function signInWithPassword({
  email,
  password,
  env,
  fetchImpl,
} = {}) {
  return supabaseRequest("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
    env,
    fetchImpl,
  });
}

export async function requestEmailOtp({
  email,
  redirectTo = "",
  env,
  fetchImpl,
} = {}) {
  return supabaseRequest("/auth/v1/otp", {
    method: "POST",
    body: {
      email,
      create_user: false,
      ...(redirectTo ? { options: { email_redirect_to: redirectTo } } : {}),
    },
    env,
    fetchImpl,
  });
}

export async function verifyEmailOtp({ email, token, env, fetchImpl } = {}) {
  return supabaseRequest("/auth/v1/verify", {
    method: "POST",
    body: { email, token, type: "email" },
    env,
    fetchImpl,
  });
}

export async function verifyEmailToken({
  tokenHash,
  type = "signup",
  env,
  fetchImpl,
} = {}) {
  return supabaseRequest("/auth/v1/verify", {
    method: "POST",
    body: { token_hash: tokenHash, type },
    env,
    fetchImpl,
  });
}

export async function refreshAuthSession({
  refreshToken,
  env,
  fetchImpl,
} = {}) {
  return supabaseRequest("/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    body: { refresh_token: refreshToken },
    env,
    fetchImpl,
  });
}

export async function signOut({ accessToken, env, fetchImpl } = {}) {
  return supabaseRequest("/auth/v1/logout", {
    method: "POST",
    token: accessToken,
    env,
    fetchImpl,
  });
}

export function mustChangePassword(user) {
  return user?.app_metadata?.must_change_password === true;
}

export async function getAuthenticatedUser(accessToken, options = {}) {
  if (!accessToken) throw new BackendError("请先登录", 401);
  const { allowPasswordChangeRequired = false, ...requestOptions } = options;
  const user = await supabaseRequest("/auth/v1/user", {
    token: accessToken,
    ...requestOptions,
  });
  if (!user?.id) throw new BackendError("登录状态无效", 401);
  if (!allowPasswordChangeRequired && mustChangePassword(user)) {
    throw new BackendError(
      "请先修改临时密码",
      428,
      "",
      "PASSWORD_CHANGE_REQUIRED",
    );
  }
  return user;
}

function cleanMemberInput(input = {}) {
  const email = String(input.email || "")
    .trim()
    .toLowerCase();
  const displayName = String(input.displayName || "")
    .trim()
    .slice(0, 80);
  const role = String(input.role || "member");
  if (!/^\S+@\S+\.\S+$/.test(email))
    throw new BackendError("成员邮箱无效", 400);
  if (!displayName) throw new BackendError("成员姓名不能为空", 400);
  if (!["admin", "member"].includes(role))
    throw new BackendError("成员角色只能是 admin 或 member", 400);
  return {
    email,
    displayName,
    role,
    departmentId: input.departmentId
      ? assertUuid(input.departmentId, "部门 ID")
      : null,
    managerId: input.managerId
      ? assertUuid(input.managerId, "直属负责人 ID")
      : null,
    positionTitle: String(input.positionTitle || "")
      .trim()
      .slice(0, 120),
  };
}

function temporaryPassword() {
  return `${crypto.randomUUID().replaceAll("-", "")}Aa1!`;
}

async function serviceRows(table, query, options = {}) {
  return serviceRequest(`/rest/v1/${table}?${query}`, options);
}

async function profileByEmail(email, options = {}) {
  const query = new URLSearchParams({
    select: "id,email,display_name",
    email: `eq.${email}`,
    limit: "1",
  });
  return (await serviceRows("profiles", query, options))?.[0] || null;
}

async function adminUser(userId, options = {}) {
  return serviceRequest(
    `/auth/v1/admin/users/${assertUuid(userId, "账号 ID")}`,
    options,
  );
}

async function personalWorkspaceFor(userId, options = {}) {
  const query = new URLSearchParams({
    select: "id,owner_id,kind",
    owner_id: `eq.${userId}`,
    kind: "eq.personal",
  });
  return (await serviceRows("workspaces", query, options))?.[0] || null;
}

async function workspaceMembership(workspaceId, userId, options = {}) {
  const query = new URLSearchParams({
    select: "workspace_id,user_id,role,department_id,manager_id,position_title",
    workspace_id: `eq.${workspaceId}`,
    user_id: `eq.${userId}`,
    limit: "1",
  });
  return (await serviceRows("workspace_members", query, options))?.[0] || null;
}

async function verifyGeneratedPersonalScope(userId, options = {}) {
  const profileQuery = new URLSearchParams({
    select: "id",
    id: `eq.${userId}`,
    limit: "1",
  });
  const profile = (await serviceRows("profiles", profileQuery, options))?.[0];
  const workspace = await personalWorkspaceFor(userId, options);
  if (!profile || !workspace)
    throw new BackendError(
      "注册触发器未完整创建 Profile 或个人工作台",
      500,
      "",
      "PERSONAL_SCOPE_INCOMPLETE",
    );
  const membership = await workspaceMembership(workspace.id, userId, options);
  if (membership?.role !== "owner")
    throw new BackendError(
      "注册触发器未完整创建个人工作台负责人关系",
      500,
      "",
      "PERSONAL_SCOPE_INCOMPLETE",
    );
  return workspace;
}

async function deleteServiceRows(table, query, options = {}) {
  return serviceRequest(`/rest/v1/${table}?${query}`, {
    method: "DELETE",
    ...options,
  });
}

async function compensateNewUser(
  { accessToken, workspaceId, userId, orgApplied },
  options = {},
) {
  const attempt = async (operation) => {
    try {
      await operation();
    } catch {}
  };
  if (orgApplied) {
    await attempt(() =>
      updateWorkspaceMemberOrg(
        accessToken,
        workspaceId,
        userId,
        {
          department_id: null,
          manager_id: null,
          position_title: "",
        },
        options,
      ),
    );
  }
  await attempt(() =>
    deleteServiceRows(
      "workspace_members",
      new URLSearchParams({
        workspace_id: `eq.${workspaceId}`,
        user_id: `eq.${userId}`,
      }),
      options,
    ),
  );
  await attempt(() =>
    deleteServiceRows(
      "workspaces",
      new URLSearchParams({ owner_id: `eq.${userId}`, kind: "eq.personal" }),
      options,
    ),
  );
  await attempt(() =>
    serviceRequest(`/auth/v1/admin/users/${userId}`, {
      method: "DELETE",
      ...options,
    }),
  );

  const profileQuery = new URLSearchParams({
    select: "id",
    id: `eq.${userId}`,
  });
  const workspaceQuery = new URLSearchParams({
    select: "id",
    owner_id: `eq.${userId}`,
  });
  const memberQuery = new URLSearchParams({
    select: "user_id",
    user_id: `eq.${userId}`,
  });
  const [profiles, workspaces, memberships] = await Promise.all([
    serviceRows("profiles", profileQuery, options),
    serviceRows("workspaces", workspaceQuery, options),
    serviceRows("workspace_members", memberQuery, options),
  ]);
  let authExists = false;
  try {
    authExists = Boolean(await adminUser(userId, options));
  } catch (error) {
    if (error.status !== 404) throw error;
  }
  if (
    authExists ||
    profiles?.length ||
    workspaces?.length ||
    memberships?.length
  ) {
    throw new BackendError(
      "账号创建失败且补偿未完整完成，请使用 operation 标记继续处理",
      500,
      userId,
      "PROVISION_COMPENSATION_FAILED",
    );
  }
}

export async function provisionWorkspaceMember(
  accessToken,
  workspaceId,
  input,
  options = {},
) {
  const clean = cleanMemberInput(input);
  await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    ["owner", "admin"],
    options,
  );
  if (!serviceRoleStatus(options.env || process.env).enabled) {
    throw new BackendError(
      "服务端未配置 SUPABASE_SERVICE_ROLE_KEY",
      503,
      "",
      "SERVICE_ROLE_REQUIRED",
    );
  }
  const workspaceQuery = new URLSearchParams({
    select: "id,kind",
    id: `eq.${workspaceId}`,
    kind: "eq.team",
    limit: "1",
  });
  const teamWorkspace = await supabaseRequest(
    `/rest/v1/workspaces?${workspaceQuery}`,
    { token: accessToken, ...options },
  );
  if (!teamWorkspace?.length)
    throw new BackendError("成员只能加入团队 Workspace", 400);

  let existingProfile = await profileByEmail(clean.email, options);
  if (existingProfile) {
    const existingAuth = await adminUser(existingProfile.id, options);
    const pending = existingAuth?.app_metadata?.opc_provisioning;
    if (pending?.state === "pending") {
      if (pending.workspace_id !== workspaceId) {
        throw new BackendError(
          "该账号正在另一个 Workspace 完成 provisioning",
          409,
          "",
          "PROVISION_IN_PROGRESS",
        );
      }
      await compensateNewUser(
        {
          accessToken,
          workspaceId: pending.workspace_id || workspaceId,
          userId: existingProfile.id,
          orgApplied: true,
        },
        options,
      );
      existingProfile = null;
    }
  }
  if (existingProfile) {
    const existingMembership = await workspaceMembership(
      workspaceId,
      existingProfile.id,
      options,
    );
    if (existingMembership)
      return {
        mode: "already_member",
        email: clean.email,
        member: existingMembership,
      };
    await verifyGeneratedPersonalScope(existingProfile.id, options);
    let membershipCreated = false;
    try {
      await supabaseRequest("/rest/v1/workspace_members", {
        method: "POST",
        token: accessToken,
        body: {
          workspace_id: workspaceId,
          user_id: existingProfile.id,
          role: clean.role,
        },
        headers: { prefer: "return=representation" },
        ...options,
      });
      membershipCreated = true;
      await updateWorkspaceMemberOrg(
        accessToken,
        workspaceId,
        existingProfile.id,
        {
          department_id: clean.departmentId,
          manager_id: clean.managerId,
          position_title: clean.positionTitle,
        },
        options,
      );
      return {
        mode: "attached",
        email: clean.email,
        member: await workspaceMembership(
          workspaceId,
          existingProfile.id,
          options,
        ),
      };
    } catch (error) {
      if (membershipCreated) {
        await deleteServiceRows(
          "workspace_members",
          new URLSearchParams({
            workspace_id: `eq.${workspaceId}`,
            user_id: `eq.${existingProfile.id}`,
          }),
          options,
        );
      }
      throw error;
    }
  }

  const operationId = crypto.randomUUID();
  const password = temporaryPassword();
  let userId = "";
  let orgApplied = false;
  try {
    const created = await serviceRequest("/auth/v1/admin/users", {
      method: "POST",
      body: {
        email: clean.email,
        password,
        email_confirm: true,
        user_metadata: { display_name: clean.displayName },
        app_metadata: {
          must_change_password: true,
          opc_provisioning: {
            operation_id: operationId,
            workspace_id: workspaceId,
            state: "pending",
          },
        },
      },
      ...options,
    });
    userId = assertUuid(created?.id, "新账号 ID");
    await verifyGeneratedPersonalScope(userId, options);
    await supabaseRequest("/rest/v1/workspace_members", {
      method: "POST",
      token: accessToken,
      body: { workspace_id: workspaceId, user_id: userId, role: clean.role },
      headers: { prefer: "return=representation" },
      ...options,
    });
    await updateWorkspaceMemberOrg(
      accessToken,
      workspaceId,
      userId,
      {
        department_id: clean.departmentId,
        manager_id: clean.managerId,
        position_title: clean.positionTitle,
      },
      options,
    );
    orgApplied = true;
    await serviceRequest(`/auth/v1/admin/users/${userId}`, {
      method: "PUT",
      body: {
        app_metadata: {
          ...(created.app_metadata || {}),
          must_change_password: true,
          opc_provisioning: {
            operation_id: operationId,
            workspace_id: workspaceId,
            state: "complete",
          },
        },
      },
      ...options,
    });
    return {
      mode: "created",
      email: clean.email,
      temporaryPassword: password,
      member: await workspaceMembership(workspaceId, userId, options),
    };
  } catch (error) {
    if (userId)
      await compensateNewUser(
        { accessToken, workspaceId, userId, orgApplied },
        options,
      );
    throw error;
  }
}

export async function changePasswordWithServiceRole(
  accessToken,
  password,
  options = {},
) {
  const nextPassword = String(password || "");
  if (nextPassword.length < 8) throw new BackendError("新密码至少 8 位", 400);
  const user = await getAuthenticatedUser(accessToken, {
    ...options,
    allowPasswordChangeRequired: true,
  });
  await serviceRequest(`/auth/v1/admin/users/${user.id}`, {
    method: "PUT",
    body: {
      password: nextPassword,
      app_metadata: {
        ...(user.app_metadata || {}),
        must_change_password: false,
      },
    },
    ...options,
  });
  return { id: user.id, email: user.email };
}

export function roleCan(role, action) {
  if (!ROLES.has(role)) return false;
  if (["delete_workspace", "manage_owner"].includes(action))
    return role === "owner";
  if (["manage_workspace", "manage_members", "invite"].includes(action)) {
    return role === "owner" || role === "admin";
  }
  return action === "read" || action === "write";
}

export async function assertWorkspaceAccess(
  accessToken,
  workspaceId,
  allowedRoles = [...ROLES],
  options = {},
) {
  assertUuid(workspaceId, "Workspace ID");
  const user = await getAuthenticatedUser(accessToken, options);
  const query = new URLSearchParams({
    select: "role",
    workspace_id: `eq.${workspaceId}`,
    user_id: `eq.${user.id}`,
    active: "eq.true",
    limit: "1",
  });
  const rows = await supabaseRequest(`/rest/v1/workspace_members?${query}`, {
    token: accessToken,
    ...options,
  });
  const role = rows?.[0]?.role;
  if (!role) throw new BackendError("无权访问该 Workspace", 403);
  if (!allowedRoles.includes(role))
    throw new BackendError("当前角色无权执行此操作", 403);
  return { user, role, workspaceId };
}

export async function listTeamWorkspaces(accessToken, options = {}) {
  const user = await getAuthenticatedUser(accessToken, options);
  const query = new URLSearchParams({
    select: "role,workspaces(id,name,kind,owner_id,created_at)",
    user_id: `eq.${user.id}`,
    order: "created_at.desc",
  });
  return supabaseRequest(`/rest/v1/workspace_members?${query}`, {
    token: accessToken,
    ...options,
  });
}

async function rpc(name, body, accessToken, options = {}) {
  return supabaseRequest(`/rest/v1/rpc/${name}`, {
    method: "POST",
    token: accessToken,
    body,
    ...options,
  });
}

export async function createTeamWorkspace(accessToken, name, options = {}) {
  const cleanName = String(name || "")
    .trim()
    .slice(0, 120);
  if (!cleanName) throw new BackendError("团队 Workspace 名称不能为空", 400);
  await getAuthenticatedUser(accessToken, options);
  return rpc(
    "create_team_workspace",
    { team_name: cleanName },
    accessToken,
    options,
  );
}

export async function createWorkspaceInvitation(
  accessToken,
  workspaceId,
  email,
  role = "member",
  options = {},
) {
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail))
    throw new BackendError("邀请邮箱无效", 400);
  if (!["admin", "member"].includes(role))
    throw new BackendError("邀请角色只能是 admin 或 member", 400);
  await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    ["owner", "admin"],
    options,
  );
  return rpc(
    "create_workspace_invitation",
    {
      target_workspace: workspaceId,
      target_email: cleanEmail,
      target_role: role,
    },
    accessToken,
    options,
  );
}

export async function acceptWorkspaceInvitation(
  accessToken,
  token,
  options = {},
) {
  const cleanToken = String(token || "").trim();
  if (!/^[A-Za-z0-9_-]{32,256}$/.test(cleanToken))
    throw new BackendError("邀请令牌无效", 400);
  await getAuthenticatedUser(accessToken, options);
  return rpc(
    "accept_workspace_invitation",
    { invitation_token: cleanToken },
    accessToken,
    options,
  );
}

export async function setWorkspaceMemberRole(
  accessToken,
  workspaceId,
  userId,
  role,
  options = {},
) {
  if (!["admin", "member"].includes(role))
    throw new BackendError("成员角色只能是 admin 或 member", 400);
  assertUuid(userId, "成员 ID");
  await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    ["owner", "admin"],
    options,
  );
  return rpc(
    "set_workspace_member_role",
    {
      target_workspace: workspaceId,
      target_user: userId,
      target_role: role,
    },
    accessToken,
    options,
  );
}

export async function removeWorkspaceMember(
  accessToken,
  workspaceId,
  userId,
  options = {},
) {
  assertUuid(userId, "成员 ID");
  await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    ["owner", "admin"],
    options,
  );
  return rpc(
    "remove_workspace_member",
    {
      target_workspace: workspaceId,
      target_user: userId,
    },
    accessToken,
    options,
  );
}

export async function createFeishuBindingCode(
  accessToken,
  workspaceId,
  options = {},
) {
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  return rpc(
    "create_feishu_binding_code",
    { target_workspace: workspaceId },
    accessToken,
    options,
  );
}

function workspaceQuery(workspaceId, select = "*") {
  return new URLSearchParams({ select, workspace_id: `eq.${workspaceId}` });
}

function protectMemberDirectory(rows, access, fullMemberDirectory = false) {
  if (fullMemberDirectory || ["owner", "admin"].includes(access.role))
    return rows;
  return (rows || []).map((member) => {
    if (member.user_id === access.user.id) return member;
    const profiles = Array.isArray(member.profiles)
      ? member.profiles.map((profile) => ({
          display_name: profile?.display_name,
        }))
      : { display_name: member.profiles?.display_name };
    return {
      workspace_id: member.workspace_id,
      user_id: member.user_id,
      department_id: member.department_id,
      position_title: member.position_title,
      profiles,
    };
  });
}

export async function readWorkspaceSnapshot(
  accessToken,
  workspaceId,
  options = {},
) {
  const tokenFingerprint = createHash("sha256")
    .update(String(accessToken))
    .digest("hex");
  const cacheKey = `${workspaceId}:${tokenFingerprint}:${options.allowedRoles?.join(",") || "all"}:${options.fullMemberDirectory ? "full" : "safe"}`;
  const cached = SNAPSHOT_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.at < SNAPSHOT_TTL_MS) return cached.value;
  const {
    allowedRoles = [...ROLES],
    fullMemberDirectory = false,
    ...requestOptions
  } = options;
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    allowedRoles,
    requestOptions,
  );
  const tables = {
    workspace_members:
      "workspace_id,user_id,role,business_role,department_id,manager_id,position_title,active,created_at,profiles!workspace_members_user_id_fkey(email,display_name)",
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
    task_collaborators: "*",
    work_records: "*",
    project_modules: "*",
    report_policies: "*",
    report_policy_members: "*",
    report_policy_viewers: "*",
    work_reports: "*",
    workspace_ai_settings: "*",
    delivery_cohorts: "*",
    delivery_groups: "*",
    delivery_learners: "*",
    delivery_day_plans: "*",
    delivery_day_plan_publications: "*",
    delivery_progress: "*",
    delivery_exceptions: "*",
    delivery_exception_events: "*",
  };
  const entries = await Promise.all(
    Object.entries(tables).map(async ([table, select]) => {
      const unscoped = new Set([
        "work_results",
        "report_policy_members",
        "report_policy_viewers",
        "delivery_groups",
        "delivery_learners",
        "delivery_day_plans",
        "delivery_day_plan_publications",
        "delivery_progress",
        "delivery_exceptions",
        "delivery_exception_events",
      ]);
      const query =
        unscoped.has(table) || table.startsWith("project_")
          ? new URLSearchParams({ select })
          : workspaceQuery(workspaceId, select);
      return [
        table,
        await supabaseRequest(`/rest/v1/${table}?${query}`, {
          token: accessToken,
          ...requestOptions,
        }),
      ];
    }),
  );
  const [workspace] = await Promise.all([
    supabaseRequest(
      `/rest/v1/workspaces?${new URLSearchParams({ select: "*", id: `eq.${workspaceId}`, limit: "1" })}`,
      {
        token: accessToken,
        ...requestOptions,
      },
    ),
  ]);
  const data = Object.fromEntries(entries);
  const ownMembership = (data.workspace_members || []).find(
    (member) => member.user_id === access.user.id,
  );
  const managementScope = {
    businessRole: ownMembership?.business_role || "employee",
    directReportIds: (data.workspace_members || [])
      .filter(
        (member) =>
          member.manager_id === access.user.id && member.active !== false,
      )
      .map((member) => member.user_id),
  };
  const projectIds = new Set(
    (data.projects || []).map((project) => project.id),
  );
  const taskIds = new Set((data.tasks || []).map((task) => task.id));
  data.project_members = (data.project_members || []).filter((item) =>
    projectIds.has(item.project_id),
  );
  data.project_milestones = (data.project_milestones || []).filter((item) =>
    projectIds.has(item.project_id),
  );
  data.project_risks = (data.project_risks || []).filter((item) =>
    projectIds.has(item.project_id),
  );
  data.project_decisions = (data.project_decisions || []).filter((item) =>
    projectIds.has(item.project_id),
  );
  data.work_results = (data.work_results || []).filter((item) =>
    taskIds.has(item.work_item_id),
  );
  data.project_modules = (data.project_modules || []).filter((item) =>
    projectIds.has(item.project_id),
  );
  const policyIds = new Set(
    (data.report_policies || []).map((item) => item.id),
  );
  data.report_policy_members = (data.report_policy_members || []).filter(
    (item) => policyIds.has(item.policy_id),
  );
  data.report_policy_viewers = (data.report_policy_viewers || []).filter(
    (item) => policyIds.has(item.policy_id),
  );
  const cohortIds = new Set(
    (data.delivery_cohorts || [])
      .filter((item) => projectIds.has(item.project_id))
      .map((item) => item.id),
  );
  data.delivery_cohorts = (data.delivery_cohorts || []).filter((item) =>
    cohortIds.has(item.id),
  );
  const groupIds = new Set(
    (data.delivery_groups || [])
      .filter((item) => cohortIds.has(item.cohort_id))
      .map((item) => item.id),
  );
  data.delivery_groups = (data.delivery_groups || []).filter((item) =>
    groupIds.has(item.id),
  );
  const learnerIds = new Set(
    (data.delivery_learners || [])
      .filter((item) => groupIds.has(item.group_id))
      .map((item) => item.id),
  );
  data.delivery_learners = (data.delivery_learners || []).filter((item) =>
    learnerIds.has(item.id),
  );
  const dayPlanIds = new Set(
    (data.delivery_day_plans || [])
      .filter((item) => cohortIds.has(item.cohort_id))
      .map((item) => item.id),
  );
  data.delivery_day_plans = (data.delivery_day_plans || []).filter((item) =>
    dayPlanIds.has(item.id),
  );
  data.delivery_day_plan_publications = (
    data.delivery_day_plan_publications || []
  ).filter((item) => dayPlanIds.has(item.day_plan_id));
  data.delivery_progress = (data.delivery_progress || []).filter(
    (item) =>
      learnerIds.has(item.learner_id) && dayPlanIds.has(item.day_plan_id),
  );
  const exceptionIds = new Set(
    (data.delivery_exceptions || [])
      .filter((item) => groupIds.has(item.group_id))
      .map((item) => item.id),
  );
  data.delivery_exceptions = (data.delivery_exceptions || []).filter((item) =>
    exceptionIds.has(item.id),
  );
  data.delivery_exception_events = (
    data.delivery_exception_events || []
  ).filter((item) => exceptionIds.has(item.exception_id));
  data.workspace_members = protectMemberDirectory(
    data.workspace_members,
    access,
    fullMemberDirectory,
  );
  const value = {
    workspace: workspace?.[0],
    workspaceId,
    role: access.role,
    userId: access.user.id,
    managementScope,
    ...data,
  };
  SNAPSHOT_CACHE.set(cacheKey, { at: Date.now(), value });
  if (SNAPSHOT_CACHE.size > 50) SNAPSHOT_CACHE.clear();
  return value;
}

export async function readManagementWorkspaceSnapshot(
  accessToken,
  workspaceId,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    [...ROLES],
    options,
  );
  if (!["owner", "admin"].includes(access.role)) {
    const [membership, reports] = await Promise.all([
      supabaseRequest(
        `/rest/v1/workspace_members?${new URLSearchParams({ select: "business_role", workspace_id: `eq.${workspaceId}`, user_id: `eq.${access.user.id}`, active: "eq.true", limit: "1" })}`,
        { token: accessToken, ...options },
      ),
      supabaseRequest(
        `/rest/v1/workspace_members?${new URLSearchParams({ select: "user_id,manager_id", workspace_id: `eq.${workspaceId}`, manager_id: `eq.${access.user.id}`, active: "eq.true", limit: "1" })}`,
        { token: accessToken, ...options },
      ),
    ]);
    const managesDirectReports = reports?.some(
      (member) => member.manager_id === access.user.id,
    );
    if (membership?.[0]?.business_role !== "boss" && !managesDirectReports) {
      throw new BackendError("当前角色无权查看管理驾驶舱", 403);
    }
  }
  return readWorkspaceSnapshot(accessToken, workspaceId, {
    ...options,
    allowedRoles: [...ROLES],
    fullMemberDirectory: true,
  });
}

export async function setWorkspaceBusinessRole(
  accessToken,
  workspaceId,
  userId,
  businessRole,
  options = {},
) {
  assertUuid(userId, "成员 ID");
  if (!["employee", "boss"].includes(businessRole))
    throw new BackendError("业务身份无效", 400);
  await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    ["owner", "admin"],
    options,
  );
  return rpc(
    "set_workspace_business_role",
    {
      target_workspace: workspaceId,
      target_user: userId,
      target_business_role: businessRole,
    },
    accessToken,
    options,
  );
}

export async function saveRoutineDuty(
  accessToken,
  workspaceId,
  input,
  options = {},
) {
  assertUuid(input?.userId, "成员 ID");
  const taskId = input?.taskId ? assertUuid(input.taskId, "日常职责 ID") : null;
  const title = String(input?.title || "")
    .trim()
    .slice(0, 180);
  if (!title) throw new BackendError("日常职责名称不能为空", 400);
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  return rpc(
    "save_routine_duty",
    {
      target_workspace: workspaceId,
      target_task: taskId,
      target_user: input.userId,
      duty_title: title,
      duty_summary: String(input?.summary || "")
        .trim()
        .slice(0, 3000),
    },
    accessToken,
    options,
  );
}

export async function createGrowthRun(
  accessToken,
  workspaceId,
  growth,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    [...ROLES],
    options,
  );
  const body = {
    id: randomUUID(),
    workspace_id: workspaceId,
    task_id: null,
    run_type: "growth",
    subject_user_id: access.user.id,
    status: "completed",
    summary: String(growth?.suggestion || "继续基于真实工作结果推进。")
      .trim()
      .slice(0, 2000),
    artifact: growth || {},
    completed_at: new Date().toISOString(),
  };
  const rows = await serviceRequest("/rest/v1/assistant_runs", {
    method: "POST",
    body,
    headers: { prefer: "return=representation" },
    ...options,
  });
  return rows?.[0] || body;
}

export async function insertWorkspaceRow(
  accessToken,
  table,
  workspaceId,
  row,
  options = {},
) {
  const onConflict = /^[a-z_]+$/.test(String(options.onConflict || ""))
    ? String(options.onConflict)
    : "";
  if (!WRITABLE_TABLES.has(table))
    throw new BackendError("该数据表不允许通过团队适配器写入", 400);
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    [...ROLES],
    options,
  );
  if (row?.workspace_id && row.workspace_id !== workspaceId) {
    throw new BackendError("拒绝跨 Workspace 写入", 403);
  }
  if (["projects", "tasks"].includes(table)) assertUuid(row?.id, `${table} ID`);
  const projectScoped = new Set([
    "project_members",
    "project_milestones",
    "project_risks",
    "project_decisions",
  ]);
  if (table === "tasks" || projectScoped.has(table)) {
    if (row?.project_id) {
      assertUuid(row.project_id, "项目 ID");
      const project = await supabaseRequest(
        `/rest/v1/projects?${new URLSearchParams({ select: "id", id: `eq.${row.project_id}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`,
        {
          token: accessToken,
          ...options,
        },
      );
      if (!project?.length)
        throw new BackendError("任务所属项目不在当前 Workspace", 403);
    }
  }
  if (table === "work_results") {
    assertUuid(row?.work_item_id, "任务 ID");
    const task = await supabaseRequest(
      `/rest/v1/tasks?${new URLSearchParams({ select: "id", id: `eq.${row.work_item_id}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`,
      {
        token: accessToken,
        ...options,
      },
    );
    if (!task?.length)
      throw new BackendError("结果所属任务不在当前 Workspace", 403);
  }
  if (table === "task_collaborators") {
    assertUuid(row?.task_id, "任务 ID");
    const task = await supabaseRequest(
      `/rest/v1/tasks?${new URLSearchParams({ select: "id", id: `eq.${row.task_id}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`,
      {
        token: accessToken,
        ...options,
      },
    );
    if (!task?.length)
      throw new BackendError("协作任务不在当前 Workspace", 403);
  }
  const ownedRow =
    table === "comments"
      ? { ...row, author_id: access.user.id }
      : table === "knowledge_items"
        ? { ...row, owner_id: access.user.id }
        : table === "tasks"
          ? { ...row, created_by: access.user.id }
          : table === "work_results"
            ? { ...row, user_id: access.user.id }
            : row;
  const projectScopedBody =
    projectScoped.has(table) ||
    table === "work_results" ||
    table === "task_collaborators";
  const body = projectScopedBody
    ? ownedRow
    : { ...ownedRow, workspace_id: workspaceId };
  return supabaseRequest(
    `/rest/v1/${table}${onConflict ? `?on_conflict=${onConflict}` : ""}`,
    {
    method: "POST",
    token: accessToken,
    body,
    headers: {
      prefer: onConflict
        ? "resolution=ignore-duplicates,return=representation"
        : "return=representation",
    },
    ...options,
    },
  );
}

export async function updateWorkspaceRow(
  accessToken,
  table,
  workspaceId,
  id,
  patch,
  options = {},
) {
  if (!WRITABLE_TABLES.has(table))
    throw new BackendError("该数据表不允许通过团队适配器写入", 400);
  assertUuid(id, `${table} ID`);
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  if (patch?.workspace_id && patch.workspace_id !== workspaceId) {
    throw new BackendError("拒绝跨 Workspace 写入", 403);
  }
  const projectScopedUpdate =
    table === "work_results" || table.startsWith("project_");
  const query = new URLSearchParams(
    projectScopedUpdate
      ? { id: `eq.${id}` }
      : { id: `eq.${id}`, workspace_id: `eq.${workspaceId}` },
  );
  return supabaseRequest(`/rest/v1/${table}?${query}`, {
    method: "PATCH",
    token: accessToken,
    body: projectScopedUpdate ? patch : { ...patch, workspace_id: workspaceId },
    headers: { prefer: "return=representation" },
    ...options,
  });
}

export async function updateTaskDetails(
  accessToken,
  workspaceId,
  taskId,
  input,
  options = {},
) {
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  assertUuid(taskId, "任务 ID");
  const collaboratorIds = [
    ...new Set(
      (input?.collaboratorIds || [])
        .filter(Boolean)
        .map((id) => assertUuid(id, "协作人 ID")),
    ),
  ];
  const title = String(input?.title || "")
    .trim()
    .slice(0, 180);
  if (title.length < 2) throw new BackendError("任务标题至少需要 2 个字", 400);
  return rpc(
    "update_task_details",
    {
      target_workspace: workspaceId,
      target_task: taskId,
      task_input: {
        title,
        summary: String(input?.summary || "").trim().slice(0, 3000),
        workType: String(input?.workType || ""),
        projectId: String(input?.projectId || ""),
        assigneeId: String(input?.assigneeId || ""),
        waitingOnUserId: String(input?.waitingOnUserId || ""),
        priority: String(input?.priority || "normal"),
        status: String(input?.status || "planned"),
        blocker: String(input?.blocker || "").trim().slice(0, 600),
      },
      collaborator_users: collaboratorIds,
    },
    accessToken,
    options,
  );
}

export async function updateWorkspaceMemberOrg(
  accessToken,
  workspaceId,
  userId,
  patch,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    ["owner", "admin"],
    options,
  );
  assertUuid(userId, "成员 ID");
  if (access.role === "admin") {
    const rows = await supabaseRequest(
      `/rest/v1/workspace_members?${new URLSearchParams({ select: "role", workspace_id: `eq.${workspaceId}`, user_id: `eq.${userId}`, limit: "1" })}`,
      {
        token: accessToken,
        ...options,
      },
    );
    if (rows?.[0]?.role === "owner")
      throw new BackendError("管理员不能修改 Workspace 负责人", 403);
  }
  return supabaseRequest(`/rest/v1/rpc/update_workspace_member_org`, {
    method: "POST",
    token: accessToken,
    body: {
      target_workspace: workspaceId,
      target_user: userId,
      target_department: patch?.department_id || null,
      target_manager: patch?.manager_id || null,
      target_position_title: String(patch?.position_title || "")
        .trim()
        .slice(0, 120),
    },
    ...options,
  });
}

export async function replaceTaskCollaborators(
  accessToken,
  workspaceId,
  taskId,
  userIds = [],
  options = {},
) {
  await assertWorkspaceAccess(accessToken, workspaceId, [...ROLES], options);
  assertUuid(taskId, "任务 ID");
  const task = await supabaseRequest(
    `/rest/v1/tasks?${new URLSearchParams({ select: "id", id: `eq.${taskId}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`,
    {
      token: accessToken,
      ...options,
    },
  );
  if (!task?.length) throw new BackendError("任务不在当前 Workspace", 403);
  const cleanIds = [
    ...new Set(
      userIds.filter(Boolean).map((id) => assertUuid(id, "协作人 ID")),
    ),
  ];
  const members = await supabaseRequest(
    `/rest/v1/workspace_members?${workspaceQuery(workspaceId, "user_id")}`,
    {
      token: accessToken,
      ...options,
    },
  );
  const memberIds = new Set(members.map((item) => item.user_id));
  if (cleanIds.some((id) => !memberIds.has(id)))
    throw new BackendError("协作人必须是当前 Workspace 成员", 403);
  const existing = await supabaseRequest(
    `/rest/v1/task_collaborators?${new URLSearchParams({ select: "task_id,user_id", task_id: `eq.${taskId}`, workspace_id: `eq.${workspaceId}` })}`,
    {
      token: accessToken,
      ...options,
    },
  );
  const existingIds = new Set((existing || []).map((item) => item.user_id));
  const toAdd = cleanIds.filter((id) => !existingIds.has(id));
  const toRemove = [...existingIds].filter((id) => !cleanIds.includes(id));
  const results = [];
  for (const userId of toAdd) {
    results.push(
      await supabaseRequest(`/rest/v1/task_collaborators`, {
        method: "POST",
        token: accessToken,
        body: { workspace_id: workspaceId, task_id: taskId, user_id: userId },
        ...options,
      }),
    );
  }
  if (toRemove.length) {
    const removeQuery = new URLSearchParams({
      task_id: `eq.${taskId}`,
      workspace_id: `eq.${workspaceId}`,
      user_id: `in.(${toRemove.join(",")})`,
    });
    await supabaseRequest(`/rest/v1/task_collaborators?${removeQuery}`, {
      method: "DELETE",
      token: accessToken,
      ...options,
    });
  }
  return { added: toAdd, removed: toRemove, results };
}

export async function createWorkspaceComment(
  accessToken,
  workspaceId,
  input,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    [...ROLES],
    options,
  );
  const body = String(input?.body || "")
    .trim()
    .slice(0, 2000);
  if (!body) throw new BackendError("评论不能为空", 400);
  if (!["project", "task", "run"].includes(input?.targetType))
    throw new BackendError("评论对象无效", 400);
  assertUuid(input?.targetId, "评论对象 ID");
  const members = await supabaseRequest(
    `/rest/v1/workspace_members?${workspaceQuery(workspaceId, "user_id,profiles!workspace_members_user_id_fkey(email,display_name)")}`,
    {
      token: accessToken,
      ...options,
    },
  );
  const normalizedMembers = (members || []).map((member) => {
    const profile = Array.isArray(member.profiles)
      ? member.profiles[0]
      : member.profiles || {};
    return {
      id: member.user_id,
      name: profile.display_name || profile.email?.split("@")[0] || "",
    };
  });
  return rpc(
    "create_workspace_comment",
    {
      target_workspace: workspaceId,
      comment_target_type: input.targetType,
      comment_target_id: input.targetId,
      comment_body: body,
      mentioned_users: mentionedMemberIds(
        body,
        normalizedMembers,
        access.user.id,
      ),
    },
    accessToken,
    options,
  );
}

export async function markWorkspaceNotificationsRead(
  accessToken,
  workspaceId,
  ids = [],
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    [...ROLES],
    options,
  );
  const selected = [
    ...new Set(ids.filter(Boolean).map((id) => assertUuid(id, "通知 ID"))),
  ];
  const query = new URLSearchParams({
    workspace_id: `eq.${workspaceId}`,
    user_id: `eq.${access.user.id}`,
    ...(selected.length ? { id: `in.(${selected.join(",")})` } : {}),
  });
  return supabaseRequest(`/rest/v1/notifications?${query}`, {
    method: "PATCH",
    token: accessToken,
    body: { read_at: new Date().toISOString() },
    headers: { prefer: "return=representation" },
    ...options,
  });
}

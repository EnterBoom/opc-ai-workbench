import crypto from "node:crypto";
import * as Lark from "@larksuiteoapi/node-sdk";

const UUID = /^[0-9a-f-]{36}$/i;

function config(env = process.env) {
  const missing = ["FEISHU_APP_ID", "FEISHU_APP_SECRET", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"].filter((key) => !env[key]);
  if (missing.length) throw new Error(`缺少 ${missing.join("、")}`);
  return { base: env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, ""), key: env.SUPABASE_SERVICE_ROLE_KEY };
}

async function service(path, { method = "GET", body, prefer = "", env = process.env, fetchImpl = fetch } = {}) {
  const { base, key } = config(env);
  const response = await fetchImpl(`${base}${path}`, {
    method,
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(prefer ? { prefer } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const text = await response.text();
  let result = null;
  try { result = text ? JSON.parse(text) : null; } catch { result = text; }
  if (!response.ok) throw new Error(result?.message || result?.msg || result?.error || `Supabase 请求失败：${response.status}`);
  return result;
}

export function createFeishuClient(env = process.env) {
  config(env);
  return new Lark.Client({
    appId: env.FEISHU_APP_ID,
    appSecret: env.FEISHU_APP_SECRET,
    appType: Lark.AppType.SelfBuild,
    domain: Lark.Domain.Feishu
  });
}

async function collectPages(call) {
  const rows = [];
  let pageToken = "";
  do {
    const result = await call(pageToken);
    if (result.code) throw new Error(result.msg || `飞书通讯录请求失败：${result.code}`);
    rows.push(...(result.data?.items || []));
    pageToken = result.data?.has_more ? result.data?.page_token || "" : "";
  } while (pageToken);
  return rows;
}

export async function readFeishuDirectory(client) {
  const departments = await collectPages((pageToken) => client.contact.v3.department.children({
    path: { department_id: "0" },
    params: { department_id_type: "open_department_id", user_id_type: "user_id", fetch_child: true, page_size: 50, ...(pageToken ? { page_token: pageToken } : {}) }
  }));
  const users = new Map();
  for (const departmentId of ["0", ...departments.map((item) => item.open_department_id).filter(Boolean)]) {
    const rows = await collectPages((pageToken) => client.contact.v3.user.findByDepartment({
      params: { department_id: departmentId, department_id_type: "open_department_id", user_id_type: "user_id", page_size: 50, ...(pageToken ? { page_token: pageToken } : {}) }
    }));
    for (const user of rows) users.set(user.user_id || user.open_id, user);
  }
  return { departments, users: [...users.values()] };
}

function activeFeishuUser(user) {
  return !user.status?.is_resigned && !user.status?.is_exited && !user.status?.is_frozen;
}

function internalFeishuEmail(feishuUserId) {
  const id = crypto.createHash("sha256").update(String(feishuUserId)).digest("hex").slice(0, 24);
  return `feishu-${id}@accounts.zhufeng.invalid`;
}

export async function syncFeishuDirectory({ workspaceId, client = createFeishuClient(), env = process.env, fetchImpl = fetch } = {}) {
  if (!UUID.test(String(workspaceId || ""))) throw new Error("飞书同步 Workspace ID 无效");
  const { departments, users } = await readFeishuDirectory(client);
  const existingDepartments = await service(`/rest/v1/departments?${new URLSearchParams({ select: "id,feishu_department_id", workspace_id: `eq.${workspaceId}` })}`, { env, fetchImpl });
  const departmentIds = new Map((existingDepartments || []).filter((item) => item.feishu_department_id).map((item) => [item.feishu_department_id, item.id]));
  for (const department of departments) {
    const externalId = department.open_department_id || department.department_id;
    if (!externalId) continue;
    const row = {
      id: departmentIds.get(externalId) || crypto.randomUUID(),
      workspace_id: workspaceId,
      name: String(department.name || "未命名部门").slice(0, 120),
      feishu_department_id: externalId,
      source: "feishu",
      synced_at: new Date().toISOString()
    };
    const saved = await service(`/rest/v1/departments?on_conflict=workspace_id,feishu_department_id`, { method: "POST", body: row, prefer: "resolution=merge-duplicates,return=representation", env, fetchImpl });
    departmentIds.set(externalId, saved?.[0]?.id || row.id);
  }
  const [existingDirectory, bindings, existingMembers] = await Promise.all([
    service(`/rest/v1/feishu_directory_users?${new URLSearchParams({ select: "feishu_user_id,user_id,open_id", workspace_id: `eq.${workspaceId}` })}`, { env, fetchImpl }),
    service(`/rest/v1/feishu_user_bindings?${new URLSearchParams({ select: "user_id,open_id", workspace_id: `eq.${workspaceId}` })}`, { env, fetchImpl }),
    service(`/rest/v1/workspace_members?${new URLSearchParams({ select: "user_id,role", workspace_id: `eq.${workspaceId}` })}`, { env, fetchImpl })
  ]);
  const existingUsers = new Map((existingDirectory || []).map((item) => [item.feishu_user_id, item]));
  const boundUsers = new Map((bindings || []).map((item) => [item.open_id, item.user_id]));
  const memberRoles = new Map((existingMembers || []).map((item) => [item.user_id, item.role]));
  const seen = new Set();
  const now = new Date().toISOString();
  for (const user of users) {
    const feishuUserId = user.user_id || user.open_id;
    if (!feishuUserId) continue;
    seen.add(feishuUserId);
    const mappedUserId = existingUsers.get(feishuUserId)?.user_id || boundUsers.get(user.open_id) || null;
    const row = {
      workspace_id: workspaceId,
      feishu_user_id: feishuUserId,
      union_id: user.union_id || "",
      open_id: user.open_id || "",
      user_id: mappedUserId,
      display_name: String(user.name || "飞书成员").slice(0, 80),
      mobile: user.mobile || "",
      email: (user.enterprise_email || user.email || "").toLowerCase(),
      department_ids: user.department_ids || [],
      leader_feishu_user_id: user.leader_user_id || "",
      position_title: String(user.job_title || user.positions?.find((item) => item.is_major)?.position_name || "").slice(0, 120),
      active: activeFeishuUser(user),
      synced_at: now
    };
    await service(`/rest/v1/feishu_directory_users?on_conflict=workspace_id,feishu_user_id`, { method: "POST", body: row, prefer: "resolution=merge-duplicates,return=minimal", env, fetchImpl });
    if (row.active && !row.user_id) {
      row.user_id = (await provisionDirectoryMember(row, { workspaceId, env, fetchImpl })).userId;
    }
  }
  const stale = (existingDirectory || []).filter((item) => !seen.has(item.feishu_user_id));
  for (const item of stale) {
    await service(`/rest/v1/feishu_directory_users?${new URLSearchParams({ workspace_id: `eq.${workspaceId}`, feishu_user_id: `eq.${item.feishu_user_id}` })}`, { method: "PATCH", body: { active: false, synced_at: now }, env, fetchImpl });
    if (item.user_id) await service(`/rest/v1/workspace_members?${new URLSearchParams({ workspace_id: `eq.${workspaceId}`, user_id: `eq.${item.user_id}` })}`, { method: "PATCH", body: { active: false }, env, fetchImpl });
  }
  const refreshed = await service(`/rest/v1/feishu_directory_users?${new URLSearchParams({ select: "feishu_user_id,user_id,department_ids,leader_feishu_user_id,position_title,active", workspace_id: `eq.${workspaceId}` })}`, { env, fetchImpl });
  const userIdsByFeishu = new Map((refreshed || []).filter((item) => item.user_id).map((item) => [item.feishu_user_id, item.user_id]));
  for (const item of refreshed || []) {
    if (!item.user_id) continue;
    const primaryDepartment = (item.department_ids || []).find((id) => departmentIds.has(id));
    await service(`/rest/v1/workspace_members?on_conflict=workspace_id,user_id`, {
      method: "POST",
      body: {
        workspace_id: workspaceId,
        user_id: item.user_id,
        role: memberRoles.get(item.user_id) || "member",
        department_id: primaryDepartment ? departmentIds.get(primaryDepartment) : null,
        manager_id: userIdsByFeishu.get(item.leader_feishu_user_id) || null,
        position_title: item.position_title || "",
        active: item.active,
        source: "feishu"
      },
      prefer: "resolution=merge-duplicates,return=minimal",
      env,
      fetchImpl
    });
  }
  const dailyPolicies = await service(`/rest/v1/report_policies?${new URLSearchParams({ select: "id,name", workspace_id: `eq.${workspaceId}`, report_type: "eq.daily_plan", enabled: "eq.true", order: "created_at.asc" })}`, { env, fetchImpl });
  const defaultPolicy = (dailyPolicies || []).find((item) => item.name === "默认今日计划（11:00）") || dailyPolicies?.[0];
  if (defaultPolicy) {
    const assignments = await service(`/rest/v1/report_policy_members?${new URLSearchParams({ select: "policy_id,user_id", policy_id: `in.(${dailyPolicies.map((item) => item.id).join(",")})` })}`, { env, fetchImpl });
    const assigned = new Set((assignments || []).map((item) => item.user_id));
    const missing = (refreshed || []).filter((item) => item.active && item.user_id && !assigned.has(item.user_id));
    if (missing.length) await service("/rest/v1/report_policy_members?on_conflict=policy_id,user_id", { method: "POST", body: missing.map((item) => ({ policy_id: defaultPolicy.id, user_id: item.user_id })), prefer: "resolution=ignore-duplicates,return=minimal", env, fetchImpl });
  }
  return { departments: departments.length, users: users.length, mapped: (refreshed || []).filter((item) => item.user_id).length, active: users.filter(activeFeishuUser).length };
}

async function createAuthUser(directory, { env, fetchImpl }) {
  const password = crypto.randomBytes(32).toString("base64url");
  const email = directory.email || internalFeishuEmail(directory.feishu_user_id);
  const body = {
    password,
    email,
    email_confirm: true,
    phone_confirm: Boolean(directory.mobile),
    user_metadata: { display_name: directory.display_name },
    app_metadata: { must_change_password: false, feishu_user_id: directory.feishu_user_id }
  };
  if (directory.mobile) body.phone = directory.mobile;
  const user = await service("/auth/v1/admin/users", { method: "POST", body, env, fetchImpl });
  return { user, password };
}

async function provisionDirectoryMember(directory, { workspaceId, env, fetchImpl }) {
  const authUsers = await service("/auth/v1/admin/users?page=1&per_page=1000", { env, fetchImpl });
  const existing = (authUsers?.users || []).find((user) =>
    (directory.email && user.email?.toLowerCase() === directory.email.toLowerCase()) ||
    (directory.mobile && user.phone === directory.mobile)
  );
  const created = existing ? null : await createAuthUser(directory, { env, fetchImpl });
  const userId = existing?.id || created?.user?.id;
  if (!UUID.test(String(userId || ""))) throw new Error("自动创建 Work OS 账号失败");
  try {
    await service("/rest/v1/workspace_members?on_conflict=workspace_id,user_id", {
      method: "POST",
      body: { workspace_id: workspaceId, user_id: userId, role: "member", active: true, source: "feishu", position_title: directory.position_title || "" },
      prefer: "resolution=merge-duplicates,return=minimal", env, fetchImpl
    });
    await service(`/rest/v1/feishu_directory_users?${new URLSearchParams({ workspace_id: `eq.${workspaceId}`, feishu_user_id: `eq.${directory.feishu_user_id}` })}`, { method: "PATCH", body: { user_id: userId }, env, fetchImpl });
  } catch (error) {
    if (created) await service(`/auth/v1/admin/users/${userId}`, { method: "DELETE", env, fetchImpl }).catch(() => undefined);
    throw error;
  }
  return { userId, created: Boolean(created) };
}

export async function ensureFeishuMember({ workspaceId, openId, chatId = "", env = process.env, fetchImpl = fetch } = {}) {
  const rows = await service(`/rest/v1/feishu_directory_users?${new URLSearchParams({ select: "*", workspace_id: `eq.${workspaceId}`, open_id: `eq.${openId}`, limit: "1" })}`, { env, fetchImpl });
  const directory = rows?.[0];
  if (!directory || !directory.active) throw new Error("你的飞书账号不在当前试点通讯录范围内");
  let userId = directory.user_id;
  let createdUser = false;
  if (!userId) {
    const provisioned = await provisionDirectoryMember(directory, { workspaceId, env, fetchImpl });
    userId = provisioned.userId;
    createdUser = provisioned.created;
  }
  await service(`/rest/v1/workspace_members?${new URLSearchParams({ workspace_id: `eq.${workspaceId}`, user_id: `eq.${userId}` })}`, { method: "PATCH", body: { active: true, source: "feishu" }, env, fetchImpl });
  if (chatId) {
    await service("/rest/v1/feishu_user_bindings?on_conflict=user_id", {
      method: "POST",
      body: { workspace_id: workspaceId, user_id: userId, open_id: openId, chat_id: chatId, updated_at: new Date().toISOString() },
      prefer: "resolution=merge-duplicates,return=minimal",
      env,
      fetchImpl
    });
  }
  return { user_id: userId, workspace_id: workspaceId, open_id: openId, chat_id: chatId, display_name: directory.display_name, created: createdUser };
}

export async function findDirectoryWorkspace(openId, { env = process.env, fetchImpl = fetch } = {}) {
  const rows = await service(`/rest/v1/feishu_directory_users?${new URLSearchParams({ select: "workspace_id", open_id: `eq.${openId}`, active: "eq.true", limit: "2" })}`, { env, fetchImpl });
  if (rows?.length !== 1) throw new Error(rows?.length ? "该飞书账号对应多个 Workspace，请由管理员指定" : "该飞书账号不在已同步的试点范围内");
  return rows[0].workspace_id;
}

export async function createSupabaseSessionForFeishu({ openId, env = process.env, fetchImpl = fetch } = {}) {
  const rows = await service(`/rest/v1/feishu_directory_users?${new URLSearchParams({ select: "workspace_id,user_id,feishu_user_id,active", open_id: `eq.${openId}`, limit: "1" })}`, { env, fetchImpl });
  const directory = rows?.[0];
  if (!directory?.active || !directory.user_id) throw new Error("飞书账号尚未完成 Work OS 成员绑定");
  const password = crypto.randomBytes(32).toString("base64url");
  const authUser = await service(`/auth/v1/admin/users/${directory.user_id}`, { env, fetchImpl });
  const authEmail = authUser?.email || internalFeishuEmail(directory.feishu_user_id);
  await service(`/auth/v1/admin/users/${directory.user_id}`, { method: "PUT", body: { email: authEmail, email_confirm: true, password, app_metadata: { ...(authUser?.app_metadata || {}), must_change_password: false, feishu_user_id: directory.feishu_user_id } }, env, fetchImpl });
  const { base } = config(env);
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) throw new Error("缺少 NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const response = await fetchImpl(`${base}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: key, "content-type": "application/json" }, body: JSON.stringify({ email: authEmail, password }) });
  const result = await response.json();
  if (!response.ok || !result?.access_token) throw new Error(result?.msg || result?.message || "Supabase 会话建立失败");
  return result;
}

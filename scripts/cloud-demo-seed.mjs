import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { shiftDateKey, workspaceDateKey } from "../lib/workspace-time.mjs";

const supabaseUrl = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "");
const ack = String(process.env.OPC_DEMO_ACK || "");

if (!supabaseUrl) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
if (!serviceRoleKey) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY. Keep this secret local; never commit it.");
if (ack !== "I_UNDERSTAND_THIS_CREATES_CLOUD_DEMO_DATA") {
  throw new Error("Set OPC_DEMO_ACK=I_UNDERSTAND_THIS_CREATES_CLOUD_DEMO_DATA before running the cloud seeder.");
}

const runId = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14).toLowerCase();
const today = workspaceDateKey(new Date(), "Asia/Shanghai");
const tomorrow = shiftDateKey(today, 1);
const nextWeek = shiftDateKey(today, 7);

function randomPassword() {
  return `${crypto.randomBytes(12).toString("base64url")}Aa1!`;
}

function headers(extra = {}) {
  return {
    apikey: serviceRoleKey,
    authorization: `Bearer ${serviceRoleKey}`,
    "content-type": "application/json",
    ...extra
  };
}

async function request(endpoint, { method = "GET", body, prefer = "" } = {}) {
  const response = await fetch(`${supabaseUrl}${endpoint}`, {
    method,
    headers: headers(prefer ? { prefer } : {}),
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const text = await response.text();
  let result = null;
  if (text) {
    try { result = JSON.parse(text); } catch { result = text; }
  }
  if (!response.ok) {
    const details = typeof result === "string" ? result : result?.msg || result?.message || result?.error_description || JSON.stringify(result);
    throw new Error(`${method} ${endpoint} failed (${response.status}): ${details}`);
  }
  return result;
}

async function insert(table, rows) {
  const isArray = Array.isArray(rows);
  const payload = isArray ? rows : [rows];
  const keys = [...new Set(payload.flatMap((row) => Object.keys(row)))];
  const defaults = table === "tasks" ? { blocker: "" } : {};
  const normalized = payload.map((row) => Object.fromEntries(keys.map((key) => [key, row[key] ?? defaults[key] ?? null])));
  return request(`/rest/v1/${table}`, {
    method: "POST",
    body: isArray ? normalized : normalized[0],
    prefer: "return=representation"
  });
}

const accountBlueprints = [
  { key: "owner", displayName: "演示·负责人", systemRole: "owner", positionTitle: "公司负责人", department: "management", manager: null },
  { key: "contentLead", displayName: "演示·内容主管", systemRole: "admin", positionTitle: "内容运营负责人", department: "content", manager: "owner" },
  { key: "contentOps", displayName: "演示·内容运营", systemRole: "member", positionTitle: "内容运营", department: "content", manager: "contentLead" },
  { key: "designLead", displayName: "演示·设计主管", systemRole: "member", positionTitle: "设计负责人", department: "design", manager: "owner" },
  { key: "privateOps", displayName: "演示·私域运营", systemRole: "member", positionTitle: "私域运营", department: "private", manager: "owner" },
  { key: "deliveryOps", displayName: "演示·交付运营", systemRole: "member", positionTitle: "交付运营", department: "delivery", manager: "owner" }
];

const state = {
  runId,
  createdAt: new Date().toISOString(),
  supabaseUrl,
  workspaceId: "",
  accounts: []
};

async function persistState(suffix = "") {
  await mkdir(path.join(process.cwd(), "tmp"), { recursive: true });
  const file = path.join(process.cwd(), "tmp", `opc-cloud-demo-${runId}${suffix}.json`);
  await writeFile(file, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  return file;
}

try {
  for (const blueprint of accountBlueprints) {
    const email = `opc-demo-${blueprint.key.toLowerCase()}-${runId}@example.com`;
    const password = randomPassword();
    const user = await request("/auth/v1/admin/users", {
      method: "POST",
      body: {
        email,
        password,
        email_confirm: true,
        user_metadata: {
          display_name: blueprint.displayName,
          opc_demo: true,
          opc_demo_run_id: runId,
          opc_demo_key: blueprint.key
        }
      }
    });
    state.accounts.push({ ...blueprint, id: user.id, email, password });
  }

  const byKey = Object.fromEntries(state.accounts.map((account) => [account.key, account]));
  const workspaceId = crypto.randomUUID();
  state.workspaceId = workspaceId;

  await insert("workspaces", {
    id: workspaceId,
    name: `[DEMO] OPC 多人协作验收 ${runId}`,
    owner_id: byKey.owner.id,
    kind: "team"
  });

  const departments = {
    management: { id: crypto.randomUUID(), name: "管理", leaderId: byKey.owner.id },
    content: { id: crypto.randomUUID(), name: "内容运营", leaderId: byKey.contentLead.id },
    design: { id: crypto.randomUUID(), name: "设计", leaderId: byKey.designLead.id },
    private: { id: crypto.randomUUID(), name: "私域运营", leaderId: byKey.privateOps.id },
    delivery: { id: crypto.randomUUID(), name: "交付", leaderId: byKey.deliveryOps.id }
  };

  await insert("departments", Object.values(departments).map((department) => ({
    id: department.id,
    workspace_id: workspaceId,
    name: department.name,
    leader_id: department.leaderId
  })));

  await insert("workspace_members", state.accounts.map((account) => ({
    workspace_id: workspaceId,
    user_id: account.id,
    role: account.systemRole,
    department_id: departments[account.department].id,
    manager_id: account.manager ? byKey[account.manager].id : null,
    position_title: account.positionTitle
  })));

  const projectId = crypto.randomUUID();
  await insert("projects", {
    id: projectId,
    workspace_id: workspaceId,
    name: "V2.2 多人协作验收项目",
    goal: "验证负责人、主责、协作、等待、通知、结果和管理视角能在真实多账号云端环境中闭环。",
    workflow: "operations",
    status: "active",
    owner_id: byKey.contentLead.id,
    current_stage: "多人云端验收",
    next_action: "完成跨账号协作测试",
    start_date: today,
    deadline: nextWeek
  });

  await insert("project_members", [
    ["owner", "sponsor"],
    ["contentLead", "project_owner"],
    ["contentOps", "content"],
    ["designLead", "design"],
    ["privateOps", "private"],
    ["deliveryOps", "delivery"]
  ].map(([key, projectRole]) => ({
    project_id: projectId,
    user_id: byKey[key].id,
    project_role: projectRole
  })));

  const taskIds = {
    content: crypto.randomUUID(),
    design: crypto.randomUUID(),
    private: crypto.randomUUID(),
    delivery: crypto.randomUUID(),
    routine: crypto.randomUUID(),
    adhoc: crypto.randomUUID(),
    future: crypto.randomUUID()
  };

  await insert("tasks", [
    {
      id: taskIds.content,
      workspace_id: workspaceId,
      project_id: projectId,
      title: "整理 8 月内容选题清单",
      summary: "内容运营主责，设计负责人协作。用于验证主责与协作工作池分离。",
      kind: "general",
      work_type: "project",
      status: "in_progress",
      priority: "high",
      assignee_id: byKey.contentOps.id,
      waiting_on_user_id: null,
      planned_date: today,
      start_date: today,
      end_date: tomorrow,
      created_by: byKey.contentLead.id
    },
    {
      id: taskIds.design,
      workspace_id: workspaceId,
      project_id: projectId,
      title: "完成主视觉初稿",
      summary: "设计负责人主责，目前等待内容运营确认核心文案。",
      kind: "general",
      work_type: "project",
      status: "waiting",
      priority: "high",
      blocker: "等待内容运营确认核心文案",
      assignee_id: byKey.designLead.id,
      waiting_on_user_id: byKey.contentOps.id,
      planned_date: today,
      start_date: today,
      end_date: tomorrow,
      created_by: byKey.contentLead.id
    },
    {
      id: taskIds.private,
      workspace_id: workspaceId,
      project_id: projectId,
      title: "整理私域承接话术",
      summary: "私域运营主责，内容主管协作。",
      kind: "general",
      work_type: "project",
      status: "planned",
      priority: "normal",
      assignee_id: byKey.privateOps.id,
      waiting_on_user_id: null,
      planned_date: today,
      start_date: today,
      end_date: tomorrow,
      created_by: byKey.owner.id
    },
    {
      id: taskIds.delivery,
      workspace_id: workspaceId,
      project_id: projectId,
      title: "确认交付准备清单",
      summary: "交付运营主责，当前等待公司负责人确认资源。",
      kind: "general",
      work_type: "project",
      status: "waiting",
      priority: "normal",
      blocker: "等待负责人确认资源",
      assignee_id: byKey.deliveryOps.id,
      waiting_on_user_id: byKey.owner.id,
      planned_date: today,
      start_date: today,
      end_date: tomorrow,
      created_by: byKey.contentLead.id
    },
    {
      id: taskIds.routine,
      workspace_id: workspaceId,
      project_id: null,
      title: "回复合作方消息",
      summary: "非项目日常工作，用于验证 routine 工作不依赖 Project。",
      kind: "general",
      work_type: "routine",
      status: "planned",
      priority: "normal",
      assignee_id: byKey.contentOps.id,
      planned_date: today,
      created_by: byKey.contentOps.id
    },
    {
      id: taskIds.adhoc,
      workspace_id: workspaceId,
      project_id: null,
      title: "临时审核直播海报",
      summary: "负责人主责，设计负责人协作，用于验证 adhoc Today 工作。",
      kind: "general",
      work_type: "adhoc",
      status: "planned",
      priority: "high",
      assignee_id: byKey.owner.id,
      planned_date: today,
      created_by: byKey.owner.id
    },
    {
      id: taskIds.future,
      workspace_id: workspaceId,
      project_id: projectId,
      title: "下周复盘素材整理",
      summary: "项目任务但没有 planned_date，必须不出现在 Today。",
      kind: "general",
      work_type: "project",
      status: "planned",
      priority: "low",
      assignee_id: byKey.contentOps.id,
      planned_date: null,
      start_date: tomorrow,
      end_date: nextWeek,
      created_by: byKey.contentLead.id
    }
  ]);

  await insert("task_collaborators", [
    { workspace_id: workspaceId, task_id: taskIds.content, user_id: byKey.designLead.id },
    { workspace_id: workspaceId, task_id: taskIds.private, user_id: byKey.contentLead.id },
    { workspace_id: workspaceId, task_id: taskIds.adhoc, user_id: byKey.designLead.id }
  ]);

  state.projectId = projectId;
  state.taskIds = taskIds;
  state.departments = Object.fromEntries(Object.entries(departments).map(([key, value]) => [key, { id: value.id, name: value.name }]));
  const file = await persistState();

  console.log("\nCloud multiplayer demo created successfully.\n");
  console.log(`Run ID: ${runId}`);
  console.log(`Workspace: ${state.workspaceId}`);
  console.log(`Credentials file: ${file}\n`);
  console.table(state.accounts.map(({ key, displayName, systemRole, email, password }) => ({ key, displayName, systemRole, email, password })));
  console.log("\nDo not commit the tmp credentials file. Use scripts/cloud-demo-cleanup.mjs after acceptance.\n");
} catch (error) {
  const partialFile = await persistState("-partial");
  console.error(`Seeder failed. Partial state written to ${partialFile}`);
  throw error;
}

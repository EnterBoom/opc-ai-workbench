import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

function dataDir() {
  return process.env.OPC_WORKSPACES_DIR || path.join(process.cwd(), "data", "workspaces");
}

export function isSafeWorkspaceId(id) {
  return /^[a-z0-9][a-z0-9-]{0,63}$/.test(String(id || ""));
}

export function assertWorkspaceId(id) {
  if (!isSafeWorkspaceId(id)) throw new Error("workspace ID 无效");
  return id;
}

function workspaceDir(id) {
  return path.join(dataDir(), assertWorkspaceId(id));
}

function workspaceFile(id) {
  return path.join(workspaceDir(id), "workspace.json");
}

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function ensureDataDir() {
  await ensureDir(dataDir());
}

async function readJson(filePath) {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw);
}

async function writeJson(filePath, data) {
  const temporary = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(temporary, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(temporary, filePath);
}

export function createId() {
  return crypto.randomUUID().slice(0, 8);
}

export async function listWorkspaceIds() {
  await ensureDataDir();
  const names = await fs.readdir(dataDir());
  const ids = [];
  for (const name of names) {
    const stat = await fs.stat(path.join(dataDir(), name));
    if (stat.isDirectory()) ids.push(name);
  }
  return ids;
}

export async function listWorkspaces({ includeArchived = false, accountType = "personal" } = {}) {
  const ids = await listWorkspaceIds();
  const results = [];
  for (const id of ids) {
    try {
      const bundle = await getWorkspaceBundle(id);
      const matchesType = !accountType || bundle.workspace.accountType === accountType;
      if (matchesType && (includeArchived || !bundle.workspace.archivedAt)) results.push(bundle.workspace);
    } catch {
      // Ignore malformed folders in this minimal MVP.
    }
  }
  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function renameWorkspace(id, name) {
  const bundle = await getWorkspaceBundle(id);
  const nextName = String(name || "").trim().slice(0, 80);
  if (!nextName) throw new Error("工作台名称不能为空");
  bundle.workspace.name = nextName;
  await saveWorkspaceBundle(id, bundle);
  return bundle.workspace;
}

export async function setWorkspaceArchived(id, archived) {
  const bundle = await getWorkspaceBundle(id);
  bundle.workspace.archivedAt = archived ? new Date().toISOString() : "";
  await saveWorkspaceBundle(id, bundle);
  return bundle.workspace;
}

export async function deleteWorkspace(id, confirmation) {
  const bundle = await getWorkspaceBundle(id);
  if (String(confirmation || "").trim() !== bundle.workspace.name) {
    throw new Error("输入的工作台名称不匹配");
  }
  await fs.rm(workspaceDir(id), { recursive: true, force: false });
  return bundle.workspace;
}

export async function createWorkspaceBundle({
  name,
  role,
  industry,
  primaryGoal,
  accountType = "personal"
}) {
  await ensureDataDir();
  const id = createId();
  const now = new Date().toISOString();
  const bundle = {
    workspace: {
      id,
      name,
      role,
      industry,
      primaryGoal,
      accountType: accountType === "demo" ? "demo" : "personal",
      targetTask: "",
      level: "L1",
      onboarding: { status: "new", distilledOnce: false },
      createdAt: now,
      updatedAt: now
    },
    knowledgeItems: [
      {
        id: createId(),
        module: "user_profile",
        title: "当前身份",
        content: role,
        source: "create_form",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "你最希望别人如何介绍你？",
        createdAt: now,
        updatedAt: now
      },
      {
        id: createId(),
        module: "user_profile",
        title: "所属行业",
        content: industry,
        source: "create_form",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "你主要服务哪一类人？",
        createdAt: now,
        updatedAt: now
      },
      {
        id: createId(),
        module: "workflows",
        title: "AI 当前目标",
        content: primaryGoal,
        source: "create_form",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "你想先让 AI 帮你完成哪类任务？",
        createdAt: now,
        updatedAt: now
      }
    ],
    gaps: [],
    conversations: [],
    exportPackages: [],
    pendingDraftItemIds: [],
    startProject: {
      name: "",
      goal: "",
      currentStage: "",
      expectedOutput: "",
      blocker: "",
      deadline: ""
    },
    taskProposals: []
  };

  await ensureDir(workspaceDir(id));
  await writeJson(workspaceFile(id), bundle);
  return bundle;
}

export async function getWorkspaceBundle(id) {
  const bundle = await readJson(workspaceFile(id));
  bundle.workspace.accountType ||= "personal";
  bundle.workspace.onboarding ||= { status: "new", distilledOnce: false };
  bundle.startProject ||= {
    name: "",
    goal: "",
    currentStage: "",
    expectedOutput: "",
    blocker: "",
    deadline: ""
  };
  bundle.taskProposals ||= [];
  bundle.pendingDraftItemIds ||= [];
  return bundle;
}

export async function saveWorkspaceBundle(id, bundle) {
  bundle.workspace.updatedAt = new Date().toISOString();
  await ensureDir(workspaceDir(id));
  await writeJson(workspaceFile(id), bundle);
}

export async function updateWorkspace(id, patch) {
  const bundle = await getWorkspaceBundle(id);
  bundle.workspace = {
    ...bundle.workspace,
    ...patch,
    updatedAt: new Date().toISOString()
  };
  await saveWorkspaceBundle(id, bundle);
  return bundle;
}

export function calculateOnboardingCoverage(bundle) {
  const items = bundle.knowledgeItems || [];
  const has = (module, title) =>
    items.some(
      (item) =>
        item.module === module &&
        (!title || item.title.includes(title)) &&
        String(item.content || "").trim()
    );
  const likes = items.filter(
    (item) => item.module === "style" && item.title.includes("喜欢") && !item.title.includes("不喜欢")
  ).length;
  const project = bundle.startProject || {};
  const signals = [
    Boolean(bundle.workspace?.name && bundle.workspace?.role && bundle.workspace?.industry),
    Boolean(bundle.workspace?.primaryGoal && bundle.workspace?.targetTask),
    has("user_profile", "服务对象"),
    has("user_profile", "不希望被误解"),
    has("cases"),
    has("products"),
    likes >= 2,
    has("style", "不喜欢"),
    has("workflows"),
    Boolean(project.name && project.goal && project.currentStage && project.expectedOutput && project.deadline)
  ];
  const missingLabels = [
    "身份信息",
    "主要目标与目标任务",
    "服务对象",
    "不希望被误解的边界",
    "代表案例",
    "产品或服务",
    "两条喜欢的表达",
    "一条不喜欢的表达",
    "工作流程",
    "完整起始项目"
  ].filter((_, index) => !signals[index]);
  return {
    percent: signals.filter(Boolean).length * 10,
    missingCount: missingLabels.length,
    missingLabels,
    nextMissing: missingLabels[0] || ""
  };
}

export async function updateKnowledgeItem(id, itemId, action, content = "") {
  const bundle = await getWorkspaceBundle(id);
  const item = bundle.knowledgeItems.find((entry) => entry.id === itemId);
  if (!item) throw new Error("找不到知识条目");
  if (action === "reject") item.status = "rejected";
  else {
    const edited = String(content || "").trim();
    if (edited) item.content = edited.slice(0, 12000);
    item.status = "confirmed";
  }
  item.updatedAt = new Date().toISOString();
  bundle.pendingDraftItemIds = bundle.pendingDraftItemIds.filter((value) => value !== itemId);
  await saveWorkspaceBundle(id, bundle);
  return item;
}

export async function ensureDemoWorkspace(seedFn) {
  const workspaces = await listWorkspaces({ accountType: "demo", includeArchived: true });
  const existing = workspaces.find((item) => item.name === "Vanya Demo");
  if (existing) return existing.id;

  const bundle = await createWorkspaceBundle({
    name: "Vanya Demo",
    role: "知识付费 / 自媒体 IP 操盘手",
    industry: "AI 知识产品与个人 IP",
    primaryGoal: "训练一个能帮我写文案和梳理产品的 AI 分身",
    accountType: "demo"
  });

  if (seedFn) {
    const seeded = await seedFn(bundle.workspace.id);
    return seeded.workspace.id;
  }

  return bundle.workspace.id;
}

export async function writeExportFile(id, fileName, content) {
  const dir = path.join(workspaceDir(id), "exports");
  await ensureDir(dir);
  const fullPath = path.join(dir, fileName);
  await fs.writeFile(fullPath, content, "utf8");
  return fullPath;
}

function sanitizeFileName(fileName) {
  return fileName.replace(/[^a-zA-Z0-9._-\u4e00-\u9fa5]/g, "_");
}

export async function writeSourceFile(id, fileName, buffer) {
  const dir = path.join(workspaceDir(id), "materials");
  await ensureDir(dir);
  const safeName = sanitizeFileName(fileName);
  const fullPath = path.join(dir, safeName);
  await fs.writeFile(fullPath, buffer);
  return fullPath;
}

import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { assertWorkspaceId, getWorkspaceBundle } from "./storage.js";
import { currentWorkTasks, taskProgress as taskProgressDomain } from "./domain/work-items.mjs";

const TASK_STATUSES = new Set([
  "inbox",
  "planned",
  "in_progress",
  "waiting",
  "review",
  "done"
]);
const PROJECT_STATUSES = new Set(["active", "waiting", "closing", "done", "archived"]);
const DEPENDENCY_TYPES = new Set(["FS", "SS", "FF", "SF"]);
const WORKSPACE_ROLES = new Set(["owner", "admin", "member"]);
const PRIORITY_SCORE = { high: 0, normal: 1, low: 2 };
const MODULE_LABELS = {
  "01_个人主档库": "认识我",
  "02_履历案例库": "代表案例",
  "03_产品体系库": "懂我的业务",
  "04_文案风格库": "学我的风格",
  "05_工作流SOP库": "替我干活",
  "06_Agent协作库": "Agent 协作",
  "07_项目资料库": "项目资料",
  "08_决策日志库": "决策日志"
};
const INTAKE_PENDING_DIR = path.join("10_原始素材收件箱", "待整理");
const INTAKE_DISTILLED_DIR = path.join("10_原始素材收件箱", "已整理");
const INTAKE_DEFERRED_DIR = path.join("10_原始素材收件箱", "暂不处理");
const CONTENT_STAGE_LABELS = {
  draft: "草稿",
  predicted: "已预测",
  shot: "已拍摄",
  published: "已发布",
  retro: "已复盘"
};
const CODEX_CONFIG_OVERRIDES = [
  "mcp_servers.linear.enabled=false",
  "mcp_servers.notion.enabled=false",
  "mcp_servers.figma.enabled=false",
  "mcp_servers.playwright.enabled=false",
  "mcp_servers.node_repl.enabled=false",
  "mcp_servers.computer-use.enabled=false",
  "features.memories=false"
];

function projectRoot() {
  return process.env.OPC_PROJECT_ROOT || process.cwd();
}

function dataRoot(workspaceId = "") {
  if (workspaceId) {
    const root = process.env.OPC_WORKSPACES_DIR || path.join(projectRoot(), "data", "workspaces");
    return path.join(root, assertWorkspaceId(workspaceId));
  }
  return process.env.OPC_DATA_DIR || path.join(projectRoot(), "data", "opc");
}

function statePath(workspaceId = "") {
  return path.join(dataRoot(workspaceId), workspaceId ? "opc.json" : "workspace.json");
}

function knowledgeRoot() {
  return process.env.OPC_KNOWLEDGE_ROOT || path.join(projectRoot(), "knowledge-base");
}

function codexBinary() {
  return (
    process.env.OPC_CODEX_BIN ||
    "/Applications/ChatGPT.app/Contents/Resources/codex"
  );
}

function nowIso() {
  return new Date().toISOString();
}

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDate(date);
}

function createId() {
  return crypto.randomUUID().slice(0, 12);
}

function cleanText(value, maxLength = 4000) {
  return String(value || "").trim().slice(0, maxLength);
}

function finiteNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeMetrics(metrics) {
  if (!Array.isArray(metrics)) return [];
  return metrics.flatMap((metric) => {
    const name = cleanText(metric?.name, 120);
    const targetValue = finiteNumber(metric?.targetValue);
    if (!name || targetValue === null) return [];
    return [{
      id: cleanText(metric.id, 40) || createId(),
      name,
      operator: ["gte", "lte", "eq"].includes(metric.operator) ? metric.operator : "gte",
      targetValue,
      unit: cleanText(metric.unit, 30),
      actualValue: finiteNumber(metric.actualValue)
    }];
  });
}

function normalizeChecklist(checklist) {
  if (!Array.isArray(checklist)) return [];
  return checklist.flatMap((item) => {
    const title = cleanText(typeof item === "string" ? item : item?.title, 240);
    if (!title) return [];
    const done = Boolean(typeof item === "object" && item?.done);
    return [{
      id: cleanText(typeof item === "object" ? item.id : "", 40) || createId(),
      title,
      done,
      completedAt: done ? cleanText(item?.completedAt, 40) || nowIso() : ""
    }];
  });
}

function taskStructureFallback(title, summary) {
  const source = cleanText(`${title}\n${summary}`, 5000);
  const numbered = source
    .split(/(?=\d+[、.)）]\s*)/)
    .map((item) => item.replace(/^\d+[、.)）]\s*/, "").trim())
    .filter((item) => item.length > 3)
    .slice(0, 8);
  const checklist = (numbered.length ? numbered : [summary || title])
    .filter(Boolean)
    .map((item) => ({ title: cleanText(item.replace(/[。；;]+$/, ""), 240) }));
  const numeric = [...source.matchAll(/(\d+(?:\.\d+)?)\s*(天|人|个|条|次|份|家|元|%|电话|预约)/g)]
    .slice(0, 6)
    .map((match) => ({
      name: cleanText(source.slice(Math.max(0, match.index - 10), match.index + match[0].length + 10).replace(/\s+/g, " "), 80),
      operator: "gte",
      targetValue: Number(match[1]),
      unit: match[2]
    }));
  return {
    metrics: numeric.length ? numeric : [{ name: "完成项", operator: "gte", targetValue: Math.max(1, checklist.length), unit: "项" }],
    checklist: checklist.length ? checklist : [{ title: "完成当前任务" }],
    source: "fallback"
  };
}

function taskStructureSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {
      metrics: {
        type: "array",
        minItems: 1,
        maxItems: 8,
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            operator: { type: "string", enum: ["gte", "lte", "eq"] },
            targetValue: { type: "number" },
            unit: { type: "string" }
          },
          required: ["name", "operator", "targetValue", "unit"],
          additionalProperties: false
        }
      },
      checklist: {
        type: "array",
        minItems: 1,
        maxItems: 10,
        items: {
          type: "object",
          properties: { title: { type: "string" } },
          required: ["title"],
          additionalProperties: false
        }
      }
    },
    required: ["metrics", "checklist"],
    additionalProperties: false
  };
}

export async function suggestTaskStructure({ title, summary }) {
  const taskTitle = cleanText(title, 1000);
  const taskSummary = cleanText(summary, 5000);
  if (!taskTitle && !taskSummary) throw new Error("请先输入一段任务说明");
  let tempRoot;
  try {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "opc-task-structure-"));
    const schemaPath = path.join(tempRoot, "result.schema.json");
    const resultPath = path.join(tempRoot, "result.json");
    await atomicWrite(schemaPath, JSON.stringify(taskStructureSchema(), null, 2));
    await atomicWrite(path.join(tempRoot, "task.json"), JSON.stringify({ title: taskTitle, summary: taskSummary }, null, 2));
    const args = [
      "exec", "-C", tempRoot, "-s", "workspace-write", "--ephemeral",
      "--skip-git-repo-check", "--color", "never", "--output-schema", schemaPath
    ];
    for (const override of CODEX_CONFIG_OVERRIDES) args.push("-c", override);
    args.push("--output-last-message", resultPath, "-");
    await runProcess(codexBinary(), args, {
      cwd: tempRoot,
      input: [
        "只读取 task.json，把语音转写式任务说明拆成可编辑的一级完成项和数据指标。",
        "完成项必须是可以直接勾选的动作，合并重复表达，保留原意，不补写用户没有说过的事实。",
        "数据指标优先提取原文明确出现的目标数字；原文没有数字时，用完成项数量作为兜底指标。",
        "不要执行任务，不要读取知识库，不要修改任何真实文件，只按 schema 返回。"
      ].join("\n"),
      timeout: Number(process.env.OPC_TASK_STRUCTURE_TIMEOUT_MS || 120000)
    });
    const result = JSON.parse(await fs.readFile(resultPath, "utf8"));
    const metrics = normalizeMetrics(result.metrics).slice(0, 8).map(({ id, actualValue, ...metric }) => metric);
    const checklist = normalizeChecklist(result.checklist).slice(0, 10).map(({ id, done, completedAt, ...item }) => item);
    if (!metrics.length || !checklist.length) throw new Error("Codex 没有返回可用的任务结构");
    return { metrics, checklist, source: "codex" };
  } catch {
    return taskStructureFallback(taskTitle, taskSummary);
  } finally {
    if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
  }
}

export function taskProgress(task) {
  return taskProgressDomain({ ...task, checklist: normalizeChecklist(task?.checklist), metrics: normalizeMetrics(task?.metrics) });
}

function normalizeTask(task) {
  return {
    ...task,
    summary: cleanText(task?.summary, 1200),
    metrics: normalizeMetrics(task?.metrics),
    checklist: normalizeChecklist(task?.checklist),
    workType: ["project", "routine", "adhoc"].includes(task?.workType) ? task.workType : "project",
    plannedDate: cleanText(task?.plannedDate, 10),
    completedAt: cleanText(task?.completedAt, 40),
    resultStatus: cleanText(task?.resultStatus, 30) || "pending",
    startDate: cleanText(task?.startDate, 10),
    endDate: cleanText(task?.endDate || task?.dueAt, 10),
    assigneeId: cleanText(task?.assigneeId, 80),
    knowledgeRefs: Array.isArray(task?.knowledgeRefs) ? task.knowledgeRefs : [],
    artifactPaths: Array.isArray(task?.artifactPaths) ? task.artifactPaths : []
  };
}

function normalizeDependency(dependency) {
  return {
    id: cleanText(dependency?.id, 40) || createId(),
    predecessorTaskId: cleanText(dependency?.predecessorTaskId, 40),
    successorTaskId: cleanText(dependency?.successorTaskId, 40),
    type: DEPENDENCY_TYPES.has(dependency?.type) ? dependency.type : "FS",
    lagDays: Math.trunc(finiteNumber(dependency?.lagDays) || 0),
    createdAt: cleanText(dependency?.createdAt, 40) || nowIso()
  };
}

function pushNotification(state, notification) {
  state.notifications ||= [];
  if (!notification.userId || state.notifications.some((item) => item.dedupeKey === notification.dedupeKey)) return;
  state.notifications.unshift({ id: createId(), readAt: "", createdAt: nowIso(), body: "", ...notification });
}

function logWorkEvent(state, { task, eventType, fromState = "", toState = "", payload = {} }) {
  state.workEvents ||= [];
  state.workEvents.push({
    id: createId(),
    workspaceId: state.workspace?.id || "",
    userId: task?.assigneeId || "",
    workItemId: task?.id || "",
    projectId: task?.projectId || "",
    eventType,
    fromState: cleanText(fromState, 120),
    toState: cleanText(toState, 120),
    payload: typeof payload === "object" && payload !== null ? payload : {},
    createdAt: nowIso()
  });
}

function taskDate(task, edge) {
  return cleanText(edge === "start" ? task.startDate || task.endDate || task.dueAt : task.endDate || task.dueAt || task.startDate, 10);
}

function shiftDate(key, days) {
  const date = new Date(`${key}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return localDate(date);
}

function dependencyEdges(type) {
  return {
    FS: ["end", "start"],
    SS: ["start", "start"],
    FF: ["end", "end"],
    SF: ["start", "end"]
  }[type] || ["end", "start"];
}

function hasDependencyCycle(dependencies) {
  const edges = new Map();
  for (const dependency of dependencies) {
    if (!edges.has(dependency.predecessorTaskId)) edges.set(dependency.predecessorTaskId, []);
    edges.get(dependency.predecessorTaskId).push(dependency.successorTaskId);
  }
  const visiting = new Set();
  const visited = new Set();
  const visit = (id) => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    if ((edges.get(id) || []).some(visit)) return true;
    visiting.delete(id);
    visited.add(id);
    return false;
  };
  return [...edges.keys()].some(visit);
}

export function analyzeTaskDependencies(state) {
  const tasks = new Map((state?.tasks || []).map((task) => [task.id, task]));
  return (state?.taskDependencies || []).map((dependency) => {
    const predecessor = tasks.get(dependency.predecessorTaskId);
    const successor = tasks.get(dependency.successorTaskId);
    const [predecessorEdge, successorEdge] = dependencyEdges(dependency.type);
    const sourceDate = predecessor ? taskDate(predecessor, predecessorEdge) : "";
    const actualDate = successor ? taskDate(successor, successorEdge) : "";
    const requiredDate = sourceDate ? shiftDate(sourceDate, dependency.lagDays) : "";
    const incomplete = predecessor?.status !== "done";
    const dateConflict = Boolean(requiredDate && actualDate && actualDate < requiredDate);
    return {
      ...dependency,
      incomplete,
      dateConflict,
      conflict: incomplete || dateConflict,
      requiredDate,
      actualDate,
      suggestion: dateConflict ? { taskId: successor.id, edge: successorEdge, date: requiredDate } : null
    };
  });
}

function reconcileProjectStatuses(state) {
  for (const project of state.projects) {
    const tasks = state.tasks.filter((task) => task.projectId === project.id);
    const allDone = tasks.length > 0 && tasks.every((task) => task.status === "done");
    const legacyDoneWithoutReview = project.status === "done" && !cleanText(project.closeoutSummary, 2000);
    if (allDone && ((["active", "waiting"].includes(project.status) && !project.reopenPending) || legacyDoneWithoutReview)) {
      project.status = "closing";
      project.nextAction = "填写项目复盘";
      project.closingAt ||= nowIso();
      pushNotification(state, { userId: project.ownerId || state.members?.[0]?.id, type: "project_closing", title: "项目待收尾", body: project.name, targetType: "project", targetId: project.id, dedupeKey: `project-closing:${project.id}:${project.closingAt}` });
    } else if (!allDone && project.status === "closing") {
      project.status = "active";
      project.closingAt = "";
    }
  }
  return state;
}

function safeSlug(value) {
  return (
    cleanText(value, 80)
      .normalize("NFKC")
      .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "task"
  );
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function pathExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function atomicWrite(filePath, content) {
  await ensureDir(path.dirname(filePath));
  const temporary = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(temporary, content, "utf8");
  await fs.rename(temporary, filePath);
}

function seedState() {
  const createdAt = nowIso();
  const projectId = "opc-v0";
  return {
    schemaVersion: 3,
    workspace: {
      id: "vanya",
      name: "Vanya OPC",
      role: "个人经营者 / 项目操盘手",
      primaryGoal: "用知识驱动内容运营和日常项目推进",
      createdAt,
      updatedAt: createdAt
    },
    projects: [
      {
        id: projectId,
        name: "Vanya OPC 个人工作台 V0",
        goal: "连续一周推进真实项目，并跑通一条内容发布复盘闭环",
        workflow: "operations",
        status: "active",
        currentStage: "本机验证",
        nextAction: "先完成一个真实任务和一条内容草稿",
        deadline: addDays(7),
        createdAt,
        updatedAt: createdAt
      }
    ],
    tasks: [
      {
        id: "task-content-loop",
        projectId,
        title: "推进一条真实内容进入预测阶段",
        summary: "完成内容脚本并进入现有预测流程。",
        kind: "content",
        status: "planned",
        priority: "high",
        dueAt: localDate(),
        expectedOutput: "一份可以进入正式预测的内容脚本",
        acceptanceCriteria: "脚本完成并进入 scripts 目录，可继续执行启动预测",
        metrics: [{ id: "metric-content", name: "进入预测的内容", operator: "gte", targetValue: 1, unit: "条", actualValue: null }],
        checklist: [{ id: "check-content", title: "完成脚本并启动预测", done: false, completedAt: "" }],
        blocker: "",
        knowledgeRefs: [],
        artifactPaths: [],
        createdAt,
        updatedAt: createdAt
      },
      {
        id: "task-project-breakdown",
        projectId,
        title: "登记一个当前真实项目并拆出三个下一步",
        summary: "建立真实项目卡，并把下一阶段拆成可执行任务。",
        kind: "general",
        status: "planned",
        priority: "high",
        dueAt: localDate(),
        expectedOutput: "一个目标明确、下一步可执行的项目卡",
        acceptanceCriteria: "项目有目标、阶段、截止时间和至少三个任务",
        metrics: [{ id: "metric-project", name: "已拆解任务", operator: "gte", targetValue: 3, unit: "项", actualValue: null }],
        checklist: [{ id: "check-project", title: "建立项目并拆出三个下一步", done: false, completedAt: "" }],
        blocker: "",
        knowledgeRefs: [],
        artifactPaths: [],
        createdAt,
        updatedAt: createdAt
      },
      {
        id: "task-codex-acceptance",
        projectId,
        title: "完成一次 Codex 辅助并验收产物",
        summary: "让 Codex 推进真实任务，并由人工验收结果。",
        kind: "general",
        status: "planned",
        priority: "normal",
        dueAt: addDays(1),
        expectedOutput: "一条带本地知识引用的 AI 执行记录",
        acceptanceCriteria: "Codex 产物经过人工采用，任务进入复核状态",
        metrics: [{ id: "metric-codex", name: "已采用 Codex 产物", operator: "gte", targetValue: 1, unit: "份", actualValue: null }],
        checklist: [{ id: "check-codex", title: "运行 Codex 并采用一份产物", done: false, completedAt: "" }],
        blocker: "",
        knowledgeRefs: [],
        artifactPaths: [],
        createdAt,
        updatedAt: createdAt
      }
    ],
    runs: [],
    intakeDrafts: [],
    distillationBatches: [],
    members: [{ id: "vanya", name: "Vanya", email: "", role: "owner" }],
    taskDependencies: [],
    comments: [],
    notifications: [],
    workEvents: [],
    workResults: [],
    departments: [],
    projectMembers: [],
    projectMilestones: [],
    projectRisks: [],
    projectDecisions: [],
    integrations: { feishu: { boundOpenId: "", chatId: "", processedMessageIds: [], lastPushDate: "", connectionStatus: "disabled", lastError: "" } }
  };
}

function seedWorkspaceState(workspaceId) {
  const createdAt = nowIso();
  return {
    schemaVersion: 3,
    workspace: {
      id: assertWorkspaceId(workspaceId),
      name: "未初始化 OPC",
      role: "",
      primaryGoal: "",
      createdAt,
      updatedAt: createdAt
    },
    projects: [],
    tasks: [],
    runs: [],
    intakeDrafts: [],
    distillationBatches: [],
    onboardingKey: "",
    members: [],
    taskDependencies: [],
    comments: [],
    notifications: [],
    workEvents: [],
    workResults: [],
    departments: [],
    projectMembers: [],
    projectMilestones: [],
    projectRisks: [],
    projectDecisions: [],
    integrations: { feishu: { boundOpenId: "", chatId: "", processedMessageIds: [], lastPushDate: "", connectionStatus: "disabled", lastError: "" } }
  };
}

function normalizeState(state) {
  const base = seedState();
  return reconcileProjectStatuses({
    ...base,
    ...state,
    schemaVersion: 3,
    workspace: { ...base.workspace, ...(state.workspace || {}) },
    projects: Array.isArray(state.projects) ? state.projects.map((project) => ({
      ...project,
      startDate: cleanText(project.startDate || project.createdAt?.slice(0, 10), 10),
      ownerId: cleanText(project.ownerId, 80),
      closingAt: cleanText(project.closingAt, 40),
      completedAt: cleanText(project.completedAt, 40),
      closeoutSummary: cleanText(project.closeoutSummary, 2000),
      closeoutSnapshot: project.closeoutSnapshot || null,
      reopenPending: Boolean(project.reopenPending)
    })) : [],
    tasks: Array.isArray(state.tasks) ? state.tasks.map(normalizeTask) : [],
    runs: Array.isArray(state.runs) ? state.runs : [],
    intakeDrafts: Array.isArray(state.intakeDrafts) ? state.intakeDrafts : [],
    distillationBatches: Array.isArray(state.distillationBatches) ? state.distillationBatches : []
    ,members: Array.isArray(state.members) && state.members.length ? state.members.filter((member) => WORKSPACE_ROLES.has(member.role)) : state.workspace?.id === "vanya" ? base.members : []
    ,taskDependencies: Array.isArray(state.taskDependencies) ? state.taskDependencies.map(normalizeDependency) : []
    ,comments: Array.isArray(state.comments) ? state.comments : []
    ,notifications: Array.isArray(state.notifications) ? state.notifications : []
    ,workEvents: Array.isArray(state.workEvents) ? state.workEvents : []
    ,workResults: Array.isArray(state.workResults) ? state.workResults : []
    ,departments: Array.isArray(state.departments) ? state.departments : []
    ,projectMembers: Array.isArray(state.projectMembers) ? state.projectMembers : []
    ,projectMilestones: Array.isArray(state.projectMilestones) ? state.projectMilestones : []
    ,projectRisks: Array.isArray(state.projectRisks) ? state.projectRisks : []
    ,projectDecisions: Array.isArray(state.projectDecisions) ? state.projectDecisions : []
    ,integrations: {
      ...(state.integrations || {}),
      feishu: {
        boundOpenId: cleanText(state.integrations?.feishu?.boundOpenId, 120),
        chatId: cleanText(state.integrations?.feishu?.chatId, 120),
        processedMessageIds: Array.isArray(state.integrations?.feishu?.processedMessageIds) ? state.integrations.feishu.processedMessageIds.slice(-200) : [],
        lastPushDate: cleanText(state.integrations?.feishu?.lastPushDate, 10),
        connectionStatus: cleanText(state.integrations?.feishu?.connectionStatus, 30) || "disabled",
        lastConnectedAt: cleanText(state.integrations?.feishu?.lastConnectedAt, 40),
        lastError: cleanText(state.integrations?.feishu?.lastError, 1000)
      }
    }
  });
}

export async function ensureOpcState(workspaceId = "") {
  await ensureDir(dataRoot(workspaceId));
  if (!(await pathExists(statePath(workspaceId)))) {
    await atomicWrite(
      statePath(workspaceId),
      JSON.stringify(workspaceId ? seedWorkspaceState(workspaceId) : seedState(), null, 2)
    );
  }
  const raw = JSON.parse(await fs.readFile(statePath(workspaceId), "utf8"));
  const normalized = normalizeState(raw);
  if (raw.schemaVersion !== 3 || (normalized.workspace.id === "vanya" && !raw.members?.length)) await saveOpcState(normalized, workspaceId);
  return normalized;
}

export async function readOpcState(workspaceId = "") {
  const raw = await fs.readFile(statePath(workspaceId), "utf8");
  return normalizeState(JSON.parse(raw));
}

async function saveOpcState(state, workspaceId = "") {
  state.workspace.updatedAt = nowIso();
  await atomicWrite(statePath(workspaceId), JSON.stringify(state, null, 2));
  return state;
}

export async function createProject(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const now = nowIso();
  const project = {
    id: createId(),
    name: cleanText(input.name, 120),
    goal: cleanText(input.goal, 600),
    workflow: cleanText(input.workflow, 40) || "operations",
    status: "active",
    currentStage: cleanText(input.currentStage, 120) || "准备中",
    nextAction: cleanText(input.nextAction, 500),
    startDate: cleanText(input.startDate, 10) || localDate(),
    deadline: cleanText(input.deadline, 10),
    ownerId: cleanText(input.ownerId, 80),
    closingAt: "",
    completedAt: "",
    closeoutSummary: "",
    closeoutSnapshot: null,
    createdAt: now,
    updatedAt: now
  };
  if (!project.name || !project.goal) throw new Error("项目名称和目标不能为空");
  state.projects.push(project);
  await saveOpcState(state, workspaceId);
  return project;
}

export async function createTask(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const workType = ["project", "routine", "adhoc"].includes(input.workType) ? input.workType : "project";
  const projectId = workType === "project" ? cleanText(input.projectId, 40) : "";
  const project = projectId ? state.projects.find((item) => item.id === projectId) : null;
  if (workType === "project" && !project) throw new Error("找不到所属项目");
  if (project && !["active", "waiting"].includes(project.status)) throw new Error("请先重新开启项目再新增任务");
  const now = nowIso();
  const metrics = normalizeMetrics(input.metrics);
  const checklist = normalizeChecklist(input.checklist);
  const task = {
    id: createId(),
    projectId: project ? project.id : "",
    title: cleanText(input.title, 180),
    summary: cleanText(input.summary, 1200),
    kind: input.kind === "content" ? "content" : "general",
    workType,
    status: "inbox",
    priority: ["high", "normal", "low"].includes(input.priority)
      ? input.priority
      : "normal",
    dueAt: cleanText(input.endDate || input.dueAt, 10),
    startDate: cleanText(input.startDate, 10),
    endDate: cleanText(input.endDate || input.dueAt, 10),
    assigneeId: cleanText(input.assigneeId, 80),
    expectedOutput: "",
    acceptanceCriteria: "",
    metrics,
    checklist,
    blocker: "",
    knowledgeRefs: [],
    artifactPaths: [],
    plannedDate: cleanText(input.plannedDate, 10),
    completedAt: "",
    resultStatus: "pending",
    createdAt: now,
    updatedAt: now
  };
  if (!task.title || !task.summary || !metrics.length || !checklist.length) {
    throw new Error("任务标题、任务说明、至少一个指标和至少一个完成项不能为空");
  }
  state.tasks.push(task);
  pushNotification(state, { userId: task.assigneeId, type: "assignment", title: "你被指派了任务", body: task.title, targetType: "task", targetId: task.id, dedupeKey: `assignment:${task.id}:${task.assigneeId}` });
  logWorkEvent(state, { task, eventType: "task_created", fromState: "", toState: task.status, payload: { title: task.title, workType: task.workType } });
  if (project) {
    project.reopenPending = false;
    project.nextAction = task.title;
    project.updatedAt = now;
  }
  await saveOpcState(state, workspaceId);
  return task;
}

export async function updateTask(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = state.tasks.find((item) => item.id === input.taskId);
  if (!task) throw new Error("找不到任务");
  const before = { status: task.status, blocker: task.blocker, priority: task.priority, assigneeId: task.assigneeId, endDate: task.endDate || task.dueAt };
  if (input.status && TASK_STATUSES.has(input.status)) {
    const progress = taskProgress(task);
    if (progress.structured && progress.checklistComplete) task.status = "done";
    else if (progress.structured && input.status === "done") throw new Error("请先勾选全部完成项");
    else task.status = input.status;
  }
  if (input.blocker !== undefined) task.blocker = cleanText(input.blocker, 600);
  if (input.priority !== undefined && ["high", "normal", "low"].includes(input.priority)) task.priority = input.priority;
  if (input.assigneeId !== undefined) task.assigneeId = cleanText(input.assigneeId, 80);
  if (input.workType !== undefined && ["project", "routine", "adhoc"].includes(input.workType)) task.workType = input.workType;
  task.updatedAt = nowIso();
  if (task.status !== before.status) logWorkEvent(state, { task, eventType: "status_changed", fromState: before.status, toState: task.status, payload: { title: task.title } });
  if (task.blocker !== before.blocker) logWorkEvent(state, { task, eventType: task.blocker ? "blocker_added" : "blocker_cleared", fromState: before.blocker || "", toState: task.blocker || "", payload: { title: task.title } });
  if (task.priority !== before.priority) logWorkEvent(state, { task, eventType: "priority_changed", fromState: before.priority, toState: task.priority, payload: { title: task.title } });
  if (task.assigneeId !== before.assigneeId) logWorkEvent(state, { task, eventType: "assignee_changed", fromState: before.assigneeId || "", toState: task.assigneeId || "", payload: { title: task.title } });
  reconcileProjectStatuses(state);
  await saveOpcState(state, workspaceId);
  return task;
}

export async function structureTask(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = state.tasks.find((item) => item.id === input.taskId);
  if (!task) throw new Error("找不到任务");
  const metrics = normalizeMetrics(input.metrics).map((metric) => {
    const existing = task.metrics?.find((item) => item.id === metric.id || item.name === metric.name);
    return existing ? { ...metric, id: existing.id, actualValue: existing.actualValue } : metric;
  });
  const checklist = normalizeChecklist(input.checklist).map((item) => {
    const existing = task.checklist?.find((entry) => entry.id === item.id || entry.title === item.title);
    return existing ? { ...item, id: existing.id, done: existing.done, completedAt: existing.completedAt } : item;
  });
  if (!metrics.length || !checklist.length) throw new Error("至少需要一个指标和一个完成项");
  if (input.title !== undefined) task.title = cleanText(input.title, 180);
  task.summary = cleanText(input.summary, 1200) || task.summary || task.expectedOutput || task.acceptanceCriteria;
  if (!task.title || !task.summary) throw new Error("任务标题和任务说明不能为空");
  if (input.kind !== undefined) task.kind = input.kind === "content" ? "content" : "general";
  if (input.priority !== undefined) task.priority = ["high", "normal", "low"].includes(input.priority) ? input.priority : "normal";
  if (input.startDate !== undefined) task.startDate = cleanText(input.startDate, 10);
  if (input.endDate !== undefined) {
    task.endDate = cleanText(input.endDate, 10);
    task.dueAt = task.endDate;
  }
  if (input.assigneeId !== undefined) task.assigneeId = cleanText(input.assigneeId, 80);
  if (task.startDate && task.endDate && task.startDate > task.endDate) throw new Error("任务开始日期不能晚于结束日期");
  task.metrics = metrics;
  task.checklist = checklist;
  task.updatedAt = nowIso();
  reconcileProjectStatuses(state);
  await saveOpcState(state, workspaceId);
  return task;
}

export async function toggleTaskChecklist(taskId, checklistId, done, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = state.tasks.find((item) => item.id === taskId);
  const item = task?.checklist?.find((entry) => entry.id === checklistId);
  if (!task || !item) throw new Error("找不到任务完成项");
  const beforeStatus = task.status;
  item.done = Boolean(done);
  item.completedAt = item.done ? nowIso() : "";
  const progress = taskProgress(task);
  if (progress.checklistComplete) task.status = "done";
  else if (task.status === "done" || ["inbox", "planned"].includes(task.status)) task.status = "in_progress";
  task.updatedAt = nowIso();
  if (task.status !== beforeStatus) logWorkEvent(state, { task, eventType: "status_changed", fromState: beforeStatus, toState: task.status, payload: { title: task.title, checklistItem: item.title } });
  reconcileProjectStatuses(state);
  await saveOpcState(state, workspaceId);
  return task;
}

export async function updateTaskMetric(taskId, metricId, actualValue, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = state.tasks.find((item) => item.id === taskId);
  const metric = task?.metrics?.find((entry) => entry.id === metricId);
  if (!task || !metric) throw new Error("找不到任务指标");
  metric.actualValue = finiteNumber(actualValue);
  task.updatedAt = nowIso();
  await saveOpcState(state, workspaceId);
  return task;
}

function taskByReference(state, reference) {
  const needle = cleanText(reference, 180).toLowerCase();
  if (!needle) throw new Error("请写任务名称或消息中的任务编号");
  const activeProjects = new Set(state.projects.filter((project) => ["active", "waiting"].includes(project.status)).map((project) => project.id));
  const candidates = state.tasks.filter((task) => !task.projectId || activeProjects.has(task.projectId));
  const exact = candidates.filter((task) => task.id.toLowerCase().startsWith(needle) || task.title.toLowerCase() === needle);
  const matches = exact.length ? exact : candidates.filter((task) => task.title.toLowerCase().includes(needle));
  if (!matches.length) throw new Error(`没有找到进行中的任务：${reference}`);
  if (matches.length > 1) throw new Error(`找到多个任务，请使用编号：${matches.slice(0, 5).map((task) => `${task.id.slice(0, 6)} ${task.title}`).join("；")}`);
  return matches[0];
}

export async function submitWorkResult(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = state.tasks.find((item) => item.id === input.workItemId);
  if (!task) throw new Error("找不到任务");
  const summary = cleanText(input.summary, 3000);
  if (!summary) throw new Error("工作结果说明不能为空");
  const result = {
    id: createId(),
    workItemId: task.id,
    userId: cleanText(input.userId || task.assigneeId, 80) || state.members?.[0]?.id || "vanya",
    summary,
    resultStatus: cleanText(input.resultStatus, 30) || "submitted",
    metricSnapshot: Array.isArray(input.metricSnapshot) ? input.metricSnapshot : [],
    artifactRefs: Array.isArray(input.artifactRefs) ? input.artifactRefs : [],
    issues: cleanText(input.issues, 2000),
    nextAction: cleanText(input.nextAction, 500),
    submittedAt: nowIso(),
    reviewedBy: "",
    reviewedAt: "",
    createdAt: nowIso()
  };
  state.workResults ||= [];
  state.workResults.unshift(result);
  logWorkEvent(state, { task, eventType: "result_submitted", fromState: "", toState: result.resultStatus, payload: { title: task.title, resultId: result.id } });
  await saveOpcState(state, workspaceId);
  return result;
}

export async function createDepartment(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const name = cleanText(input.name, 120);
  if (!name) throw new Error("部门名称不能为空");
  const department = {
    id: createId(),
    workspaceId: state.workspace?.id || "",
    name,
    leaderId: cleanText(input.leaderId, 80),
    parentId: cleanText(input.parentId, 40),
    createdAt: nowIso()
  };
  state.departments ||= [];
  state.departments.push(department);
  await saveOpcState(state, workspaceId);
  return department;
}

export async function addProjectMember(projectId, userId, projectRole = "member", workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const project = state.projects.find((item) => item.id === projectId);
  if (!project) throw new Error("找不到项目");
  state.projectMembers ||= [];
  state.projectMembers = state.projectMembers.filter((item) => !(item.projectId === projectId && item.userId === userId));
  state.projectMembers.push({
    projectId,
    userId: cleanText(userId, 80),
    projectRole: cleanText(projectRole, 30) || "member",
    createdAt: nowIso()
  });
  await saveOpcState(state, workspaceId);
  return state.projectMembers.find((item) => item.projectId === projectId && item.userId === userId);
}

export async function createMilestone(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const project = state.projects.find((item) => item.id === input.projectId);
  if (!project) throw new Error("找不到项目");
  const title = cleanText(input.title, 180);
  if (!title) throw new Error("里程碑名称不能为空");
  const milestone = {
    id: createId(),
    projectId: project.id,
    title,
    dueDate: cleanText(input.dueDate, 10),
    status: ["pending", "in_progress", "done"].includes(input.status) ? input.status : "pending",
    createdAt: nowIso()
  };
  state.projectMilestones ||= [];
  state.projectMilestones.push(milestone);
  await saveOpcState(state, workspaceId);
  return milestone;
}

export async function updateMilestoneStatus(milestoneId, status, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const milestone = state.projectMilestones?.find((item) => item.id === milestoneId);
  if (!milestone) throw new Error("找不到里程碑");
  if (!["pending", "in_progress", "done"].includes(status)) throw new Error("里程碑状态无效");
  milestone.status = status;
  await saveOpcState(state, workspaceId);
  return milestone;
}

export async function createRisk(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const project = state.projects.find((item) => item.id === input.projectId);
  if (!project) throw new Error("找不到项目");
  const title = cleanText(input.title, 180);
  if (!title) throw new Error("风险描述不能为空");
  const risk = {
    id: createId(),
    projectId: project.id,
    title,
    severity: ["low", "medium", "high"].includes(input.severity) ? input.severity : "medium",
    status: ["open", "mitigated", "closed"].includes(input.status) ? input.status : "open",
    ownerId: cleanText(input.ownerId, 80),
    createdAt: nowIso()
  };
  state.projectRisks ||= [];
  state.projectRisks.push(risk);
  await saveOpcState(state, workspaceId);
  return risk;
}

export async function updateRiskStatus(riskId, status, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const risk = state.projectRisks?.find((item) => item.id === riskId);
  if (!risk) throw new Error("找不到风险");
  if (!["open", "mitigated", "closed"].includes(status)) throw new Error("风险状态无效");
  risk.status = status;
  await saveOpcState(state, workspaceId);
  return risk;
}

export async function createDecision(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const project = state.projects.find((item) => item.id === input.projectId);
  if (!project) throw new Error("找不到项目");
  const title = cleanText(input.title, 180);
  const decision = cleanText(input.decision, 2000);
  if (!title || !decision) throw new Error("决策主题和结论不能为空");
  const record = {
    id: createId(),
    projectId: project.id,
    title,
    decision,
    decidedBy: cleanText(input.decidedBy, 80),
    createdAt: nowIso()
  };
  state.projectDecisions ||= [];
  state.projectDecisions.push(record);
  await saveOpcState(state, workspaceId);
  return record;
}

export async function completeTaskByReference(reference, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = taskByReference(state, reference);
  const completedAt = nowIso();
  const beforeStatus = task.status;
  task.checklist = normalizeChecklist(task.checklist).map((item) => ({ ...item, done: true, completedAt: item.completedAt || completedAt }));
  task.status = "done";
  task.completedAt = completedAt;
  task.updatedAt = completedAt;
  if (task.status !== beforeStatus) logWorkEvent(state, { task, eventType: "task_completed", fromState: beforeStatus, toState: task.status, payload: { title: task.title } });
  reconcileProjectStatuses(state);
  await saveOpcState(state, workspaceId);
  return { task, project: state.projects.find((project) => project.id === task.projectId) };
}

export async function waitTaskByReference(reference, blocker, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = taskByReference(state, reference);
  if (task.status === "done") throw new Error("已完成任务不能直接改为等待，请先在工作台重新打开完成项");
  const beforeStatus = task.status;
  task.status = "waiting";
  task.blocker = cleanText(blocker, 600) || "等待下一步条件";
  task.updatedAt = nowIso();
  if (task.status !== beforeStatus) logWorkEvent(state, { task, eventType: "status_changed", fromState: beforeStatus, toState: task.status, payload: { title: task.title } });
  await saveOpcState(state, workspaceId);
  return task;
}

export async function bindFeishuChat(openId, chatId, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const feishu = state.integrations.feishu;
  const sender = cleanText(openId, 120);
  if (!sender || !chatId) throw new Error("飞书消息缺少发送者或会话标识");
  if (feishu.boundOpenId && feishu.boundOpenId !== sender) throw new Error("这个机器人已经绑定其他飞书用户");
  Object.assign(feishu, { boundOpenId: sender, chatId: cleanText(chatId, 120), lastError: "" });
  await saveOpcState(state, workspaceId);
  return feishu;
}

export async function updateFeishuIntegration(patch, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const feishu = state.integrations.feishu;
  if (patch.processedMessageId) {
    feishu.processedMessageIds = [...new Set([...feishu.processedMessageIds, cleanText(patch.processedMessageId, 180)])].filter(Boolean).slice(-200);
  }
  for (const key of ["lastPushDate", "connectionStatus", "lastConnectedAt", "lastError"]) {
    if (patch[key] !== undefined) feishu[key] = cleanText(patch[key], key === "lastError" ? 1000 : 40);
  }
  await saveOpcState(state, workspaceId);
  return feishu;
}

export async function updateProject(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const project = state.projects.find((item) => item.id === input.projectId);
  if (!project) throw new Error("找不到项目");
  if (!["active", "waiting"].includes(project.status) && Object.keys(input).some((key) => !["projectId", "status"].includes(key))) {
    throw new Error("历史项目必须先重新开启才能编辑");
  }
  if (input.status && PROJECT_STATUSES.has(input.status)) {
    if (["closing", "done"].includes(input.status)) throw new Error("项目完成状态由任务和收尾复盘自动决定");
    project.status = input.status;
  }
  for (const [key, max] of [["name", 120], ["goal", 600], ["workflow", 40], ["ownerId", 80], ["currentStage", 120], ["nextAction", 500], ["startDate", 10], ["deadline", 10]]) {
    if (input[key] !== undefined) project[key] = cleanText(input[key], max);
  }
  if (!project.name || !project.goal) throw new Error("项目名称和目标不能为空");
  if (project.startDate && project.deadline && project.startDate > project.deadline) throw new Error("项目开始日期不能晚于截止日期");
  project.updatedAt = nowIso();
  await saveOpcState(state, workspaceId);
  return project;
}

export async function updateTaskSchedule(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = state.tasks.find((item) => item.id === input.taskId);
  if (!task) throw new Error("找不到任务");
  const project = state.projects.find((item) => item.id === task.projectId);
  if (!project || !["active", "waiting"].includes(project.status)) throw new Error("请先重新开启项目再编辑排期");
  task.startDate = cleanText(input.startDate, 10);
  task.endDate = cleanText(input.endDate, 10);
  task.dueAt = task.endDate;
  const previousAssigneeId = task.assigneeId;
  task.assigneeId = cleanText(input.assigneeId, 80);
  if (task.startDate && task.endDate && task.startDate > task.endDate) throw new Error("任务开始日期不能晚于结束日期");
  task.updatedAt = nowIso();
  if (task.assigneeId && task.assigneeId !== previousAssigneeId) pushNotification(state, { userId: task.assigneeId, type: "assignment", title: "你被指派了任务", body: task.title, targetType: "task", targetId: task.id, dedupeKey: `assignment:${task.id}:${task.assigneeId}` });
  await saveOpcState(state, workspaceId);
  return { task, dependencies: analyzeTaskDependencies(state).filter((item) => item.successorTaskId === task.id || item.predecessorTaskId === task.id) };
}

export async function upsertTaskDependency(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const dependency = normalizeDependency(input);
  if (!dependency.predecessorTaskId || !dependency.successorTaskId) throw new Error("请选择前置和后续任务");
  if (dependency.predecessorTaskId === dependency.successorTaskId) throw new Error("任务不能依赖自己");
  const predecessor = state.tasks.find((task) => task.id === dependency.predecessorTaskId);
  const successor = state.tasks.find((task) => task.id === dependency.successorTaskId);
  if (!predecessor || !successor) throw new Error("依赖任务不存在");
  const next = state.taskDependencies.filter((item) => item.id !== dependency.id && !(item.predecessorTaskId === dependency.predecessorTaskId && item.successorTaskId === dependency.successorTaskId));
  next.push(dependency);
  if (hasDependencyCycle(next)) throw new Error("这个依赖会形成循环，请调整前后关系");
  state.taskDependencies = next;
  await saveOpcState(state, workspaceId);
  return dependency;
}

export async function applyDependencySuggestions(taskIds, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const selected = new Set(taskIds.map((id) => cleanText(id, 40)));
  for (const item of analyzeTaskDependencies(state)) {
    if (!item.suggestion || !selected.has(item.suggestion.taskId)) continue;
    const task = state.tasks.find((entry) => entry.id === item.suggestion.taskId);
    if (item.suggestion.edge === "start") {
      const duration = task.startDate && task.endDate ? Math.max(0, Math.round((new Date(`${task.endDate}T12:00:00`) - new Date(`${task.startDate}T12:00:00`)) / 86400000)) : 0;
      task.startDate = item.suggestion.date;
      task.endDate = shiftDate(item.suggestion.date, duration);
      task.dueAt = task.endDate;
    } else {
      task.endDate = item.suggestion.date;
      task.dueAt = task.endDate;
    }
    task.updatedAt = nowIso();
  }
  await saveOpcState(state, workspaceId);
  return state;
}

export async function addComment(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const body = cleanText(input.body, 2000);
  if (!body) throw new Error("评论不能为空");
  const targetType = ["project", "task", "run"].includes(input.targetType) ? input.targetType : "task";
  const targetExists = targetType === "project" ? state.projects.some((item) => item.id === input.targetId) : targetType === "task" ? state.tasks.some((item) => item.id === input.targetId) : state.runs.some((item) => item.id === input.targetId);
  if (!targetExists) throw new Error("评论对象不存在");
  const authorId = cleanText(input.authorId, 80) || state.members[0]?.id || "local";
  const comment = { id: createId(), targetType, targetId: cleanText(input.targetId, 40), authorId, body, createdAt: nowIso() };
  state.comments.unshift(comment);
  const mentioned = [...body.matchAll(/@([\p{Letter}\p{Number}_-]+)/gu)].map((match) => match[1]);
  for (const member of state.members.filter((item) => mentioned.includes(item.name) && item.id !== authorId)) {
    if (state.notifications.some((item) => item.dedupeKey === `mention:${comment.id}:${member.id}`)) continue;
    state.notifications.unshift({ id: createId(), userId: member.id, type: "mention", title: `${state.members.find((item) => item.id === authorId)?.name || "成员"} @了你`, body, targetType, targetId: comment.targetId, readAt: "", dedupeKey: `mention:${comment.id}:${member.id}`, createdAt: nowIso() });
  }
  await saveOpcState(state, workspaceId);
  return comment;
}

export async function markNotificationsRead(ids, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const selected = new Set(ids.map((id) => cleanText(id, 40)));
  for (const notification of state.notifications) if (!selected.size || selected.has(notification.id)) notification.readAt ||= nowIso();
  await saveOpcState(state, workspaceId);
  return state.notifications;
}

function projectCloseoutSnapshot(project, tasks) {
  return {
    projectId: project.id,
    capturedAt: nowIso(),
    tasks: tasks.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      progress: taskProgress(task),
      metrics: task.metrics
    }))
  };
}

export async function closeProject(projectId, closeoutSummary, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const project = state.projects.find((item) => item.id === projectId);
  const summary = cleanText(closeoutSummary, 2000);
  if (!project) throw new Error("找不到项目");
  if (project.status !== "closing") throw new Error("项目尚未进入待收尾");
  if (!summary) throw new Error("项目复盘不能为空");
  const tasks = state.tasks.filter((task) => task.projectId === project.id);
  project.closeoutSummary = summary;
  project.closeoutSnapshot = projectCloseoutSnapshot(project, tasks);
  project.status = "done";
  project.completedAt = nowIso();
  project.updatedAt = nowIso();
  await saveOpcState(state, workspaceId);
  return project;
}

export async function reopenProject(projectId, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const project = state.projects.find((item) => item.id === projectId);
  if (!project) throw new Error("找不到项目");
  project.status = "active";
  project.reopenPending = true;
  project.reopenedAt = nowIso();
  project.closingAt = "";
  project.completedAt = "";
  project.nextAction = "补充下一阶段任务";
  project.updatedAt = nowIso();
  await saveOpcState(state, workspaceId);
  return project;
}

function projectRetrospectiveSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {
      summary: { type: "string" },
      markdown: { type: "string" }
    },
    required: ["summary", "markdown"],
    additionalProperties: false
  };
}

export async function createProjectRetrospectiveDraft(projectId, workspaceId = "") {
  if (workspaceId) throw new Error("独立 workspace 暂不写入 Vanya 本地知识库");
  const state = await ensureOpcState();
  const project = state.projects.find((item) => item.id === projectId);
  if (!project || project.status !== "done") throw new Error("只有已完成项目才能生成复盘草稿");
  const existing = state.intakeDrafts.find((item) => item.kind === "project_retrospective" && item.projectId === project.id);
  if (existing) return existing;

  const tasks = state.tasks.filter((task) => task.projectId === project.id).slice(0, 50);
  const taskIds = new Set(tasks.map((task) => task.id));
  const input = {
    project: {
      id: project.id,
      name: project.name,
      goal: project.goal,
      workflow: project.workflow,
      currentStage: project.currentStage,
      startDate: project.startDate,
      deadline: project.deadline,
      completedAt: project.completedAt,
      closeoutSummary: project.closeoutSummary,
      closeoutSnapshot: project.closeoutSnapshot
    },
    tasks: tasks.map((task) => ({
      id: task.id,
      title: task.title,
      summary: task.summary,
      status: task.status,
      expectedOutput: task.expectedOutput,
      acceptanceCriteria: task.acceptanceCriteria,
      metrics: task.metrics,
      checklist: task.checklist
    })),
    runs: state.runs.filter((run) => taskIds.has(run.taskId)).slice(0, 20).map((run) => ({
      taskId: run.taskId,
      status: run.status,
      summary: run.summary,
      message: run.message,
      artifact: cleanText(run.artifact, 6000),
      citations: run.citations
    })),
    comments: state.comments.filter((comment) =>
      (comment.targetType === "project" && comment.targetId === project.id)
      || (comment.targetType === "task" && taskIds.has(comment.targetId))
    ).slice(0, 50).map((comment) => ({ targetType: comment.targetType, targetId: comment.targetId, body: comment.body }))
  };

  let tempRoot;
  try {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "opc-project-retro-"));
    const schemaPath = path.join(tempRoot, "result.schema.json");
    const resultPath = path.join(tempRoot, "result.json");
    await atomicWrite(path.join(tempRoot, "project-retro.json"), JSON.stringify(input, null, 2));
    await atomicWrite(schemaPath, JSON.stringify(projectRetrospectiveSchema(), null, 2));
    const args = [
      "exec", "-C", tempRoot, "-s", "workspace-write", "--ephemeral",
      "--skip-git-repo-check", "--color", "never", "--output-schema", schemaPath
    ];
    for (const override of CODEX_CONFIG_OVERRIDES) args.push("-c", override);
    args.push("--output-last-message", resultPath, "-");
    await runProcess(codexBinary(), args, {
      cwd: tempRoot,
      input: [
        "只读取 project-retro.json。",
        "根据项目目标、人工收尾总结、任务、指标、执行产物和评论，整理一份简洁、可追溯的中文项目复盘。",
        "Markdown 固定包含：结果与证据、有效动作、问题与未验证项、可复用方法、下一轮建议。",
        "只使用输入中已有事实；缺数据要明确写出，不得把任务状态等同于指标达标。",
        "这是待人工确认的知识草稿，不要声称已经写入正式知识库。只按 schema 返回。"
      ].join("\n"),
      timeout: Number(process.env.OPC_PROJECT_RETRO_TIMEOUT_MS || 180000)
    });
    const result = JSON.parse(await fs.readFile(resultPath, "utf8"));
    const markdown = cleanText(result.markdown, 12000);
    const summary = cleanText(result.summary, 1000);
    if (!summary || markdown.length < 80) throw new Error("Codex 没有返回可用的项目复盘");
    return createIntakeDraft({
      title: `项目复盘：${project.name}`,
      content: `${markdown}\n\n> AI 整理摘要：${summary}`,
      projectId: project.id,
      sourcePath: `OPC项目 ${project.id}`,
      kind: "project_retrospective"
    });
  } finally {
    if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
  }
}

export async function createIntakeDraft(input, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const content = cleanText(input.content, 12000);
  if (!content) throw new Error("待蒸馏内容不能为空");
  const title = cleanText(input.title, 120) || "工作台待蒸馏记录";
  const sourcePath = cleanText(input.sourcePath, 500);
  const kind = cleanText(input.kind, 40) || "general";
  const fingerprint = crypto
    .createHash("sha256")
    .update(`${kind}\n${sourcePath}\n${title}\n${content}`)
    .digest("hex");
  const duplicate = state.intakeDrafts.find((item) =>
    item.fingerprint === fingerprint || (
      !item.fingerprint &&
      item.title === title &&
      item.content === content &&
      cleanText(item.sourcePath, 500) === sourcePath
    )
  );
  if (duplicate) return duplicate;
  const now = nowIso();
  const draft = {
    id: createId(),
    title,
    content,
    projectId: cleanText(input.projectId, 20),
    sourcePath,
    kind,
    fingerprint,
    status: "pending",
    promotedPath: "",
    error: "",
    createdAt: now,
    updatedAt: now
  };
  state.intakeDrafts.unshift(draft);
  await saveOpcState(state, workspaceId);
  return draft;
}

async function walkMarkdown(root, relative = "") {
  const current = path.join(root, relative);
  const entries = await fs.readdir(current, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const next = path.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...(await walkMarkdown(root, next)));
    if (entry.isFile() && entry.name.endsWith(".md")) files.push(next);
  }
  return files;
}

function parseFrontmatter(content) {
  if (!content.startsWith("---\n")) return {};
  const end = content.indexOf("\n---", 4);
  if (end < 0) return {};
  const result = {};
  for (const line of content.slice(4, end).split("\n")) {
    const index = line.indexOf(":");
    if (index < 1) continue;
    result[line.slice(0, index).trim()] = line.slice(index + 1).trim();
  }
  return result;
}

function isSafeKnowledgePath(relativePath) {
  const fileName = path.basename(relativePath);
  return (
    /^(01_|02_|03_|04_|05_|06_|07_|08_)/.test(relativePath) &&
    !relativePath.includes("/tests/") &&
    !["README.md", "AGENTS.md", "CLAUDE.md"].includes(fileName) &&
    !fileName.startsWith("_模板")
  );
}

function normalizeRelativeKnowledgePath(value) {
  const relativePath = path.normalize(cleanText(value, 500));
  if (!relativePath || path.isAbsolute(relativePath) || relativePath.startsWith("..") || relativePath.includes(`..${path.sep}`)) {
    throw new Error("知识库路径无效");
  }
  return relativePath;
}

function isPendingIntakePath(relativePath) {
  const normalized = normalizeRelativeKnowledgePath(relativePath);
  return normalized.startsWith(`${INTAKE_PENDING_DIR}${path.sep}`) && normalized.endsWith(".md");
}

function isFormalKnowledgePath(relativePath) {
  const normalized = normalizeRelativeKnowledgePath(relativePath);
  return /^(01_|02_|03_|04_|05_|06_|07_|08_)[^/]*\/.+\.md$/.test(normalized)
    && !["README.md", "AGENTS.md", "CLAUDE.md"].includes(path.basename(normalized));
}

function knowledgeReviewReason(document, content) {
  if (document.status === "review") return "待你复核";
  if (["pending", "unverified", "needs_review"].includes(document.status)) {
    return "待你确认";
  }
  if (["low", "unknown"].includes(document.evidenceLevel)) return "证据不足";
  if (/^#{1,6}\s*(待确认|待追问|知识缺口)/m.test(content)) return "待回答";
  if (document.status === "draft") return "草稿待确认";
  return "";
}

function knowledgeExcerpt(content, maxLength = 1200) {
  const frontmatterEnd = content.startsWith("---\n") ? content.indexOf("\n---", 4) : -1;
  const withoutFrontmatter = frontmatterEnd >= 0 ? content.slice(frontmatterEnd + 4) : content;
  const body = withoutFrontmatter
    .split("\n")
    .filter((line) => !/^#\s/.test(line) && !/^\s*- \[\[/.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return body.length > maxLength ? `${body.slice(0, maxLength).trim()}…` : body;
}

function extractReviewQuestions(document, content) {
  const items = [];
  let section = "待追问";
  for (const line of content.split("\n")) {
    const heading = line.match(/^##\s+(.+)/);
    if (heading) section = heading[1].trim();
    const question = line.match(/^\s*\d+[.)、]\s*(.+)/);
    if (!question) continue;
    items.push({
      id: `question:${document.relativePath}:${items.length + 1}`,
      kind: "question",
      title: question[1].trim(),
      path: document.path,
      relativePath: document.relativePath,
      module: section,
      moduleLabel: section,
      reason: "待回答",
      evidenceLevel: "unknown",
      status: "pending",
      nextAction: "在知识问诊中回答，确认后再更新对应知识文档",
      modifiedAt: document.modifiedAt
    });
  }
  return items;
}

export async function indexKnowledgeBase() {
  const root = knowledgeRoot();
  try {
    const relativePaths = await walkMarkdown(root);
    const documents = [];
    for (const relativePath of relativePaths) {
      const fullPath = path.join(root, relativePath);
      const stat = await fs.stat(fullPath);
      const content = await fs.readFile(fullPath, "utf8");
      const meta = parseFrontmatter(content);
      documents.push({
        path: fullPath,
        relativePath,
        module: relativePath.split(path.sep)[0],
        title: meta.title || path.basename(relativePath, ".md"),
        status: meta.status || "unknown",
        evidenceLevel: meta.evidence_level || "unknown",
        stability: meta.stability || "unknown",
        privacy: meta.privacy || "internal",
        nextAction: meta.next_action || "",
        safeForTaskContext: isSafeKnowledgePath(relativePath),
        modifiedAt: stat.mtime.toISOString(),
        excerpt: knowledgeExcerpt(content),
        searchText: `${relativePath}\n${meta.title || ""}\n${content}`.slice(0, 30000)
      });
    }
    const moduleCounts = Object.entries(MODULE_LABELS).map(([module, label]) => ({
      module,
      label,
      count: documents.filter((item) => item.module === module).length
    }));
    const pendingCount = documents.filter((item) =>
      item.relativePath.startsWith(`10_原始素材收件箱${path.sep}待整理`)
    ).length;
    const pendingIntakes = documents
      .filter((item) => item.relativePath.startsWith(`${INTAKE_PENDING_DIR}${path.sep}`))
      .map((item) => ({
        id: crypto.createHash("sha256").update(item.relativePath).digest("hex").slice(0, 12),
        title: item.title,
        relativePath: item.relativePath,
        excerpt: item.excerpt,
        modifiedAt: item.modifiedAt
      }));
    const reviewItems = documents
      .filter((item) => item.safeForTaskContext)
      .map((item) => {
        const reason = knowledgeReviewReason(item, item.searchText);
        if (!reason) return null;
        return {
          id: `document:${item.relativePath}`,
          kind: "document",
          title: item.title,
          path: item.path,
          relativePath: item.relativePath,
          module: item.module,
          moduleLabel: MODULE_LABELS[item.module] || item.module,
          reason,
          evidenceLevel: item.evidenceLevel,
          status: item.status,
          nextAction: item.nextAction || "打开来源继续核实",
          excerpt: item.excerpt,
          modifiedAt: item.modifiedAt
        };
      })
      .filter(Boolean);
    const questionsDocument = documents.find((item) =>
      item.relativePath.endsWith(`12_系统记录${path.sep}QUESTIONS_待追问问题.md`)
    );
    if (questionsDocument) {
      reviewItems.unshift(...extractReviewQuestions(questionsDocument, questionsDocument.searchText));
    }
    return {
      available: true,
      root,
      documents,
      moduleCounts,
      pendingCount,
      pendingIntakes,
      reviewItems,
      error: ""
    };
  } catch (error) {
    return {
      available: false,
      root,
      documents: [],
      moduleCounts: [],
      pendingCount: 0,
      pendingIntakes: [],
      reviewItems: [],
      error: String(error.message || error)
    };
  }
}

export async function getKnowledgeDocument(relativePath) {
  const index = await indexKnowledgeBase();
  if (!index.available) throw new Error(index.error || "知识库不可用");
  const document = index.documents.find(
    (item) => item.safeForTaskContext && item.relativePath === relativePath
  );
  if (!document) throw new Error("找不到可读取的知识文档");
  return { ...document, content: await fs.readFile(document.path, "utf8") };
}

export async function indexWorkspaceKnowledge(workspaceId) {
  const bundle = await getWorkspaceBundle(assertWorkspaceId(workspaceId));
  const items = (bundle.knowledgeItems || []).filter((item) => item.status !== "rejected");
  const labels = {
    user_profile: "认识我",
    cases: "代表案例",
    products: "懂我的业务",
    style: "学我的风格",
    workflows: "替我干活",
    source_materials: "原始素材"
  };
  const documents = items.map((item) => ({
    path: `workspace:${workspaceId}:${item.id}`,
    relativePath: "当前 workspace 内部知识",
    module: item.module,
    title: item.title,
    status: item.status,
    evidenceLevel: item.evidenceLevel || "unknown",
    stability: "stage",
    privacy: "private",
    safeForTaskContext: item.status === "confirmed",
    modifiedAt: item.updatedAt || item.createdAt,
    searchText: `${item.title}\n${item.content}`,
    content: `# ${item.title}\n\n${item.content}`
  }));
  return {
    available: true,
    root: "",
    documents,
    moduleCounts: Object.entries(labels).map(([module, label]) => ({
      module,
      label,
      count: items.filter((item) => item.module === module).length
    })),
    pendingCount: 0,
    pendingIntakes: [],
    reviewItems: items
      .filter((item) => item.status === "draft")
      .map((item) => ({
        ...item,
        kind: "workspace",
        moduleLabel: labels[item.module] || item.module,
        reason: "待确认"
      })),
    error: ""
  };
}

const FALLBACK_TASKS = [
  {
    title: "补齐当前项目关键资料",
    summary: "整理当前阶段缺失的背景、对象、约束和已有素材。",
    expectedOutput: "一份项目关键资料清单",
    acceptanceCriteria: "关键信息、缺口和资料位置都能被核对",
    priority: "high"
  },
  {
    title: "完成第一个可验收产物",
    summary: "围绕项目目标先交付一个最小但完整的结果。",
    expectedOutput: "一个可以直接审阅的阶段产物",
    acceptanceCriteria: "产物符合起始项目约定的完成标准",
    priority: "high"
  },
  {
    title: "复盘结果并确认下一阶段",
    summary: "记录本轮结果、问题和下一步，不让项目停在模糊状态。",
    expectedOutput: "一份简短复盘与下一阶段动作",
    acceptanceCriteria: "明确保留、调整和下一动作各是什么",
    priority: "normal"
  }
];

function taskProposalSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {
      tasks: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            summary: { type: "string" },
            expectedOutput: { type: "string" },
            acceptanceCriteria: { type: "string" },
            priority: { type: "string", enum: ["high", "normal", "low"] }
          },
          required: ["title", "summary", "expectedOutput", "acceptanceCriteria", "priority"],
          additionalProperties: false
        }
      }
    },
    required: ["tasks"],
    additionalProperties: false
  };
}

function validateTaskProposals(tasks) {
  if (!Array.isArray(tasks) || tasks.length !== 3) throw new Error("任务提案必须恰好三项");
  return tasks.map((task) => {
    const proposal = {
      title: cleanText(task.title, 180),
      summary: cleanText(task.summary, 500),
      expectedOutput: cleanText(task.expectedOutput, 800),
      acceptanceCriteria: cleanText(task.acceptanceCriteria, 800),
      priority: ["high", "normal", "low"].includes(task.priority) ? task.priority : "normal"
    };
    if (!proposal.title || !proposal.summary || !proposal.expectedOutput || !proposal.acceptanceCriteria) {
      throw new Error("任务提案字段不完整");
    }
    return proposal;
  });
}

export async function generateInitialTaskProposals(bundle) {
  let tempRoot;
  try {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "opc-onboarding-"));
    const schemaPath = path.join(tempRoot, "result.schema.json");
    const resultPath = path.join(tempRoot, "result.json");
    await atomicWrite(schemaPath, JSON.stringify(taskProposalSchema(), null, 2));
    await atomicWrite(
      path.join(tempRoot, "input.json"),
      JSON.stringify(
        {
          profile: {
            name: bundle.workspace.name,
            role: bundle.workspace.role,
            industry: bundle.workspace.industry,
            primaryGoal: bundle.workspace.primaryGoal
          },
          startProject: bundle.startProject,
          knowledge: (bundle.knowledgeItems || []).map(({ module, title, content }) => ({ module, title, content }))
        },
        null,
        2
      )
    );
    const args = [
      "exec", "-C", tempRoot, "-s", "workspace-write", "--ephemeral",
      "--skip-git-repo-check", "--color", "never", "--output-schema", schemaPath
    ];
    for (const override of CODEX_CONFIG_OVERRIDES) args.push("-c", override);
    args.push("--output-last-message", resultPath, "-");
    await runProcess(codexBinary(), args, {
      cwd: tempRoot,
      input: "只读取 input.json。围绕真实起始项目给出恰好三项连续、可验收的下一步任务。不要编造资料，只按 schema 返回。",
      timeout: Number(process.env.OPC_ONBOARDING_CODEX_TIMEOUT_MS || 15000)
    });
    const result = JSON.parse(await fs.readFile(resultPath, "utf8"));
    return validateTaskProposals(result.tasks);
  } catch {
    return FALLBACK_TASKS.map((task) => ({ ...task }));
  } finally {
    if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
  }
}

export async function finalizeWorkspaceOpc(workspaceId, bundle, taskProposals) {
  assertWorkspaceId(workspaceId);
  const filePath = statePath(workspaceId);
  if (await pathExists(filePath)) {
    const existing = await readOpcState(workspaceId);
    if (existing.onboardingKey === workspaceId && existing.projects.length && existing.tasks.length === 3) {
      return existing;
    }
  }
  const project = bundle.startProject || {};
  if (!project.name || !project.goal || !project.currentStage || !project.expectedOutput || !project.deadline) {
    throw new Error("起始项目信息不完整");
  }
  const proposals = validateTaskProposals(taskProposals);
  const now = nowIso();
  const projectId = `${workspaceId}-start`;
  const state = {
    schemaVersion: 3,
    workspace: {
      id: workspaceId,
      name: bundle.workspace.name,
      role: bundle.workspace.role,
      primaryGoal: bundle.workspace.primaryGoal,
      createdAt: bundle.workspace.createdAt || now,
      updatedAt: now
    },
    projects: [{
      id: projectId,
      name: cleanText(project.name, 120),
      goal: cleanText(project.goal, 600),
      workflow: "operations",
      status: "active",
      currentStage: cleanText(project.currentStage, 120),
      nextAction: proposals[0].title,
      startDate: localDate(),
      deadline: cleanText(project.deadline, 10),
      ownerId: workspaceId,
      closingAt: "",
      completedAt: "",
      closeoutSummary: "",
      closeoutSnapshot: null,
      createdAt: now,
      updatedAt: now
    }],
    tasks: proposals.map((proposal, index) => ({
      id: `${workspaceId}-task-${index + 1}`,
      projectId,
      title: proposal.title,
      summary: proposal.summary,
      kind: "general",
      status: "planned",
      priority: proposal.priority,
      dueAt: index === 0 ? localDate() : "",
      startDate: index === 0 ? localDate() : "",
      endDate: index === 0 ? localDate() : "",
      assigneeId: workspaceId,
      expectedOutput: proposal.expectedOutput,
      acceptanceCriteria: proposal.acceptanceCriteria,
      metrics: [{
        id: `${workspaceId}-metric-${index + 1}`,
        name: cleanText(proposal.acceptanceCriteria, 120) || "完成本项任务",
        operator: "gte",
        targetValue: 1,
        unit: "项",
        actualValue: null
      }],
      checklist: [{
        id: `${workspaceId}-check-${index + 1}`,
        title: cleanText(proposal.expectedOutput, 240) || proposal.summary,
        done: false,
        completedAt: ""
      }],
      blocker: index === 0 ? cleanText(project.blocker, 600) : "",
      knowledgeRefs: [],
      artifactPaths: [],
      createdAt: now,
      updatedAt: now
    })),
    runs: [],
    intakeDrafts: [],
    distillationBatches: [],
    onboardingKey: workspaceId,
    members: [{ id: workspaceId, name: bundle.workspace.name, email: "", role: "owner" }],
    taskDependencies: [],
    comments: [],
    notifications: []
  };
  await atomicWrite(filePath, JSON.stringify(state, null, 2));
  return state;
}

function searchTerms(task, project) {
  const workflowTerms = {
    content: ["内容", "文案", "口播", "选题", "风格", "对标"],
    product: ["产品", "用户", "交付", "定价"],
    delivery: ["直播", "训练营", "交付", "转化"],
    operations: ["项目", "工作流", "SOP", "复盘"]
  };
  const text = [
    task.title,
    task.summary,
    ...(task.checklist || []).map((item) => item.title),
    ...(task.metrics || []).map((metric) => `${metric.name} ${metric.targetValue}${metric.unit}`),
    task.expectedOutput,
    task.acceptanceCriteria,
    project.goal,
    project.nextAction
  ].join(" ");
  const chunks = text.match(/[\p{Letter}\p{Number}]{2,}/gu) || [];
  return [...new Set([...(workflowTerms[task.kind] || []), ...(workflowTerms[project.workflow] || []), ...chunks])];
}

function selectKnowledgeDocuments(index, task, project, limit = 5) {
  if (!index.available) return [];
  const terms = searchTerms(task, project);
  const scored = index.documents
    .filter((item) => item.safeForTaskContext)
    .map((item) => ({
      item,
      score: terms.reduce(
        (total, term) =>
          total +
          (item.relativePath.includes(term) ? 4 : 0) +
          (item.title.includes(term) ? 3 : 0) +
          (item.searchText.includes(term) ? 1 : 0),
        item.evidenceLevel === "high" ? 1 : 0
      )
    }))
    .sort((a, b) => b.score - a.score || b.item.modifiedAt.localeCompare(a.item.modifiedAt));
  return scored.filter((row) => row.score > 1).slice(0, limit).map((row) => row.item);
}

async function readRepoContext(task) {
  if (task.kind !== "content") return [];
  const names = ["WORKFLOW.md", "audience.md", "script_patterns.md", "rubric_notes.md"];
  const refs = [];
  for (const name of names) {
    const fullPath = path.join(projectRoot(), name);
    if (await pathExists(fullPath)) {
      refs.push({
        path: fullPath,
        relativePath: name,
        title: name,
        module: "content_workflow"
      });
    }
  }
  return refs;
}

function codexSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {
      summary: { type: "string" },
      artifact: { type: "string" },
      suggested_task_status: {
        type: "string",
        enum: ["in_progress", "review", "done"]
      },
      citations: { type: "array", items: { type: "string" } },
      knowledge_gap: { type: "boolean" },
      message: { type: "string" }
    },
    required: [
      "summary",
      "artifact",
      "suggested_task_status",
      "citations",
      "knowledge_gap",
      "message"
    ],
    additionalProperties: false
  };
}

function runProcess(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: process.env,
      stdio: ["pipe", "pipe", "pipe"]
    });
    let output = "";
    let errorOutput = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error("Codex 执行超时"));
    }, options.timeout || 600000);
    child.stdout.on("data", (chunk) => {
      output = `${output}${chunk}`.slice(-12000);
    });
    child.stderr.on("data", (chunk) => {
      errorOutput = `${errorOutput}${chunk}`.slice(-12000);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ output, errorOutput });
      else reject(new Error(errorOutput || output || `Codex 退出码 ${code}`));
    });
    child.stdin.end(options.input || "");
  });
}

async function prepareCodexContext(tempRoot, task, project, knowledgeDocs, repoRefs) {
  const contextDir = path.join(tempRoot, "context");
  await ensureDir(contextDir);
  const manifest = [];
  let index = 0;
  for (const reference of [...knowledgeDocs, ...repoRefs]) {
    index += 1;
    const destination = path.join(contextDir, `${String(index).padStart(2, "0")}.md`);
    const content = reference.content
      ? String(reference.content).slice(0, 16000)
      : (await fs.readFile(reference.path, "utf8")).slice(0, 16000);
    await fs.writeFile(destination, content, "utf8");
    manifest.push({
      file: path.relative(tempRoot, destination),
      sourcePath: reference.path,
      title: reference.title,
      module: reference.module
    });
  }
  await atomicWrite(
    path.join(tempRoot, "input", "task.json"),
    JSON.stringify({ project, task, context: manifest }, null, 2)
  );
  return manifest;
}

function validateCodexResult(result, allowedPaths) {
  if (!result || typeof result !== "object") throw new Error("Codex 返回格式无效");
  const artifact = cleanText(result.artifact, 50000);
  const summary = cleanText(result.summary, 3000);
  if (!artifact || !summary) throw new Error("Codex 未返回有效产物");
  const citations = Array.isArray(result.citations)
    ? result.citations.filter((item) => allowedPaths.has(item))
    : [];
  return {
    summary,
    artifact,
    suggestedTaskStatus: ["in_progress", "review", "done"].includes(
      result.suggested_task_status
    )
      ? result.suggested_task_status
      : "review",
    citations,
    knowledgeGap: Boolean(result.knowledge_gap) || citations.length === 0,
    message: cleanText(result.message, 3000)
  };
}

export async function runTaskWithCodex(taskId, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const task = state.tasks.find((item) => item.id === taskId);
  const project = state.projects.find((item) => item.id === task?.projectId);
  if (!task || !project) throw new Error("找不到要执行的任务");
  const run = {
    id: createId(),
    taskId,
    action: task.kind === "content" ? "content_draft" : "task_artifact",
    status: "running",
    inputRefs: [],
    summary: "",
    artifact: "",
    artifactPath: "",
    suggestedTaskStatus: "review",
    knowledgeGap: false,
    message: "",
    error: "",
    acceptedAt: "",
    createdAt: nowIso(),
    completedAt: ""
  };
  state.runs.unshift(run);
  await saveOpcState(state, workspaceId);

  let tempRoot;
  try {
    const knowledge = workspaceId
      ? await indexWorkspaceKnowledge(workspaceId)
      : await indexKnowledgeBase();
    const knowledgeDocs = selectKnowledgeDocuments(knowledge, task, project, 5);
    const repoRefs = workspaceId ? [] : await readRepoContext(task);
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "vanya-opc-"));
    const manifest = await prepareCodexContext(
      tempRoot,
      task,
      project,
      knowledgeDocs,
      repoRefs
    );
    const schemaPath = path.join(tempRoot, "result.schema.json");
    const resultPath = path.join(tempRoot, "result.json");
    await atomicWrite(schemaPath, JSON.stringify(codexSchema(), null, 2));
    const args = [
      "exec",
      "-C",
      tempRoot,
      "-s",
      "workspace-write",
      "--ephemeral",
      "--skip-git-repo-check",
      "--color",
      "never",
      "--output-schema",
      schemaPath
    ];
    for (const override of CODEX_CONFIG_OVERRIDES) args.push("-c", override);
    args.push("--output-last-message", resultPath, "-");
    const prompt = [
      "你是 Vanya OPC 工作台的任务执行助手。",
      "只读取 input/task.json 与 context/，不要访问临时目录之外的文件。",
      "根据任务说明、完成项和数据指标生成一份可审阅的 Markdown 产物。",
      "所有事实性判断必须引用 input/task.json manifest 中的 sourcePath；引用必须原样返回。",
      "如果资料不足，knowledge_gap=true，并明确缺什么，不要补写成事实。",
      "不要修改真实任务、知识库或内容工作流。只按输出 schema 回复。",
      task.kind === "content"
        ? "这是内容任务：产物应是一篇可继续进入预测流程的完整脚本，不要伪造发布数据。"
        : "这是项目任务：产物应直接帮助完成当前任务，而不是泛泛讲方法。"
    ].join("\n");
    await runProcess(codexBinary(), args, {
      cwd: tempRoot,
      input: prompt,
      timeout: Number(process.env.OPC_CODEX_TIMEOUT_MS || 600000)
    });
    const rawResult = JSON.parse(await fs.readFile(resultPath, "utf8"));
    const validated = validateCodexResult(
      rawResult,
      new Set(manifest.map((item) => item.sourcePath))
    );
    const latest = await readOpcState(workspaceId);
    const storedRun = latest.runs.find((item) => item.id === run.id);
    Object.assign(storedRun, validated, {
      status: "proposed",
      inputRefs: manifest.map((item) => item.sourcePath),
      completedAt: nowIso()
    });
    pushNotification(latest, { userId: task.assigneeId || project.ownerId || latest.members[0]?.id, type: "codex_completed", title: "Codex 候选产物已完成", body: task.title, targetType: "run", targetId: storedRun.id, dedupeKey: `run:${storedRun.id}:proposed` });
    await saveOpcState(latest, workspaceId);
    return storedRun;
  } catch (error) {
    const latest = await readOpcState(workspaceId);
    const storedRun = latest.runs.find((item) => item.id === run.id);
    if (storedRun) {
      storedRun.status = "failed";
      storedRun.error = cleanText(error.message || error, 3000);
      storedRun.completedAt = nowIso();
      pushNotification(latest, { userId: task.assigneeId || project.ownerId || latest.members[0]?.id, type: "codex_failed", title: "Codex 执行失败", body: task.title, targetType: "run", targetId: storedRun.id, dedupeKey: `run:${storedRun.id}:failed` });
    }
    await saveOpcState(latest, workspaceId);
    return storedRun;
  } finally {
    if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
  }
}

function contentDraftPath(task, artifact, workspaceId = "") {
  const digest = crypto.createHash("sha256").update(artifact).digest("hex").slice(0, 12);
  return path.join(
    workspaceId ? path.join(dataRoot(workspaceId), "artifacts") : path.join(projectRoot(), "scripts"),
    `${localDate()}_${digest}_${safeSlug(task.title)}.md`
  );
}

export async function acceptRun(runId, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const run = state.runs.find((item) => item.id === runId);
  const task = state.tasks.find((item) => item.id === run?.taskId);
  if (!run || !task || run.status !== "proposed") throw new Error("该产物不可采用");
  const destination =
    run.action === "content_draft"
      ? contentDraftPath(task, run.artifact, workspaceId)
      : path.join(dataRoot(workspaceId), "artifacts", `${run.id}-${safeSlug(task.title)}.md`);
  if (!(await pathExists(destination))) {
    await atomicWrite(destination, `${run.artifact.trim()}\n`);
  }
  run.status = "accepted";
  run.artifactPath = destination;
  run.acceptedAt = nowIso();
  task.status = "review";
  task.artifactPaths = [...new Set([...(task.artifactPaths || []), destination])];
  task.updatedAt = nowIso();
  reconcileProjectStatuses(state);
  await saveOpcState(state, workspaceId);
  return run;
}

function frontmatterValue(value) {
  return cleanText(value, 300).replace(/\r?\n/g, " ");
}

function updateFrontmatter(content, fields, defaults = {}) {
  let body = content;
  let lines = [];
  if (content.startsWith("---\n")) {
    const end = content.indexOf("\n---", 4);
    if (end >= 0) {
      lines = content.slice(4, end).split("\n");
      body = content.slice(end + 4).replace(/^\n/, "");
    }
  }
  const values = new Map();
  const order = [];
  for (const line of lines) {
    const separator = line.indexOf(":");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    values.set(key, line.slice(separator + 1).trim());
    order.push(key);
  }
  for (const [key, value] of Object.entries(defaults)) {
    if (!values.has(key)) {
      values.set(key, frontmatterValue(value));
      order.push(key);
    }
  }
  for (const [key, value] of Object.entries(fields)) {
    if (!values.has(key)) order.push(key);
    values.set(key, frontmatterValue(value));
  }
  return `---\n${order.map((key) => `${key}: ${values.get(key)}`).join("\n")}\n---\n\n${body}`;
}

async function runCommand(command, args, cwd, timeout = 120000) {
  return runProcess(command, args, { cwd, timeout, input: "" });
}

async function commitKnowledgeDocuments(changes, changelogText) {
  const root = knowledgeRoot();
  const refreshScript = path.join(root, "scripts", "kb_status.py");
  if (!(await pathExists(refreshScript))) throw new Error("知识库刷新脚本不存在");
  const changelogPath = path.join(root, "12_系统记录", "CHANGELOG.md");
  const previousChangelog = await pathExists(changelogPath)
    ? await fs.readFile(changelogPath, "utf8")
    : "";
  const nextChangelog = `${previousChangelog.trimEnd()}\n\n- ${localDate()}：${changelogText}\n`;
  try {
    for (const change of changes) await atomicWrite(change.document.path, change.nextContent);
    await atomicWrite(changelogPath, nextChangelog);
    await runCommand(process.env.OPC_PYTHON || "python3", [refreshScript], root);
  } catch (error) {
    for (const change of changes) await atomicWrite(change.document.path, change.previousContent);
    await atomicWrite(changelogPath, previousChangelog);
    try {
      await runCommand(process.env.OPC_PYTHON || "python3", [refreshScript], root);
    } catch {}
    throw error;
  }
}

async function commitKnowledgeDocument(document, previousContent, nextContent, changelogText) {
  return commitKnowledgeDocuments([{ document, previousContent, nextContent }], changelogText);
}

function reviewedFrontmatter(document, content, extra = {}) {
  const evidenceLevel = ["low", "unknown"].includes(document.evidenceLevel)
    ? "medium"
    : document.evidenceLevel;
  return updateFrontmatter(content, {
    status: "done",
    evidence_level: evidenceLevel,
    last_updated: localDate(),
    reviewed_at: nowIso(),
    reviewed_via: "OPC工作台",
    ...extra
  }, {
    module: document.module,
    title: document.title,
    source: "Vanya在OPC工作台确认"
  });
}

export async function confirmKnowledgeDocuments(relativePaths) {
  const paths = [...new Set((relativePaths || []).map((item) => cleanText(item, 500)).filter(Boolean))];
  if (!paths.length) throw new Error("请至少选择一篇草稿文档");
  if (paths.length > 100) throw new Error("单次最多批量确认 100 篇文档");
  const documents = await Promise.all(paths.map(getKnowledgeDocument));
  if (documents.some((document) => document.status !== "draft")) throw new Error("批量复核只允许处理草稿文档");
  await commitKnowledgeDocuments(
    documents.map((document) => ({
      document,
      previousContent: document.content,
      nextContent: reviewedFrontmatter(document, document.content)
    })),
    documents.length === 1
      ? `Vanya 在 OPC 工作台确认文档《${documents[0].title}》内容无误，状态更新为 done。`
      : `Vanya 在 OPC 工作台批量确认 ${documents.length} 篇文档内容无误，状态更新为 done：${documents.map((document) => `《${document.title}》`).join("、")}。`
  );

  const state = await ensureOpcState();
  let stateChanged = false;
  const confirmedPaths = new Set(documents.map((document) => document.relativePath));
  for (const draft of state.intakeDrafts) {
    const matchesSource = confirmedPaths.has(draft.sourcePath)
      || [...confirmedPaths].some((relativePath) => draft.content.includes(`来源：${relativePath}`));
    const isNoChangeReview = /(?:当前内容确认无误|^没问题$|整体准确)/m.test(draft.content);
    if (matchesSource && isNoChangeReview && draft.status === "pending") {
      draft.status = "distilled";
      draft.resolvedAt = nowIso();
      stateChanged = true;
    }
  }
  if (stateChanged) await saveOpcState(state);
  return documents.map((document) => ({ ...document, status: "done" }));
}

export async function confirmKnowledgeDocument(relativePath) {
  return (await confirmKnowledgeDocuments([relativePath]))[0];
}

function directKnowledgeRevision(content, instruction) {
  const replacements = [];
  const quoted = /[“\"]([^”\"]+)[”\"]\s*(?:改成|改为|替换为)\s*[“\"]([^”\"]+)[”\"]/g;
  for (const match of instruction.matchAll(quoted)) replacements.push([match[1], match[2]]);
  const correction = instruction.match(/是\s*([^，。；;]+)\s*[，,]\s*不是\s*([^，。；;]+)/);
  if (correction) replacements.push([correction[2].trim(), correction[1].trim()]);
  if (!replacements.length) return "";
  let revised = content;
  for (const [from, to] of replacements) {
    if (!from || from === to || !revised.includes(from)) throw new Error(`原文中找不到要修改的内容：${from}`);
    revised = revised.replaceAll(from, to);
  }
  return revised === content ? "" : revised;
}

function knowledgeRevisionSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {
      revised_markdown: { type: "string" },
      summary: { type: "string" }
    },
    required: ["revised_markdown", "summary"],
    additionalProperties: false
  };
}

async function generateKnowledgeRevision(document, instruction) {
  const direct = directKnowledgeRevision(document.content, instruction);
  if (direct) return direct;
  let tempRoot;
  try {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "opc-knowledge-revision-"));
    const schemaPath = path.join(tempRoot, "result.schema.json");
    const resultPath = path.join(tempRoot, "result.json");
    await atomicWrite(schemaPath, JSON.stringify(knowledgeRevisionSchema(), null, 2));
    await atomicWrite(path.join(tempRoot, "original.md"), document.content);
    await atomicWrite(path.join(tempRoot, "instruction.txt"), instruction);
    const args = [
      "exec", "-C", tempRoot, "-s", "workspace-write", "--ephemeral",
      "--skip-git-repo-check", "--color", "never", "--output-schema", schemaPath
    ];
    for (const override of CODEX_CONFIG_OVERRIDES) args.push("-c", override);
    args.push("--output-last-message", resultPath, "-");
    await runProcess(codexBinary(), args, {
      cwd: tempRoot,
      input: [
        "只读取 original.md 和 instruction.txt。",
        "严格按用户修改意见编辑原 Markdown；保留未要求修改的内容、标题层级和 frontmatter。",
        "不要补写事实，不要删减无关段落。返回修改后的完整 Markdown 和一句修改摘要。"
      ].join("\n"),
      timeout: Number(process.env.OPC_KNOWLEDGE_REVISION_TIMEOUT_MS || 120000)
    });
    const result = JSON.parse(await fs.readFile(resultPath, "utf8"));
    const revised = String(result.revised_markdown || "").trim();
    if (!revised || revised === document.content.trim() || revised.length < document.content.length * 0.6) {
      throw new Error("没有生成可安全写回的修改结果");
    }
    return revised;
  } finally {
    if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
  }
}

export async function reviseKnowledgeDocument(relativePath, instruction) {
  const document = await getKnowledgeDocument(cleanText(relativePath, 500));
  const revision = cleanText(instruction, 4000);
  if (!revision) throw new Error("修改意见不能为空");
  const revisedContent = await generateKnowledgeRevision(document, revision);
  const nextContent = reviewedFrontmatter(document, revisedContent, {
    revision_note: revision
  });
  await commitKnowledgeDocument(
    document,
    document.content,
    nextContent,
    `Vanya 在 OPC 工作台按修改意见更新文档《${document.title}》，并完成复核。`
  );
  return { ...document, status: "done", revision };
}

export async function promoteIntakeDraft(intakeId, workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const draft = state.intakeDrafts.find((item) => item.id === intakeId);
  if (!draft || draft.status === "promoted") return draft;
  if (workspaceId) throw new Error("新 workspace 只能在知识确认页处理自己的知识");
  const duplicate = state.intakeDrafts.find((item) =>
    item.id !== draft.id &&
    item.status === "promoted" &&
    (item.fingerprint
      ? item.fingerprint === draft.fingerprint
      : item.title === draft.title && item.content === draft.content) &&
    item.promotedPath
  );
  if (duplicate) {
    draft.status = "promoted";
    draft.promotedPath = duplicate.promotedPath;
    draft.error = "";
    draft.updatedAt = nowIso();
    await saveOpcState(state, workspaceId);
    return draft;
  }
  const root = knowledgeRoot();
  const destination = path.join(
    root,
    "10_原始素材收件箱",
    "待整理",
    `${localDate().replaceAll("-", "")}_${safeSlug(draft.title)}_${draft.id}.md`
  );
  const changelog = path.join(root, "12_系统记录", "CHANGELOG.md");
  const previousChangelog = await pathExists(changelog) ? await fs.readFile(changelog, "utf8") : "";
  let createdDestination = false;
  try {
    const isNew = !(await pathExists(destination));
    if (isNew) {
      const body = [
        "---",
        "module: 10_原始素材收件箱",
        `title: ${frontmatterValue(draft.title)}`,
        "status: draft",
        "evidence_level: low",
        `last_updated: ${localDate()}`,
        "next_action: Vanya确认归档模块和可复用结论",
        `source: OPC工作台 ${draft.id}`,
        "privacy: private",
        "stability: stage",
        "---",
        "",
        `# ${draft.title}`,
        "",
        "## 来源与可信度",
        "",
        "- 来源：Vanya 在 OPC 个人工作台中主动记录。",
        "- 当前是待蒸馏原始判断，尚未完成事实核验和模块归档。",
        "",
        "## 原始记录",
        "",
        draft.content,
        "",
        "## 待确认",
        "",
        "- 这条记录应进入哪个知识模块？",
        "- 哪些内容属于稳定方法，哪些只适用于当前项目阶段？",
        ""
      ].join("\n");
      await atomicWrite(destination, body);
      createdDestination = true;
      await atomicWrite(changelog, `${previousChangelog.trimEnd()}\n\n- ${localDate()}：OPC 工作台新增 1 条待蒸馏记录：${draft.title}。\n`);
    }
    const refreshScript = path.join(root, "scripts", "kb_status.py");
    if (!(await pathExists(refreshScript))) throw new Error("知识库刷新脚本不存在");
    await runCommand(process.env.OPC_PYTHON || "python3", [refreshScript], root);
    draft.status = "promoted";
    draft.promotedPath = destination;
    draft.error = "";
    draft.updatedAt = nowIso();
  } catch (error) {
    if (createdDestination) await fs.rm(destination, { force: true });
    await atomicWrite(changelog, previousChangelog);
    const refreshScript = path.join(root, "scripts", "kb_status.py");
    if (await pathExists(refreshScript)) {
      try { await runCommand(process.env.OPC_PYTHON || "python3", [refreshScript], root); } catch {}
    }
    const message = cleanText(error.message || error, 2000);
    draft.error = /EPERM|EACCES|operation not permitted|permission denied/i.test(message)
      ? "当前 OPC 服务没有知识库写权限，请从正常本机终端启动后重试。"
      : message;
    draft.status = "failed";
    draft.updatedAt = nowIso();
  }
  await saveOpcState(state, workspaceId);
  return draft;
}

export async function promoteIntakeDrafts(intakeIds, workspaceId = "") {
  const results = [];
  for (const intakeId of [...new Set(intakeIds)].filter(Boolean)) {
    results.push(await promoteIntakeDraft(intakeId, workspaceId));
  }
  return results;
}

function distillationSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {
      proposals: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          properties: {
            source_path: { type: "string" },
            target_path: { type: "string" },
            operation: { type: "string", enum: ["create", "update"] },
            markdown: { type: "string" },
            summary: { type: "string" },
            evidence_level: { type: "string", enum: ["low", "medium", "high"] }
          },
          required: ["source_path", "target_path", "operation", "markdown", "summary", "evidence_level"],
          additionalProperties: false
        }
      }
    },
    required: ["proposals"],
    additionalProperties: false
  };
}

function validateDistillationProposals(rawProposals, sourcePaths) {
  if (!Array.isArray(rawProposals) || rawProposals.length !== sourcePaths.length) {
    throw new Error("Codex 必须为每份来源返回一条提案");
  }
  const allowedSources = new Set(sourcePaths);
  const seenSources = new Set();
  const proposals = rawProposals.map((raw) => {
    const sourcePath = normalizeRelativeKnowledgePath(raw.source_path);
    const targetPath = normalizeRelativeKnowledgePath(raw.target_path);
    const operation = raw.operation === "update" ? "update" : "create";
    const markdown = cleanText(raw.markdown, 100000);
    const summary = cleanText(raw.summary, 2000);
    if (!allowedSources.has(sourcePath) || seenSources.has(sourcePath)) throw new Error("提案来源重复或越界");
    if (!isFormalKnowledgePath(targetPath)) throw new Error(`正式知识目标越界：${targetPath}`);
    if (!markdown || !summary) throw new Error("提案缺少完整 Markdown 或修改摘要");
    seenSources.add(sourcePath);
    return {
      id: createId(),
      sourcePath,
      targetPath,
      operation,
      markdown: updateFrontmatter(markdown, {
        module: targetPath.split(path.sep)[0],
        status: "draft",
        evidence_level: ["low", "medium", "high"].includes(raw.evidence_level) ? raw.evidence_level : "low",
        last_updated: localDate(),
        source: sourcePath
      }),
      summary,
      evidenceLevel: ["low", "medium", "high"].includes(raw.evidence_level) ? raw.evidence_level : "low",
      decision: "pending",
      rejectionReason: ""
    };
  });
  return proposals;
}

export async function listPendingKnowledgeIntakes() {
  const index = await indexKnowledgeBase();
  if (!index.available) throw new Error(index.error || "知识库不可用");
  return index.pendingIntakes;
}

export async function startDistillationBatch(sourcePaths) {
  const uniqueSources = [...new Set((sourcePaths || []).map(normalizeRelativeKnowledgePath))];
  if (!uniqueSources.length || uniqueSources.some((relativePath) => !isPendingIntakePath(relativePath))) {
    throw new Error("请至少选择一份真实待整理素材");
  }
  const root = knowledgeRoot();
  for (const relativePath of uniqueSources) {
    if (!(await pathExists(path.join(root, relativePath)))) throw new Error(`待整理素材不存在：${relativePath}`);
  }
  const state = await ensureOpcState();
  const duplicate = state.distillationBatches.find((batch) =>
    ["running", "ready"].includes(batch.status) && uniqueSources.some((source) => batch.sourcePaths?.includes(source))
  );
  if (duplicate?.status === "ready") return duplicate;
  if (duplicate) throw new Error("选中的素材正在生成提案，请稍后刷新");
  const batch = {
    id: createId(),
    sourcePaths: uniqueSources,
    status: "running",
    proposals: [],
    error: "",
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
  state.distillationBatches.unshift(batch);
  await saveOpcState(state);

  let tempRoot;
  try {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "opc-distillation-"));
    const sourceDir = path.join(tempRoot, "sources");
    const contextDir = path.join(tempRoot, "context");
    await ensureDir(sourceDir);
    await ensureDir(contextDir);
    const sourceManifest = [];
    const sourceTexts = [];
    for (const [index, relativePath] of uniqueSources.entries()) {
      const file = path.join(sourceDir, `${String(index + 1).padStart(2, "0")}.md`);
      const sourceText = await fs.readFile(path.join(root, relativePath), "utf8");
      sourceTexts.push(sourceText);
      await atomicWrite(file, sourceText);
      sourceManifest.push({ file: path.relative(tempRoot, file), sourcePath: relativePath });
    }
    const knowledge = await indexKnowledgeBase();
    const terms = [...new Set(sourceTexts.join("\n").match(/[\p{Letter}\p{Number}]{2,}/gu) || [])].slice(0, 80);
    const related = knowledge.documents
      .filter((item) => item.safeForTaskContext)
      .map((item) => ({ item, score: terms.reduce((total, term) => total + (item.searchText.includes(term) ? 1 : 0), 0) }))
      .sort((a, b) => b.score - a.score || b.item.modifiedAt.localeCompare(a.item.modifiedAt))
      .slice(0, 5)
      .map((row) => row.item);
    const contextManifest = [];
    for (const [index, document] of related.entries()) {
      const file = path.join(contextDir, `${String(index + 1).padStart(2, "0")}.md`);
      await atomicWrite(file, await fs.readFile(document.path, "utf8"));
      contextManifest.push({ file: path.relative(tempRoot, file), targetPath: document.relativePath });
    }
    await atomicWrite(path.join(tempRoot, "input.json"), JSON.stringify({
      sources: sourceManifest,
      existingDocuments: contextManifest,
      moduleMap: MODULE_LABELS,
      rules: { allowedModules: Object.keys(MODULE_LABELS), defaultStatus: "draft", doNotInvent: true }
    }, null, 2));
    const schemaPath = path.join(tempRoot, "result.schema.json");
    const resultPath = path.join(tempRoot, "result.json");
    await atomicWrite(schemaPath, JSON.stringify(distillationSchema(), null, 2));
    const args = [
      "exec", "-C", tempRoot, "-s", "workspace-write", "--ephemeral",
      "--skip-git-repo-check", "--color", "never", "--output-schema", schemaPath
    ];
    for (const override of CODEX_CONFIG_OVERRIDES) args.push("-c", override);
    args.push("--output-last-message", resultPath, "-");
    await runProcess(codexBinary(), args, {
      cwd: tempRoot,
      input: [
        "只读取 input.json、sources/ 和 context/。",
        "每份来源恰好返回一条可人工确认的知识整理提案。",
        "目标只能是 01–08 模块；没有证据的判断保留为待确认，不得补写成事实。",
        "update 必须返回目标文档的完整 Markdown；create 也必须返回完整 Markdown。",
        "只按 schema 返回。"
      ].join("\n"),
      timeout: Number(process.env.OPC_DISTILLATION_TIMEOUT_MS || 300000)
    });
    const result = JSON.parse(await fs.readFile(resultPath, "utf8"));
    const proposals = validateDistillationProposals(result.proposals, uniqueSources);
    for (const proposal of proposals) {
      const exists = await pathExists(path.join(root, proposal.targetPath));
      if (proposal.operation === "update" && !exists) throw new Error(`待更新文档不存在：${proposal.targetPath}`);
      if (proposal.operation === "create" && exists) throw new Error(`新建目标已存在：${proposal.targetPath}`);
    }
    const latest = await readOpcState();
    const stored = latest.distillationBatches.find((item) => item.id === batch.id);
    Object.assign(stored, { status: "ready", proposals, updatedAt: nowIso() });
    await saveOpcState(latest);
    return stored;
  } catch (error) {
    const latest = await readOpcState();
    const stored = latest.distillationBatches.find((item) => item.id === batch.id);
    if (stored) Object.assign(stored, { status: "failed", error: cleanText(error.message || error, 3000), updatedAt: nowIso() });
    await saveOpcState(latest);
    return stored;
  } finally {
    if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
  }
}

async function archiveDestination(directory, sourcePath, batchId) {
  const parsed = path.parse(sourcePath);
  const destinationDir = path.join(knowledgeRoot(), directory);
  await ensureDir(destinationDir);
  return path.join(destinationDir, `${parsed.name}_${batchId}${parsed.ext}`);
}

async function findArchivedIntake(sourcePath) {
  const parsed = path.parse(sourcePath);
  for (const directory of [INTAKE_DISTILLED_DIR, INTAKE_DEFERRED_DIR]) {
    const archiveDir = path.join(knowledgeRoot(), directory);
    let names = [];
    try { names = await fs.readdir(archiveDir); } catch { continue; }
    const name = names.find((item) => item === parsed.base || (item.startsWith(`${parsed.name}_`) && item.endsWith(parsed.ext)));
    if (name) return { directory, path: path.join(archiveDir, name) };
  }
  return null;
}

export async function applyDistillationBatch(batchId, decisions) {
  const state = await ensureOpcState();
  const batch = state.distillationBatches.find((item) => item.id === batchId);
  if (!batch || batch.status !== "ready") throw new Error("整理批次当前不可应用");
  const decisionMap = new Map((decisions || []).map((item) => [item.proposalId, item]));
  const selected = batch.proposals.filter((proposal) => ["apply", "defer"].includes(decisionMap.get(proposal.id)?.decision));
  if (!selected.length) throw new Error("至少选择一条提案应用或暂不处理");
  const root = knowledgeRoot();
  const actionable = [];
  for (const proposal of selected) {
    const sourcePath = normalizeRelativeKnowledgePath(proposal.sourcePath);
    if (await pathExists(path.join(root, sourcePath))) {
      actionable.push(proposal);
      continue;
    }
    const archived = await findArchivedIntake(sourcePath);
    if (!archived) throw new Error(`来源已不存在：${sourcePath}`);
    proposal.decision = "superseded";
    proposal.reconciledStatus = archived.directory === INTAKE_DISTILLED_DIR ? "distilled" : "deferred";
    proposal.rejectionReason = `来源已在${path.basename(archived.directory)}目录，本批次未重复处理`;
    proposal.decidedAt = nowIso();
  }
  const appliedTargets = actionable.filter((proposal) => decisionMap.get(proposal.id).decision === "apply").map((proposal) => proposal.targetPath);
  if (new Set(appliedTargets).size !== appliedTargets.length) throw new Error("同一批次不能同时写入同一目标文档");

  if (!actionable.length) {
    batch.status = batch.proposals.every((proposal) => proposal.decision !== "pending") ? "completed" : "ready";
    batch.updatedAt = nowIso();
    await saveOpcState(state);
    return batch;
  }
  const refreshScript = path.join(root, "scripts", "kb_status.py");
  if (!(await pathExists(refreshScript))) throw new Error("知识库刷新脚本不存在");
  const changelogPath = path.join(root, "12_系统记录", "CHANGELOG.md");
  const previousChangelog = await pathExists(changelogPath) ? await fs.readFile(changelogPath, "utf8") : "";
  const snapshots = [];
  const moves = [];
  try {
    for (const proposal of actionable) {
      const decision = decisionMap.get(proposal.id);
      const sourcePath = normalizeRelativeKnowledgePath(proposal.sourcePath);
      const source = path.join(root, sourcePath);
      if (!isPendingIntakePath(sourcePath) || !(await pathExists(source))) throw new Error(`来源已不存在：${sourcePath}`);
      if (decision.decision === "apply") {
        const targetPath = normalizeRelativeKnowledgePath(proposal.targetPath);
        if (!isFormalKnowledgePath(targetPath)) throw new Error(`正式知识目标越界：${targetPath}`);
        const target = path.join(root, targetPath);
        const existed = await pathExists(target);
        if (proposal.operation === "update" && !existed) throw new Error(`待更新文档不存在：${targetPath}`);
        if (proposal.operation === "create" && existed) throw new Error(`新建目标已存在：${targetPath}`);
        snapshots.push({ path: target, existed, content: existed ? await fs.readFile(target, "utf8") : "" });
        const editedMarkdown = cleanText(decision.markdown, 100000) || proposal.markdown;
        await atomicWrite(target, updateFrontmatter(editedMarkdown, {
          module: targetPath.split(path.sep)[0], status: "draft", evidence_level: proposal.evidenceLevel,
          last_updated: localDate(), source: sourcePath
        }));
      }
      const destination = await archiveDestination(
        decision.decision === "apply" ? INTAKE_DISTILLED_DIR : INTAKE_DEFERRED_DIR,
        sourcePath,
        batch.id
      );
      await fs.rename(source, destination);
      moves.push({ source, destination });
      proposal.decision = decision.decision === "apply" ? "applied" : "deferred";
      proposal.rejectionReason = decision.decision === "defer" ? cleanText(decision.reason, 1000) || "本轮暂不处理" : "";
      proposal.decidedAt = nowIso();
    }
    const summary = actionable.map((proposal) => `${proposal.decision === "applied" ? "整理" : "暂不处理"}《${path.basename(proposal.sourcePath, ".md")}》`).join("；");
    await atomicWrite(changelogPath, `${previousChangelog.trimEnd()}\n\n- ${localDate()}：OPC 手动蒸馏批次 ${batch.id}，${summary}。\n`);
    await runCommand(process.env.OPC_PYTHON || "python3", [refreshScript], root);
    for (const draft of state.intakeDrafts) {
      const proposal = selected.find((item) => draft.promotedPath === path.join(root, item.sourcePath));
      if (proposal) {
        draft.status = proposal.decision === "superseded" ? proposal.reconciledStatus : proposal.decision === "applied" ? "distilled" : "deferred";
        draft.updatedAt = nowIso();
      }
    }
    batch.status = batch.proposals.every((proposal) => proposal.decision !== "pending") ? "completed" : "ready";
    batch.updatedAt = nowIso();
    await saveOpcState(state);
    return batch;
  } catch (error) {
    for (const move of moves.reverse()) {
      if (await pathExists(move.destination)) await fs.rename(move.destination, move.source);
    }
    for (const snapshot of snapshots.reverse()) {
      if (snapshot.existed) await atomicWrite(snapshot.path, snapshot.content);
      else await fs.rm(snapshot.path, { force: true });
    }
    await atomicWrite(changelogPath, previousChangelog);
    try { await runCommand(process.env.OPC_PYTHON || "python3", [refreshScript], root); } catch {}
    throw error;
  }
}

async function readJsonIfPresent(filePath, fallback) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function markdownFiles(dir) {
  try {
    return (await fs.readdir(dir, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md") && !entry.name.startsWith("."))
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

function publishedFromPrediction(content) {
  return (
    /published_at:\s*\S+/i.test(content) ||
    /^URL:\s*https?:\/\//im.test(content) ||
    /^url:\s*https?:\/\//im.test(content)
  );
}

export async function readContentWorkflow() {
  const root = projectRoot();
  const scriptNames = await markdownFiles(path.join(root, "scripts"));
  const predictionNames = await markdownFiles(path.join(root, "predictions"));
  const stems = new Set([
    ...scriptNames.map((name) => path.basename(name, ".md")),
    ...predictionNames.map((name) => path.basename(name, ".md"))
  ]);
  const items = [];
  for (const stem of stems) {
    const scriptPath = path.join(root, "scripts", `${stem}.md`);
    const predictionPath = path.join(root, "predictions", `${stem}.md`);
    const videoDir = path.join(root, "videos", stem);
    const hasScript = await pathExists(scriptPath);
    const hasPrediction = await pathExists(predictionPath);
    const hasShot = await pathExists(path.join(videoDir, "script.md"));
    const hasRetro = await pathExists(path.join(videoDir, "report.md"));
    let isPublished = false;
    if (hasPrediction) {
      isPublished = publishedFromPrediction(await fs.readFile(predictionPath, "utf8"));
    }
    const stage = hasRetro
      ? "retro"
      : isPublished
        ? "published"
        : hasShot
          ? "shot"
          : hasPrediction
            ? "predicted"
            : "draft";
    const nextAction = {
      draft: `启动预测 scripts/${stem}.md`,
      predicted: `登记拍摄 scripts/${stem}.md`,
      shot: "发布后登记链接",
      published: "到期后执行复盘",
      retro: "把观察回流到 rubric-memo"
    }[stage];
    items.push({
      id: stem,
      title: stem.replace(/^\d{4}-?\d{2}-?\d{2}_/, ""),
      stage,
      stageLabel: CONTENT_STAGE_LABELS[stage],
      nextAction,
      scriptPath: hasScript ? scriptPath : "",
      predictionPath: hasPrediction ? predictionPath : "",
      videoDir: hasShot || hasRetro ? videoDir : ""
    });
  }
  const cheatState = await readJsonIfPresent(path.join(root, ".cheat-state.json"), {});
  return {
    items: items.sort((a, b) => b.id.localeCompare(a.id)),
    calibrationSamples: cheatState.calibration_samples || 0,
    rubricVersion: cheatState.rubric_version || "v0",
    pendingRetros: Array.isArray(cheatState.pending_retros)
      ? cheatState.pending_retros.length
      : 0,
    coldStart: items.length === 0
  };
}

function taskSort(a, b) {
  const dueCompare = (a.dueAt || "9999-12-31").localeCompare(b.dueAt || "9999-12-31");
  if (dueCompare) return dueCompare;
  return (PRIORITY_SCORE[a.priority] ?? 1) - (PRIORITY_SCORE[b.priority] ?? 1);
}

export function buildToday(state) {
  const today = localDate();
  const active = currentWorkTasks(state);
  const actionable = active.filter((task) => task.status !== "waiting");
  return {
    overdue: actionable.filter((task) => task.dueAt && task.dueAt < today).sort(taskSort),
    dueToday: actionable.filter((task) => task.dueAt === today).sort(taskSort),
    waiting: active.filter((task) => task.status === "waiting").sort(taskSort),
    recommended: actionable
      .filter((task) => !task.dueAt || task.dueAt > today)
      .sort(taskSort)
      .slice(0, 3)
  };
}

export async function getOpcDashboard(workspaceId = "") {
  const state = await ensureOpcState(workspaceId);
  const notificationCount = state.notifications.length;
  let notificationChanged = false;
  const todayKey = localDate();
  const currentTasks = currentWorkTasks(state);
  const currentTaskIds = new Set(currentTasks.map((task) => task.id));
  for (const notification of state.notifications) {
    if (!notification.readAt && ["due", "overdue"].includes(notification.type) && !currentTaskIds.has(notification.targetId)) {
      notification.readAt = nowIso();
      notificationChanged = true;
    }
  }
  for (const task of currentTasks.filter((item) => item.dueAt && item.dueAt <= todayKey)) {
    const overdue = task.dueAt < todayKey;
    pushNotification(state, { userId: task.assigneeId || state.members[0]?.id, type: overdue ? "overdue" : "due", title: overdue ? "任务已逾期" : "任务今天到期", body: task.title, targetType: "task", targetId: task.id, dedupeKey: `${overdue ? "overdue" : "due"}:${task.id}:${todayKey}` });
  }
  if (state.notifications.length !== notificationCount || notificationChanged) await saveOpcState(state, workspaceId);
  const [knowledge, content] = await Promise.all([
    workspaceId ? indexWorkspaceKnowledge(workspaceId) : indexKnowledgeBase(),
    workspaceId
      ? Promise.resolve({
          items: [],
          calibrationSamples: 0,
          rubricVersion: "v0",
          pendingRetros: 0,
          coldStart: true
        })
      : readContentWorkflow()
  ]);
  return {
    state,
    today: buildToday(state),
    knowledge,
    content,
    generatedAt: nowIso()
  };
}

export const opcConstants = {
  taskStatuses: [...TASK_STATUSES],
  projectStatuses: [...PROJECT_STATUSES],
  moduleLabels: MODULE_LABELS
};

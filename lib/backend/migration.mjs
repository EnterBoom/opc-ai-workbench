import crypto from "node:crypto";

const ABSOLUTE_PATH = /(?:\/(?:Users|home|Volumes|private|tmp)\/[^\s"'，。；;）)\]]+|[A-Za-z]:\\[^\r\n"']+)/g;

export function stableUuid(namespace, value) {
  const hex = crypto.createHash("sha256").update(`${namespace}:${value}`).digest("hex").slice(0, 32).split("");
  hex[12] = "4";
  hex[16] = ((parseInt(hex[16], 16) & 3) | 8).toString(16);
  return `${hex.slice(0, 8).join("")}-${hex.slice(8, 12).join("")}-${hex.slice(12, 16).join("")}-${hex.slice(16, 20).join("")}-${hex.slice(20).join("")}`;
}

export function redactLocalPaths(value) {
  return String(value || "").replace(ABSOLUTE_PATH, "[已过滤本机路径]");
}

function pathCount(value) {
  if (typeof value === "string") return [...value.matchAll(ABSOLUTE_PATH)].length;
  if (Array.isArray(value)) return value.reduce((total, item) => total + pathCount(item), 0);
  if (value && typeof value === "object") return Object.values(value).reduce((total, item) => total + pathCount(item), 0);
  return 0;
}

export function inspectMigrationState(state, sourceWorkspaceId, accountType = "personal") {
  return {
    workspace: sourceWorkspaceId,
    eligible: accountType !== "demo",
    projects: state.projects?.length || 0,
    tasks: state.tasks?.length || 0,
    runsExcluded: state.runs?.length || 0,
    commentsExcluded: state.comments?.length || 0,
    notificationsExcluded: state.notifications?.length || 0,
    knowledgeBodiesUploaded: 0,
    absolutePathsFoundAndFiltered: pathCount(state)
  };
}

export function buildMigrationRows(state, sourceWorkspaceId, ownerId) {
  const workspaceId = stableUuid("workspace", sourceWorkspaceId);
  const projectId = (id) => stableUuid(`${workspaceId}:project`, id);
  const taskId = (id) => stableUuid(`${workspaceId}:task`, id);
  const projects = (state.projects || []).filter((item) => item?.id);
  const projectIds = new Set(projects.map((item) => item.id));
  const tasks = (state.tasks || []).filter((item) => item?.id && projectIds.has(item.projectId));
  const taskIds = new Set(tasks.map((item) => item.id));
  const clean = (value) => redactLocalPaths(value).trim();

  return {
    workspaces: [{ id: workspaceId, name: clean(state.workspace?.name || sourceWorkspaceId), owner_id: ownerId, kind: "personal" }],
    workspace_members: [{ workspace_id: workspaceId, user_id: ownerId, role: "owner" }],
    projects: projects.map((item) => ({
      id: projectId(item.id), workspace_id: workspaceId, name: clean(item.name), goal: clean(item.goal),
      workflow: clean(item.workflow) || "operations", status: item.status || "active", owner_id: ownerId,
      current_stage: clean(item.currentStage), next_action: clean(item.nextAction), start_date: item.startDate || null,
      deadline: item.deadline || null, closeout_summary: clean(item.closeoutSummary),
      closeout_snapshot: item.closeoutSnapshot ? JSON.parse(JSON.stringify(item.closeoutSnapshot, (_, value) => typeof value === "string" ? redactLocalPaths(value) : value)) : null,
      completed_at: item.completedAt || null
    })),
    tasks: tasks.map((item) => ({
      id: taskId(item.id), workspace_id: workspaceId, project_id: projectId(item.projectId), title: clean(item.title),
      summary: clean(item.summary), kind: clean(item.kind) || "general", status: item.status || "inbox",
      priority: item.priority || "normal", start_date: item.startDate || null,
      end_date: item.endDate || item.dueAt || null, assignee_id: item.assigneeId ? ownerId : null
    })),
    task_metrics: tasks.flatMap((task) => (task.metrics || []).map((item, index) => ({
      id: stableUuid(`${workspaceId}:metric:${task.id}`, item.id || `${index}:${item.name}`), workspace_id: workspaceId,
      task_id: taskId(task.id), name: clean(item.name), operator: ["gte", "lte", "eq"].includes(item.operator) ? item.operator : "gte",
      target_value: Number(item.targetValue), actual_value: item.actualValue === "" || item.actualValue == null ? null : Number(item.actualValue), unit: clean(item.unit)
    })).filter((item) => item.name && Number.isFinite(item.target_value))),
    task_checklist: tasks.flatMap((task) => (task.checklist || []).map((item, index) => ({
      id: stableUuid(`${workspaceId}:check:${task.id}`, item.id || `${index}:${item.title}`), workspace_id: workspaceId,
      task_id: taskId(task.id), title: clean(item.title), done: Boolean(item.done), completed_at: item.completedAt || null
    })).filter((item) => item.title)),
    task_dependencies: (state.taskDependencies || []).filter((item) => taskIds.has(item.predecessorTaskId) && taskIds.has(item.successorTaskId)).map((item, index) => ({
      id: stableUuid(`${workspaceId}:dependency`, item.id || `${index}:${item.predecessorTaskId}:${item.successorTaskId}`), workspace_id: workspaceId,
      predecessor_task_id: taskId(item.predecessorTaskId), successor_task_id: taskId(item.successorTaskId),
      type: ["FS", "SS", "FF", "SF"].includes(item.type) ? item.type : "FS", lag_days: Number.isFinite(Number(item.lagDays)) ? Math.trunc(Number(item.lagDays)) : 0
    }))
  };
}

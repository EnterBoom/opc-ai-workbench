// OPC V2-R1 共享工作对象 Domain：个人 JSON 与团队 Supabase 共用同一套规范化。
// 页面暂时保持兼容：既有调用方仍可自行扩展字段，但共同字段必须走这里。

export const WORK_TYPES = new Set(["project", "routine", "adhoc"]);
export const TASK_STATUSES = new Set(["inbox", "planned", "in_progress", "waiting", "review", "done"]);
export const RESULT_STATUSES = new Set(["pending", "submitted", "accepted", "rejected"]);

export function normalizeWorkType(value) {
  return WORK_TYPES.has(value) ? value : "project";
}

export function normalizeResultStatus(value) {
  return RESULT_STATUSES.has(value) ? value : "pending";
}

export function currentWorkTasks(state = {}) {
  const projects = new Map((state.projects || []).map((project) => [project.id, project]));
  return (state.tasks || []).filter((task) => {
    if (task.status === "done") return false;
    if (!task.projectId) return ["routine", "adhoc"].includes(task.workType);
    return ["active", "waiting"].includes(projects.get(task.projectId)?.status);
  });
}

export function normalizeWorkItem(task = {}) {
  return {
    id: String(task.id || ""),
    workspaceId: String(task.workspaceId || ""),
    projectId: task.projectId ? String(task.projectId) : "",
    title: String(task.title || ""),
    summary: String(task.summary || ""),
    workType: normalizeWorkType(task.workType),
    status: TASK_STATUSES.has(task.status) ? task.status : "inbox",
    priority: ["high", "normal", "low"].includes(task.priority) ? task.priority : "normal",
    blocker: String(task.blocker || ""),
    assigneeId: task.assigneeId ? String(task.assigneeId) : "",
    createdBy: String(task.createdBy || ""),
    waitingOnUserId: String(task.waitingOnUserId || ""),
    startDate: String(task.startDate || ""),
    endDate: String(task.endDate || task.dueAt || ""),
    dueAt: String(task.dueAt || task.endDate || ""),
    plannedDate: String(task.plannedDate || ""),
    completedAt: String(task.completedAt || ""),
    resultStatus: normalizeResultStatus(task.resultStatus),
    metrics: Array.isArray(task.metrics) ? task.metrics : [],
    checklist: Array.isArray(task.checklist) ? task.checklist : [],
    createdAt: String(task.createdAt || ""),
    updatedAt: String(task.updatedAt || "")
  };
}

export function taskProgress(task = {}) {
  const checklist = Array.isArray(task.checklist) ? task.checklist : [];
  const checklistDone = checklist.filter((item) => item.done).length;
  const metrics = Array.isArray(task.metrics) ? task.metrics : [];
  const metricResults = metrics.map((metric) => {
    if (metric.actualValue === null || metric.actualValue === undefined) return null;
    if (metric.operator === "lte") return Number(metric.actualValue) <= Number(metric.targetValue);
    if (metric.operator === "eq") return Number(metric.actualValue) === Number(metric.targetValue);
    return Number(metric.actualValue) >= Number(metric.targetValue);
  });
  const metricsComplete = metrics.length > 0 && metricResults.every((value) => value !== null);
  return {
    checklistDone,
    checklistTotal: checklist.length,
    checklistComplete: checklist.length > 0 && checklistDone === checklist.length,
    metricResults,
    metricsComplete,
    metricMet: metricsComplete,
    metricsMet: metricResults.filter(Boolean).length,
    metricsTotal: metrics.length,
    resultStatus: !metricsComplete ? "pending" : metricResults.every(Boolean) ? "met" : "unmet",
    structured: checklist.length > 0 && metrics.length > 0
  };
}

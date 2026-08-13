import { workspaceDateKey } from "./workspace-time.mjs";
import { currentWorkTasks } from "./domain/work-items.mjs";

export const CORE_WORKBENCH_VIEWS = [
  { view: "today", label: "今天", icon: "⌂" },
  { view: "projects", label: "项目", icon: "▦" },
  { view: "review", label: "复盘", icon: "↺" },
  { view: "ai", label: "AI 助手", icon: "◇" }
];

export const PERSONAL_TOOL_VIEWS = [
  { view: "content", label: "内容运营", icon: "✎" },
  { view: "knowledge", label: "知识库", icon: "□" },
  { view: "runs", label: "执行记录", icon: "▷" }
];

export function canViewTeamPerspective(role) {
  return role === "owner" || role === "admin";
}

export function resolvePerspective(requested, role) {
  return requested === "team" && canViewTeamPerspective(role) ? "team" : "mine";
}

function unique(items) {
  return [...new Map(items.filter(Boolean).map((item) => [item.id, item])).values()];
}

function priority(task) {
  return { high: 0, normal: 1, low: 2 }[task.priority || "normal"] ?? 1;
}

export function buildWorkbenchView(state, {
  todayKey = workspaceDateKey(new Date()),
  focusTasks = [],
  aiInsights = [],
  knowledgeCount = 0,
  proposedRunCount = 0
} = {}) {
  const members = state.members || [];
  const userId = state.userId || members[0]?.id || "";
  const tasks = currentWorkTasks(state);
  const projects = state.projects || [];
  const ownedProjects = new Set(projects.filter((project) => project.ownerId === userId).map((project) => project.id));
  const singleUser = members.length <= 1;
  const accountable = tasks.filter((task) => (
    singleUser || task.assigneeId === userId || (!task.assigneeId && ownedProjects.has(task.projectId))
  ));
  const accountableIds = new Set(accountable.map((task) => task.id));
  const collaboratorIds = new Set((state.taskCollaborators || [])
    .filter((item) => item.userId === userId)
    .map((item) => item.taskId));
  const collaborating = tasks.filter((task) => collaboratorIds.has(task.id) && !accountableIds.has(task.id));
  const waitingOnMe = tasks.filter((task) => task.waitingOnUserId === userId);
  const waitingForOthers = accountable.filter((task) => task.waitingOnUserId && task.waitingOnUserId !== userId);
  const overdue = accountable.filter((task) => (task.endDate || task.dueAt) && (task.endDate || task.dueAt) < todayKey);
  const dueToday = accountable.filter((task) => (task.endDate || task.dueAt) === todayKey);
  const plannedToday = accountable.filter((task) => task.plannedDate === todayKey);
  const currentIds = new Set(tasks.map((task) => task.id));
  const top = unique([...waitingOnMe, ...plannedToday, ...overdue, ...dueToday, ...focusTasks.filter((task) => currentIds.has(task.id))])
    .sort((a, b) => priority(a) - priority(b))
    .slice(0, 3);
  const activeProjects = projects.filter((project) => ["active", "waiting"].includes(project.status));

  return {
    currentUser: members.find((member) => member.id === userId) || null,
    scope: state.workspace || null,
    todayKey,
    top,
    accountable,
    collaborating,
    waitingOnMe,
    waitingForOthers,
    exceptions: {
      overdue,
      blocked: unique([...waitingForOthers, ...accountable.filter((task) => task.status === "waiting")]),
      proposedRunCount
    },
    projectMovement: activeProjects.slice(0, 4).map((project) => {
      const projectTasks = (state.tasks || []).filter((task) => task.projectId === project.id);
      const done = projectTasks.filter((task) => task.status === "done").length;
      return {
        ...project,
        progress: projectTasks.length ? Math.round(done / projectTasks.length * 100) : 0
      };
    }),
    aiSuggestion: aiInsights[0] || null,
    knowledgeCount
  };
}

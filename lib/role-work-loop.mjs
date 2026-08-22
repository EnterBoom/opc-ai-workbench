import { createHash } from "node:crypto";
import { workspaceDateKey } from "./workspace-time.mjs";

export const BUSINESS_ROLES = new Set(["employee", "boss"]);
export const MORNING_PHASES = new Set([
  "awaiting_feedback",
  "awaiting_progress_confirmation",
  "draft_ready",
  "submitted",
]);

const MAINLINE_PROJECT_STATUSES = new Set(["active", "waiting"]);
const IGNORE_PLAN_LINES = new Set([
  "核心目标",
  "今日重点",
  "需要协作",
  "预期结果",
  "今日计划",
  "工作日报",
  "任务安排",
  "公司主线",
  "部门主线",
  "日常",
  "临时",
]);

function minuteOf(value, fallback) {
  const match = /^(\d{2}):(\d{2})/.exec(String(value || ""));
  if (!match) return fallback;
  return Number(match[1]) * 60 + Number(match[2]);
}

function shanghaiParts(reference = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(reference);
  const pick = (type) => parts.find((item) => item.type === type)?.value || "";
  const weekday =
    { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[
      pick("weekday")
    ] || 1;
  return {
    weekday,
    minutes: Number(pick("hour")) * 60 + Number(pick("minute")),
  };
}

export function reportSchedulePhase(policy, reference = new Date()) {
  const { weekday, minutes } = shanghaiParts(reference);
  const active =
    Array.isArray(policy?.active_weekdays) && policy.active_weekdays.length
      ? policy.active_weekdays.map(Number)
      : [1, 2, 3, 4, 5, 6, 7];
  if (!active.includes(weekday)) return "";
  const prompt = minuteOf(policy?.prompt_time, 10 * 60 + 20);
  const followup = minuteOf(policy?.followup_time, 10 * 60 + 40);
  const due = minuteOf(policy?.due_time, 11 * 60);
  if (minutes >= due) return "due";
  if (minutes >= followup) return "followup";
  if (minutes >= prompt) return "prompt";
  return "";
}

export function isDailyPlanCorrection(text) {
  const value = String(text || "").trim();
  return (
    /(刚才|上一条|上面|前面).{0,12}(日报|今日计划|任务安排)/.test(value) ||
    /(日报|今日计划).{0,12}(刚才|上一条|上面|前面)/.test(value)
  );
}

export function looksLikeDailyPlan(text) {
  const value = String(text || "").trim();
  if (value.length < 18 || !value.includes("\n")) return false;
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const numbered = lines.filter((line) =>
    /^(?:[A-D]\s*\d+|\d+)[.、:：)]\s*\S+/i.test(line),
  ).length;
  const hasIntent = /(日报|今日计划|工作计划|任务安排|核心目标)/.test(value);
  const hasDateHeader = /[【\[]?\d{4}年\d{1,2}月\d{1,2}日[】\]]?/.test(value);
  return (
    (hasIntent && numbered >= 1) ||
    (hasDateHeader && numbered >= 2) ||
    numbered >= 3
  );
}

function cleanPlanLine(line) {
  return String(line || "")
    .replace(/^[\s\-•]+/, "")
    .replace(/^(?:[A-D]\s*\d+|\d+)[.、:：)]\s*/i, "")
    .trim()
    .slice(0, 180);
}

function explicitKind(line) {
  const match = /^\[(公司主线|部门主线|日常|临时)(?::([^\]]+))?\]\s*/.exec(
    line,
  );
  if (!match) return null;
  return {
    kind:
      match[1] === "公司主线" || match[1] === "部门主线"
        ? "project"
        : match[1] === "日常"
          ? "routine"
          : "adhoc",
    scope:
      match[1] === "公司主线"
        ? "company"
        : match[1] === "部门主线"
          ? "department"
          : "",
    projectName: String(match[2] || "").trim(),
    title: cleanPlanLine(line.slice(match[0].length)),
  };
}

export function parseDailyPlanItems(
  content,
  { projects = [], tasks = [], userId = "" } = {},
) {
  const activeProjects = projects.filter((project) =>
    MAINLINE_PROJECT_STATUSES.has(project.status),
  );
  const activeRoutines = tasks.filter(
    (task) =>
      task.assignee_id === userId &&
      task.work_type === "routine" &&
      task.status !== "done",
  );
  const items = [];
  const errors = [];
  for (const raw of String(content || "").split(/\r?\n/)) {
    let line = raw.trim();
    if (
      !line ||
      /^(?:📋|🚨|✅|\*)/.test(line) ||
      /^(?:核心目标|任务安排)[:：]?$/.test(line)
    )
      continue;
    const explicit = explicitKind(line);
    line = explicit?.title || cleanPlanLine(line);
    if (
      !line ||
      line.length < 2 ||
      IGNORE_PLAN_LINES.has(line) ||
      /^【?[A-D]类/.test(line) ||
      /^\d{4}年\d{1,2}月\d{1,2}日/.test(line)
    )
      continue;

    let project = null;
    if (explicit?.kind === "project") {
      const matches = activeProjects.filter((item) =>
        explicit.projectName
          ? item.name === explicit.projectName
          : line.includes(item.name),
      );
      if (matches.length !== 1) {
        errors.push(
          explicit.projectName
            ? `没有唯一匹配的有效项目：${explicit.projectName}`
            : `请为主线任务“${line}”写明项目名`,
        );
        continue;
      }
      [project] = matches;
    } else {
      const matches = activeProjects.filter((item) => line.includes(item.name));
      if (matches.length === 1) project = matches[0];
      if (matches.length > 1) {
        errors.push(
          `任务“${line}”匹配到多个项目，请使用 [公司主线:项目名] 或 [部门主线:项目名]`,
        );
        continue;
      }
    }

    const routine = activeRoutines.find((task) => task.title === line);
    const kind =
      explicit?.kind || (project ? "project" : routine ? "routine" : "adhoc");
    const task = tasks.find(
      (item) =>
        item.assignee_id === userId &&
        item.status !== "done" &&
        item.title === line &&
        (kind !== "project" || item.project_id === project?.id),
    );
    items.push({
      kind,
      scope: project ? (project.department_id ? "department" : "company") : "",
      title: line,
      taskId: task?.id || routine?.id || "",
      projectId: project?.id || "",
      projectName: project?.name || "",
    });
  }
  const unique = items
    .filter(
      (item, index, all) =>
        all.findIndex(
          (candidate) =>
            candidate.kind === item.kind &&
            candidate.projectId === item.projectId &&
            candidate.title === item.title,
        ) === index,
    )
    .slice(0, 30);
  return { items: unique, errors };
}

export function formatPlanItems(items = []) {
  const labels = {
    project: (item) => (item.scope === "department" ? "部门主线" : "公司主线"),
    routine: () => "日常",
    adhoc: () => "临时",
  };
  return items
    .map((item, index) => {
      const label = labels[item.kind]?.(item) || "临时";
      const project = item.projectName ? `:${item.projectName}` : "";
      return `${index + 1}. [${label}${project}] ${item.title}`;
    })
    .join("\n");
}

export function prepareDailyPlanSubmission(
  content,
  { projects = [], tasks = [], userId = "" } = {},
) {
  const parsed = parseDailyPlanItems(content, { projects, tasks, userId });
  if (parsed.errors.length || !parsed.items.length) return parsed;
  return {
    errors: [],
    items: parsed.items,
    content: formatPlanItems(parsed.items),
  };
}

export function submittedReportWorkflow(
  report,
  items,
  { source = "web", now = new Date(), revision = false } = {},
) {
  const previous = report?.workflow_state || report?.workflowState || {};
  const revisions = Array.isArray(previous.revisions)
    ? [...previous.revisions]
    : [];
  if (revision) {
    revisions.push({
      revised_at: now.toISOString(),
      source,
      previous_content: String(report?.content || "").slice(0, 12000),
      previous_plan_items: Array.isArray(previous.plan_items)
        ? previous.plan_items
        : [],
    });
  }
  return {
    ...previous,
    phase: "submitted",
    plan_items: items,
    submitted_at: now.toISOString(),
    submission_source: source,
    revisions: revisions.slice(-20),
  };
}

export function removedPlanTaskIds(report, items = []) {
  const previous = report?.workflow_state || report?.workflowState || {};
  const currentIds = new Set(items.map((item) => item.taskId).filter(Boolean));
  return (Array.isArray(previous.plan_items) ? previous.plan_items : [])
    .filter((item) => item.kind !== "routine" && item.taskId)
    .map((item) => item.taskId)
    .filter((id, index, all) => !currentIds.has(id) && all.indexOf(id) === index);
}

export function dailyPlanTaskId({ workspaceId, userId, reportId, item }) {
  const digest = createHash("sha256")
    .update(
      [workspaceId, userId, reportId, item.kind, item.projectId, item.title].join(
        "\u001f",
      ),
    )
    .digest();
  digest[6] = (digest[6] & 0x0f) | 0x50;
  digest[8] = (digest[8] & 0x3f) | 0x80;
  const hex = digest.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function buildProgressProposals({
  previousReport = null,
  tasks = [],
  feedback = "",
} = {}) {
  const storedItems = Array.isArray(previousReport?.workflow_state?.plan_items)
    ? previousReport.workflow_state.plan_items
    : parseDailyPlanItems(previousReport?.content || "", {
        tasks,
        userId: previousReport?.user_id || "",
      }).items;
  const value = String(feedback || "").trim();
  const allDone = /(全部|都|所有).{0,5}(完成|做完)/.test(value);
  const allWaiting = /(全部|都|所有).{0,5}(卡住|等待|阻塞)/.test(value);
  return storedItems.map((item) => {
    const task =
      tasks.find((candidate) => candidate.id === item.taskId) || null;
    const mentioned = item.title && value.includes(item.title);
    const context = mentioned || storedItems.length === 1 ? value : "";
    let action = "continue";
    if (item.kind === "routine") action = "record_result";
    else if (allWaiting || /(等待|卡住|阻塞|没法推进)/.test(context))
      action = "waiting";
    else if (allDone || /(^|[^没未不])(完成|做完|已交付)/.test(context))
      action = "complete";
    else if (/(没完成|未完成|继续|顺延|明天)/.test(context))
      action = "continue";
    return {
      task_id: task?.id || item.taskId || "",
      title: item.title,
      kind: item.kind,
      action,
      blocker: action === "waiting" ? value.slice(0, 600) : "",
      result_summary: item.kind === "routine" ? value.slice(0, 2000) : "",
    };
  });
}

export function parseAIProgressProposals(text, items = [], feedback = "") {
  const raw = String(text || "").replace(/^```(?:json)?\s*|\s*```$/g, "");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length !== items.length)
    throw new Error("AI progress response is incomplete");
  const actions = new Set(["complete", "continue", "waiting"]);
  const seen = new Set();
  return parsed.map((proposal) => {
    const item = items.find(
      (candidate) =>
        candidate.taskId === String(proposal.task_id || "") ||
        candidate.title === String(proposal.title || ""),
    );
    if (!item || seen.has(item.taskId || item.title))
      throw new Error("AI progress response contains an unknown task");
    seen.add(item.taskId || item.title);
    const action =
      item.kind === "routine" ? "record_result" : String(proposal.action || "");
    if (item.kind !== "routine" && !actions.has(action))
      throw new Error("AI progress response contains an invalid action");
    return {
      task_id: item.taskId || "",
      title: item.title,
      kind: item.kind,
      action,
      blocker: action === "waiting" ? String(proposal.blocker || feedback).slice(0, 600) : "",
      result_summary: item.kind === "routine" ? String(proposal.result_summary || feedback).slice(0, 2000) : "",
    };
  });
}

export function buildGrowthTrajectory(
  snapshot,
  userId,
  reference = new Date(),
) {
  const tasks = (snapshot.tasks || []).filter(
    (task) => task.assignee_id === userId,
  );
  const taskIds = new Set(tasks.map((task) => task.id));
  const events = (snapshot.work_events || []).filter(
    (event) => event.user_id === userId || taskIds.has(event.work_item_id),
  );
  const results = (snapshot.work_results || []).filter(
    (result) => result.user_id === userId && taskIds.has(result.work_item_id),
  );
  const reports = (snapshot.work_reports || []).filter(
    (report) =>
      report.user_id === userId &&
      ["submitted", "late"].includes(report.status),
  );
  const completed = tasks.filter((task) => task.status === "done");
  const waiting = tasks.filter((task) => task.status === "waiting");
  const routineResults = results.filter(
    (result) =>
      tasks.find((task) => task.id === result.work_item_id)?.work_type ===
      "routine",
  );
  const evidenceRefs = [
    ...completed.slice(0, 5).map((task) => ({ type: "task", id: task.id })),
    ...results
      .slice(0, 5)
      .map((result) => ({ type: "work_result", id: result.id })),
    ...reports
      .slice(0, 3)
      .map((report) => ({ type: "work_report", id: report.id })),
  ];
  return {
    date: workspaceDateKey(reference),
    progress: completed.slice(0, 5).map((task) => task.title),
    stableHabits: routineResults.length
      ? [`${routineResults.length} 条日常职责结果已有连续证据`]
      : [],
    recurringBlockers: waiting
      .map((task) => task.blocker)
      .filter(Boolean)
      .filter((value, index, all) => all.indexOf(value) === index)
      .slice(0, 5),
    mainlineContribution: completed
      .filter((task) => task.work_type === "project")
      .slice(0, 5)
      .map((task) => task.title),
    suggestion: waiting.length
      ? "先处理等待关系最久、会影响主线推进的事项。"
      : events.length
        ? "继续用可验证结果收口今天的重点工作。"
        : "先提交今日计划，建立第一条可追溯的工作证据。",
    evidenceRefs,
  };
}

export function morningReportState(report = {}) {
  const workflow =
    report.workflow_state && typeof report.workflow_state === "object"
      ? report.workflow_state
      : {};
  return MORNING_PHASES.has(workflow.phase)
    ? workflow
    : {
        ...workflow,
        phase: report.status === "draft" ? "draft_ready" : "submitted",
      };
}

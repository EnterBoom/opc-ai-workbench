import { generateAIText } from "./ai-provider.mjs";
import { shiftDateKey, workspaceDateKey } from "./workspace-time.mjs";

export const REPORT_TYPES = new Set(["daily_plan", "weekly", "biweekly"]);

export function reportWindow(type, reference = new Date()) {
  if (!REPORT_TYPES.has(type)) throw new Error("报告类型无效");
  const end = workspaceDateKey(reference);
  const days = type === "daily_plan" ? 1 : type === "weekly" ? 7 : 14;
  return { start: shiftDateKey(end, -(days - 1)), end, days };
}

export function reportDueAt(policy, endDate) {
  const dueTime = /^\d{2}:\d{2}/.test(policy?.due_time || "") ? policy.due_time.slice(0, 5) : "11:00";
  return new Date(`${endDate}T${dueTime}:00+08:00`).toISOString();
}

function inRange(value, start, end) {
  const date = String(value || "").slice(0, 10);
  return date >= start && date <= end;
}

export function buildRuleReportDraft(snapshot, userId, type, reference = new Date()) {
  const window = reportWindow(type, reference);
  const tasks = (snapshot.tasks || []).filter((task) => task.assignee_id === userId);
  const records = (snapshot.work_records || []).filter((item) => item.user_id === userId && inRange(item.created_at || item.record_date, window.start, window.end));
  const results = (snapshot.work_results || []).filter((item) => item.user_id === userId && inRange(item.submitted_at, window.start, window.end));
  const events = (snapshot.work_events || []).filter((item) => item.user_id === userId && inRange(item.created_at, window.start, window.end));
  const completed = tasks.filter((task) => task.status === "done" && inRange(task.completed_at, window.start, window.end));
  const waiting = tasks.filter((task) => task.status === "waiting");
  const evidence = [
    ...records.map((item) => ({ type: "work_record", id: item.id, text: item.raw_text })),
    ...results.map((item) => ({ type: "work_result", id: item.id, text: item.summary })),
    ...events.map((item) => ({ type: "work_event", id: item.id, text: `${item.event_type}:${item.work_item_id || ""}` }))
  ].slice(0, 80);
  if (type === "daily_plan") {
    const todayTasks = tasks.filter((task) => task.planned_date === window.end && task.status !== "done");
    const lines = [
      "今日重点",
      ...(todayTasks.length ? todayTasks.map((task, index) => `${index + 1}. ${task.title}`) : ["1. 待补充今天最重要的工作"]),
      "",
      "需要协作",
      ...(waiting.length ? waiting.map((task) => `- ${task.title}：${task.blocker || "等待中"}`) : ["- 暂无"]),
      "",
      "预期结果",
      "- 请补充今天希望交付的具体结果"
    ];
    return { ...window, content: lines.join("\n"), evidence };
  }
  const title = type === "weekly" ? "本周工作" : "双周工作";
  const lines = [
    title,
    ...(completed.length ? completed.map((task) => `- 完成：${task.title}`) : ["- 本周期暂无已完成任务记录"]),
    ...results.map((item) => `- 结果：${item.summary}`),
    "",
    "问题与阻塞",
    ...(waiting.length ? waiting.map((task) => `- ${task.title}：${task.blocker || "等待中"}`) : ["- 暂无"]),
    "",
    "下一周期重点",
    "- 请补充下一周期最重要的行动"
  ];
  return { ...window, content: lines.join("\n"), evidence };
}

export async function buildReportDraft({ snapshot, userId, type, providerId = "", model = "", reference = new Date(), env = process.env, fetchImpl = fetch } = {}) {
  const rules = buildRuleReportDraft(snapshot, userId, type, reference);
  if (!providerId) return { ...rules, generatedBy: "rules" };
  const prompt = [
    `报告类型：${type}`,
    `周期：${rules.start} 至 ${rules.end}`,
    "请输出简洁中文草稿，保留“重点/结果/问题与阻塞/下一步”结构。今日计划只写计划和预期结果，不把计划冒充完成。",
    "规则草稿：",
    rules.content,
    "证据：",
    ...rules.evidence.map((item) => `- [${item.type}:${item.id}] ${item.text}`)
  ].join("\n");
  try {
    const ai = await generateAIText({ providerId, model, prompt, env, fetchImpl });
    return { ...rules, content: ai.text, generatedBy: `${ai.provider}:${ai.model}` };
  } catch {
    return { ...rules, generatedBy: "rules:fallback" };
  }
}

// OPC V2-R4: 复盘草稿生成（纯函数，只读输入，不修改任何工作状态）
// 输入：normalizeTeamSnapshot / normalizeState 之后的统一对象。

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function inRange(value, start, end) {
  return value >= start && value <= end;
}

export function buildDailyReview(state, reference = new Date()) {
  const today = dateKey(reference);
  const results = (state.workResults || []).filter((item) => (item.submittedAt || "").slice(0, 10) === today);
  const events = (state.workEvents || []).filter((item) => (item.createdAt || "").slice(0, 10) === today);
  const completedTasks = state.tasks.filter((task) => (task.completedAt || "").slice(0, 10) === today && task.status === "done");
  const waitingTasks = state.tasks.filter((task) => task.status === "waiting" && task.assigneeId === state.userId);
  const evidence = [
    ...results.map((item) => ({ ref: item.id, text: `${state.tasks.find((task) => task.id === item.workItemId)?.title || "事项"}：${item.summary}` })),
    ...completedTasks.map((task) => ({ ref: task.id, text: `完成：${task.title}` })),
    ...events.map((event) => ({ ref: event.id, text: `${event.eventType}：${state.tasks.find((task) => task.id === event.workItemId)?.title || "事项"}` }))
  ].slice(0, 30);
  return {
    date: today,
    summary: results.length || completedTasks.length
      ? `今日完成 ${completedTasks.length} 项、提交结果 ${results.length} 条。`
      : "今日尚未有完成记录。",
    blockers: waitingTasks.map((task) => `${task.title}：${task.blocker || "等待中"}`),
    nextActions: results.filter((item) => item.nextAction).map((item) => `${state.tasks.find((task) => task.id === item.workItemId)?.title || "事项"} → ${item.nextAction}`),
    evidence
  };
}

export function buildWeeklyReview(state, reference = new Date(), days = 7) {
  const end = dateKey(reference);
  const startDate = new Date(reference);
  startDate.setDate(startDate.getDate() - (days - 1));
  const start = dateKey(startDate);
  const results = (state.workResults || []).filter((item) => inRange((item.submittedAt || "").slice(0, 10), start, end));
  const events = (state.workEvents || []).filter((item) => inRange((item.createdAt || "").slice(0, 10), start, end));
  const completedTasks = state.tasks.filter((task) => inRange((task.completedAt || "").slice(0, 10), start, end) && task.status === "done");
  const startedEvents = events.filter((event) => event.eventType === "status_changed" && event.toState === "in_progress");
  const blockedEvents = events.filter((event) => event.eventType === "blocker_added");
  const reopenedEvents = events.filter((event) => event.eventType === "status_changed" && event.fromState === "done");
  const recurringBlockers = [...new Set(blockedEvents.map((event) => event.payload?.title || "事项"))];
  return {
    range: `${start} 至 ${end}`,
    summary: `过去 ${days} 天：完成 ${completedTasks.length} 项任务、提交 ${results.length} 条结果、启动 ${startedEvents.length} 次、新增阻塞 ${blockedEvents.length} 次${reopenedEvents.length ? `、回退 ${reopenedEvents.length} 次` : ""}。`,
    completed: completedTasks.slice(0, 20).map((task) => task.title),
    results: results.slice(0, 20).map((item) => `${state.tasks.find((task) => task.id === item.workItemId)?.title || "事项"}：${item.summary}`),
    recurringBlockers: recurringBlockers.slice(0, 8),
    evidenceCount: events.length
  };
}

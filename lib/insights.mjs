// OPC V2-R5: AI Coach 洞察生成（纯函数，只读输入，不修改任何工作状态）
// 原则：AI 只观察 → 解释 → 建议；不直接改任务状态、绩效、项目结论或正式知识。

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function daysBetween(a, b) {
  const ms = new Date(a).getTime() - new Date(b).getTime();
  return Math.round(ms / 86400000);
}

function projectName(state, projectId) {
  return state.projects?.find((project) => project.id === projectId)?.name || "未归属项目";
}

export function buildEmployeeInsights(state, reference = new Date()) {
  const today = dateKey(reference);
  const mine = (state.tasks || []).filter((task) =>
    task.status !== "done" && (task.assigneeId === state.userId || (!task.assigneeId && state.projects?.some((project) => project.ownerId === state.userId && project.id === task.projectId)))
  );
  const insights = [];

  const overdue = mine.filter((task) => task.endDate && task.endDate < today);
  if (overdue.length) {
    insights.push({
      type: "risk_warning",
      content: `${overdue.length} 项任务已逾期，最紧急的是「${overdue[0].title}」。`,
      why: "截止日期早于今天且仍未完成",
      evidenceRefs: overdue.slice(0, 3).map((task) => task.id),
      action: "今天先收口逾期任务，或更新真实截止日期"
    });
  }

  const dueSoon = mine.filter((task) => task.endDate && task.endDate >= today && daysBetween(task.endDate, today) <= 3);
  if (dueSoon.length) {
    insights.push({
      type: "risk_warning",
      content: `${dueSoon.length} 项任务在未来 3 天内到期，包括「${dueSoon[0].title}」。`,
      why: "临期任务需要在今天安排推进",
      evidenceRefs: dueSoon.slice(0, 3).map((task) => task.id),
      action: "把临期任务排进今天的 Top 3"
    });
  }

  const waiting = mine.filter((task) => task.status === "waiting" && task.blocker);
  if (waiting.length) {
    insights.push({
      type: "blocker_reminder",
      content: `${waiting.length} 项任务正被阻塞，例如「${waiting[0].title}」：${waiting[0].blocker}。`,
      why: "等待中的事项通常需要主动推进或升级，而不是放着",
      evidenceRefs: waiting.slice(0, 3).map((task) => task.id),
      action: "确认卡点是否已解除；未解除就明确升级给谁"
    });
  }

  const events = state.workEvents || [];
  const todayEvents = events.filter((event) => (event.createdAt || "").slice(0, 10) === today);
  const startCount = todayEvents.filter((event) => event.eventType === "status_changed" && event.toState === "in_progress").length;
  if (startCount >= 4) {
    insights.push({
      type: "task_switching",
      content: `你今天切换了 ${startCount} 次「开始执行」，任务切换偏多。`,
      why: "频繁切换通常意味着今天缺少单一推进主线",
      evidenceRefs: todayEvents.filter((event) => event.eventType === "status_changed" && event.toState === "in_progress").slice(0, 5).map((event) => event.id),
      action: "先固定完成一件再开下一件"
    });
  }

  const reopened = events.filter((event) => event.eventType === "status_changed" && event.fromState === "done");
  const reopenedByTask = new Set(reopened.map((event) => event.workItemId));
  if (reopened.length >= 2) {
    insights.push({
      type: "delay_pattern",
      content: `有 ${reopenedByTask.size} 项任务在完成后被重新打开（共 ${reopened.length} 次）。`,
      why: "完成即被回退通常意味着验收标准或结果记录不完整",
      evidenceRefs: reopened.slice(0, 5).map((event) => event.id),
      action: "提交结果时写清实际产出，避免‘完成’被误解"
    });
  }

  if (!insights.length) {
    insights.push({
      type: "daily_priority",
      content: mine.length ? `今天可以按「${mine[0].title}」开始，先推进一件最有截止压力的任务。` : "今天没有待推进任务，可以用快速记录收下临时工作。",
      why: mine.length ? "按优先级与截止日期排序后的第一项" : "暂无未完成任务",
      evidenceRefs: mine.slice(0, 1).map((task) => task.id),
      action: "开始执行或记录今日计划"
    });
  }
  return insights.slice(0, 5);
}

export function buildManagerInsights(state, reference = new Date()) {
  const today = dateKey(reference);
  const insights = [];
  const projects = state.projects || [];
  const tasks = state.tasks || [];
  const events = state.workEvents || [];
  const results = state.workResults || [];

  const stalled = projects.filter((project) => {
    const projectEvents = events.filter((event) => event.projectId === project.id || tasks.some((task) => task.id === event.workItemId && task.projectId === project.id));
    const recent = projectEvents.filter((event) => daysBetween(today, (event.createdAt || "").slice(0, 10)) <= 3);
    return ["active", "waiting"].includes(project.status) && recent.length === 0;
  });
  if (stalled.length) {
    insights.push({
      type: "stalled_project",
      content: `${stalled.length} 个进行中项目近 3 天没有任何工作事件，包括「${stalled[0].name}」。`,
      why: "没有事件 = 没有可观察的推进，管理者需要确认是否停摆",
      evidenceRefs: stalled.slice(0, 3).map((project) => project.id),
      action: "确认项目卡在哪个环节，必要时重新排期"
    });
  }

  const repeated = new Map();
  for (const task of tasks) {
    const label = String(task.blocker || "").trim();
    if (!label) continue;
    const key = label.toLocaleLowerCase("zh-CN");
    const group = repeated.get(key) || { label, tasks: [] };
    group.tasks.push(task);
    repeated.set(key, group);
  }
  const recurring = [...repeated.values()].filter((group) => group.tasks.length > 1).sort((a, b) => b.tasks.length - a.tasks.length);
  if (recurring.length) {
    insights.push({
      type: "recurring_blocker",
      content: `阻塞原因「${recurring[0].label}」在 ${recurring[0].tasks.length} 项任务上重复出现。`,
      why: "同一阻塞反复出现，通常是流程或资源问题而非单点失误",
      evidenceRefs: recurring[0].tasks.slice(0, 5).map((task) => task.id),
      action: "把该阻塞提升为流程级问题处理"
    });
  }

  const memberLoad = (state.members || []).map((member) => {
    const scope = tasks.filter((task) => task.assigneeId === member.id || (!task.assigneeId && projects.some((project) => project.ownerId === member.id && project.id === task.projectId)));
    return { id: member.id, name: member.name, active: scope.filter((task) => task.status !== "done").length, waiting: scope.filter((task) => task.status === "waiting").length };
  });
  const overloaded = memberLoad.filter((member) => member.active > 8 || member.waiting > 4);
  if (overloaded.length) {
    insights.push({
      type: "workload_anomaly",
      content: `${overloaded.map((member) => `${member.name}（${member.active} 项未完成）`).join("、")} 的负载偏高。`,
      why: "活跃任务或等待任务数量超过常规阈值",
      evidenceRefs: overloaded.map((member) => member.id),
      action: "复核排期，必要时重新分配"
    });
  }

  const longWaiting = tasks.filter((task) => task.status === "waiting" && task.updatedAt && daysBetween(today, (task.updatedAt || "").slice(0, 10)) >= 3);
  if (longWaiting.length) {
    insights.push({
      type: "long_waiting",
      content: `${longWaiting.length} 项任务等待超过 3 天，例如「${longWaiting[0].title}」。`,
      why: "长期等待通常意味着依赖方未响应",
      evidenceRefs: longWaiting.slice(0, 3).map((task) => task.id),
      action: "确认等待原因并推进依赖方"
    });
  }

  if (!insights.length) {
    insights.push({
      type: "manager_team_insight",
      content: "团队当前没有明显失速、重复阻塞或负载异常，保持现有节奏。",
      why: "对项目事件、阻塞与成员负载扫描后未发现异常",
      evidenceRefs: [],
      action: "无需立即介入"
    });
  }
  return insights.slice(0, 5);
}

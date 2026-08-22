import crypto from "node:crypto";
import { parseFeishuCommand } from "./feishu.mjs";
import { workspaceDateKey } from "./workspace-time.mjs";
import {
  ensureFeishuMember,
  findDirectoryWorkspace,
} from "./feishu-directory.mjs";
import { configuredAIProviders, generateAIText } from "./ai-provider.mjs";
import { buildReportDraft, reportDueAt, reportWindow } from "./reporting.mjs";
import {
  buildGrowthTrajectory,
  dailyPlanTaskId,
  formatPlanItems,
  interpretDailyPlan,
  isDailyPlanCorrection,
  parseAIProgressProposals,
  parseDailyPlanItems,
  validateDailyPlanCandidates,
  removedPlanTaskIds,
  reportSchedulePhase,
  submittedReportWorkflow,
} from "./role-work-loop.mjs";

const ABSOLUTE_PATH =
  /(?:\/(?:Users|home|Volumes|private|tmp)\/[^\s"'，。；;）)\]]+|[A-Za-z]:\\[^\r\n"']+)/g;

export class FeishuCommandError extends Error {
  constructor(message) {
    super(message);
    this.name = "FeishuCommandError";
  }
}

export function teamFeishuStatus(env = process.env) {
  const missing = [
    !env.FEISHU_APP_ID && "FEISHU_APP_ID",
    !env.FEISHU_APP_SECRET && "FEISHU_APP_SECRET",
    env.OPC_DATA_BACKEND === "supabase" &&
      !env.NEXT_PUBLIC_SUPABASE_URL &&
      "NEXT_PUBLIC_SUPABASE_URL",
    env.OPC_DATA_BACKEND === "supabase" &&
      !env.SUPABASE_SERVICE_ROLE_KEY &&
      "SUPABASE_SERVICE_ROLE_KEY",
  ].filter(Boolean);
  return {
    enabled: missing.length === 0,
    teamMode: env.OPC_DATA_BACKEND === "supabase",
    missing,
  };
}

export function redactFeishuText(value, max = 2000) {
  return String(value || "")
    .replace(ABSOLUTE_PATH, "[已隐藏本机路径]")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .slice(0, max);
}

function taskSort(a, b) {
  return (
    (a.end_date || "9999-12-31").localeCompare(b.end_date || "9999-12-31") ||
    ({ high: 0, normal: 1, low: 2 }[a.priority] ?? 1) -
      ({ high: 0, normal: 1, low: 2 }[b.priority] ?? 1)
  );
}

export function buildMemberToday(snapshot, userId, today = workspaceDateKey()) {
  const activeProjects = new Set(
    (snapshot.projects || [])
      .filter((project) => ["active", "waiting"].includes(project.status))
      .map((project) => project.id),
  );
  const active = (snapshot.tasks || []).filter(
    (task) =>
      task.assignee_id === userId &&
      task.status !== "done" &&
      (!task.project_id || activeProjects.has(task.project_id)),
  );
  const actionable = active.filter((task) => task.status !== "waiting");
  return {
    plannedToday: actionable
      .filter((task) => task.planned_date === today)
      .sort(taskSort),
    overdue: actionable
      .filter((task) => task.end_date && task.end_date < today)
      .sort(taskSort),
    dueToday: actionable
      .filter((task) => task.end_date === today)
      .sort(taskSort),
    waiting: active.filter((task) => task.status === "waiting").sort(taskSort),
    recommended: actionable
      .filter(
        (task) => !task.planned_date && (!task.end_date || task.end_date > today),
      )
      .sort(taskSort)
      .slice(0, 3),
  };
}

export function formatMemberDailyBrief(
  snapshot,
  binding,
  today = workspaceDateKey(),
) {
  const buckets = buildMemberToday(snapshot, binding.user_id, today);
  const due = [...buckets.overdue, ...buckets.dueToday];
  const tasks = [
    ...buckets.plannedToday,
    ...due,
    ...buckets.recommended,
    ...buckets.waiting,
  ]
    .filter(
      (task, index, all) =>
        all.findIndex((item) => item.id === task.id) === index,
    )
    .slice(0, 8);
  const lines = tasks.length
    ? tasks.map((task, index) => {
        const project = (snapshot.projects || []).find(
          (item) => item.id === task.project_id,
        );
        return `${index + 1}. [${task.id.slice(0, 6)}] ${redactFeishuText(task.title, 180)}\n   ${redactFeishuText(project?.name || "未归属项目", 120)}${task.end_date ? ` · ${task.end_date}` : ""}`;
      })
    : [
        "今天没有分配给你的待推进任务。你也可以直接把今天做过的事发给我，我会帮你留下工作记录。",
      ];
  const records = (snapshot.workRecords || [])
    .filter(
      (record) =>
        record.user_id === binding.user_id &&
        record.record_date === today &&
        parseFeishuCommand(record.raw_text).type === "record",
    )
    .slice(0, 5)
    .map(
      (record) =>
        `- ${redactFeishuText(record.raw_text, 160).replace(/\s*\n+\s*/g, " ")}`,
    );
  return [
    `今日工作 · ${today.slice(5).replace("-", "月")}日`,
    ...(records.length ? ["", "今天已记录：", ...records] : []),
    "",
    ...lines,
    "",
    "直接发工作进展即可记录；也可回复：完成 任务名｜等待 任务名 | 原因",
  ].join("\n");
}

export function resolveMemberTask(snapshot, userId, reference) {
  const needle = String(reference || "")
    .trim()
    .toLowerCase();
  if (!needle) throw new FeishuCommandError("请写任务名称或消息中的任务编号");
  const activeProjects = new Set(
    (snapshot.projects || [])
      .filter((project) => ["active", "waiting"].includes(project.status))
      .map((project) => project.id),
  );
  const candidates = (snapshot.tasks || []).filter(
    (task) =>
      task.assignee_id === userId &&
      task.status !== "done" &&
      (!task.project_id || activeProjects.has(task.project_id)),
  );
  const exact = candidates.filter(
    (task) =>
      task.id.toLowerCase().startsWith(needle) ||
      task.title.toLowerCase() === needle,
  );
  const matches = exact.length
    ? exact
    : candidates.filter((task) => task.title.toLowerCase().includes(needle));
  if (!matches.length)
    throw new FeishuCommandError(`没有找到分配给你的进行中任务：${reference}`);
  if (matches.length > 1)
    throw new FeishuCommandError(
      `找到多个任务，请使用编号：${matches
        .slice(0, 5)
        .map((task) => `${task.id.slice(0, 6)} ${task.title}`)
        .join("；")}`,
    );
  return matches[0];
}

export function reportReminderRecipients(
  assignments,
  activeMembers,
  bindings,
  policyId,
) {
  const active = new Set((activeMembers || []).map((item) => item.user_id));
  const bound = new Set(
    (bindings || []).filter((item) => item.chat_id).map((item) => item.user_id),
  );
  return (assignments || []).filter(
    (item) =>
      item.policy_id === policyId &&
      active.has(item.user_id) &&
      bound.has(item.user_id),
  );
}

function helpText() {
  return [
    "我是珠峰 AI 工作助理。",
    "",
    "你可以直接把今天的工作、进展、问题和想法发给我，我会先保存为个人工作记录。",
    "",
    "当前可用：",
    "今日工作（查看任务与记录）",
    "今日计划 / 周报 / 双周报（生成草稿）",
    "提交今日计划：修改后的内容",
    "修改日报：修订后的完整内容",
    "完成 任务名或编号",
    "等待 任务名 | 原因",
    "记录：一段工作进展",
    "",
    "所有报告都要由你确认后才会正式提交。",
  ].join("\n");
}

function bindingHelpText() {
  return [
    "你好，我是珠峰 AI 工作助理。",
    "",
    "你还没有绑定珠峰 AI Work OS，暂时不能保存工作记录或查看个人任务。",
    "",
    "绑定步骤：",
    "1. 联系团队管理员开通珠峰 AI Work OS 账号。",
    "2. 使用管理员提供的地址登录，首次登录先修改临时密码。",
    "3. 打开“账号与集成”，选择团队并生成一次性绑定码。",
    "4. 回到这里发送：绑定工作台 12位绑定码",
    "",
    "绑定完成后，直接发送工作进展即可保存为个人工作记录。",
  ].join("\n");
}

export async function processTeamFeishuMessage({
  data,
  service,
  sendText,
  recordLocal,
}) {
  const { sender, message } = data || {};
  if (sender?.sender_type !== "user" || message?.message_type !== "text")
    return { ignored: true };
  const openId = sender.sender_id?.open_id || "";
  const chatId = message.chat_id || "";
  const messageId = message.message_id || "";
  if (!openId || !chatId || !messageId) return { ignored: true };
  let rawText = "";
  try {
    rawText = JSON.parse(message.content || "{}").text || "";
  } catch {}
  const command = parseFeishuCommand(rawText);
  let binding = await service.getBinding(openId);
  if (
    (!binding || !binding.chat_id) &&
    command.type !== "bind" &&
    service.ensureBinding
  ) {
    try {
      binding = await service.ensureBinding(openId, chatId);
    } catch {}
  }
  if (!binding && !["bind", "help"].includes(command.type)) {
    await sendText(chatId, bindingHelpText(), `unbound:${messageId}`);
    return { unbound: true };
  }
  if (!(await service.claimEvent(messageId, openId, command.type)))
    return { duplicate: true };

  try {
    let activeBinding = binding;
    let reply;
    if (command.type === "bind") {
      const code = command.code;
      if (!code) throw new FeishuCommandError("请发送：绑定工作台 12位绑定码");
      activeBinding = await service.redeemBinding(code, openId, chatId);
      reply = `绑定成功：${activeBinding.workspace_name || "珠峰 AI Work OS"}\n\n${helpText()}`;
    } else if (command.type === "help") {
      reply = activeBinding ? helpText() : bindingHelpText();
    } else if (command.type === "report_draft") {
      const report = await service.createReportDraft(
        activeBinding,
        command.reportType,
      );
      const label = {
        daily_plan: "今日计划",
        weekly: "周报",
        biweekly: "双周报",
      }[command.reportType];
      reply = ["submitted", "late"].includes(report.status)
        ? `${label}已经提交。\n\n${report.content}\n\n需要修订请发送：修改日报：修订后的完整内容`
        : `${label}草稿\n\n${report.content}\n\n请修改后发送：提交${label}：你的最终内容`;
    } else if (command.type === "daily_plan_text") {
      const report = await service.captureDailyPlanText(
        activeBinding,
        command.content,
        messageId,
      );
      if (report.workflow_state?.ai_status === "unavailable") {
        reply = "我已把原文保存为今日计划草稿。AI 语义解释暂不可用，所以没有创建或修改任务；你可以稍后重试，或使用 [日常]、[临时]、[公司主线:项目名] 的格式提交。";
      } else {
        const lines = (report.workflow_state?.semantic_candidates || [])
          .map((item, index) => `${index + 1}. ${item.title}`)
          .join("\n");
        const ambiguous = (report.workflow_state?.semantic_candidates || []).some(
          (item) => item.matchStatus === "ambiguous",
        );
        reply = ambiguous
          ? `我识别到这是一份今日计划，但以下事项仍需要明确项目：\n\n${lines}\n\n请发送“修改日报：完整内容”后重新提交。`
          : `我识别到这是一份今日计划，并按语义整理为：\n\n${lines}\n\n确认无误请回复“确认”或“确认今日计划”；确认前不会创建任务。`;
      }
    } else if (command.type === "daily_plan_correction") {
      const report = await service.promoteLatestWorkRecord(
        activeBinding,
        messageId,
      );
      const lines = (report.workflow_state?.semantic_candidates || [])
        .map((item, index) => `${index + 1}. ${item.title}`)
        .join("\n");
      reply = report.workflow_state?.ai_status === "unavailable"
        ? "明白了，上一条已经保存为今日计划草稿。AI 暂不可用，任务没有变化；请稍后重试或改用明确分类格式。"
        : `明白了，上一条已经转成今日计划候选：\n\n${lines}\n\n确认无误请回复“确认”或“确认今日计划”；确认前不会创建任务。`;
    } else if (command.type === "confirm_progress") {
      const report = await service.confirmMorningProgress(
        activeBinding,
        messageId,
      );
      reply = `进度已经按你的确认写入工作证据。日常职责只记录本次结果，不会被永久完成。\n\n今日计划草稿\n${report.content}\n\n修改后发送：提交日报：你的最终内容`;
    } else if (command.type === "revise_progress") {
      const proposal = await service.captureMorningFeedback(
        activeBinding,
        command.content,
        messageId,
        true,
      );
      reply = proposal.reply;
    } else if (command.type === "confirm_daily_plan") {
      const report = await service.confirmDailyPlan(activeBinding, messageId);
      reply = `今日计划确认成功${report.status === "late" ? "（迟交）" : ""}。网页工作台已同步。`;
    } else if (command.type === "confirm_context") {
      const pending = await service.pendingConfirmation(activeBinding);
      if (pending === "daily_plan") {
        const report = await service.confirmDailyPlan(activeBinding, messageId);
        reply = `今日计划确认成功${report.status === "late" ? "（迟交）" : ""}。网页工作台已同步。`;
      } else if (pending === "progress") {
        const report = await service.confirmMorningProgress(
          activeBinding,
          messageId,
        );
        reply = `进度已经按你的确认写入工作证据。日常职责只记录本次结果，不会被永久完成。\n\n今日计划草稿\n${report.content}\n\n修改后发送：提交日报：你的最终内容`;
      } else {
        throw new FeishuCommandError("当前没有等待确认的计划或进度");
      }
    } else if (["report_submit", "report_revise"].includes(command.type)) {
      const report = await service.submitReport(
        activeBinding,
        command.reportType,
        command.content,
        { allowRevision: command.type === "report_revise" },
      );
      const label = {
        daily_plan: "今日计划",
        weekly: "周报",
        biweekly: "双周报",
      }[command.reportType];
      if (report.ai_unavailable) {
        reply = `原始${label}已经保存，但 AI 语义解释暂不可用，所以没有修改任何任务。你可以稍后重试，或使用 [日常]、[临时]、[公司主线:项目名] 的明确格式提交。`;
      } else if (report.confirmation_required) {
        const lines = (report.workflow_state?.semantic_candidates || [])
          .map(
            (item, index) =>
              `${index + 1}. [${item.kind === "project" ? "主线" : item.kind === "routine" ? "日常" : "临时"}] ${item.title}${item.projectName ? ` · ${item.projectName}` : ""}`,
          )
          .join("\n");
        const ambiguous = (report.workflow_state?.semantic_candidates || []).some(
          (item) => item.matchStatus === "ambiguous",
        );
        reply = ambiguous
          ? `我整理出了以下事项，但仍有项目或任务不明确：\n${lines}\n\n请发送“修改日报：完整内容”，明确主线项目后再提交。`
          : `我整理出了以下新任务：\n${lines}\n\n确认无误请回复“确认”或“确认今日计划”；这一步还没有创建任务。`;
      } else {
        reply = `${label}${command.type === "report_revise" ? "修订" : "提交"}成功${report.status === "late" ? "（迟交）" : ""}。网页工作台已同步。`;
      }
    } else if (command.type === "review") {
      reply =
        "AI 工作复盘入口已经预留。当前 V0.1 先积累真实工作数据；下一阶段会基于日报、周报、任务完成与阻塞记录给出复盘建议。";
    } else if (command.type === "today") {
      reply = formatMemberDailyBrief(
        await service.readSnapshot(activeBinding),
        activeBinding,
      );
    } else if (command.type === "complete") {
      const snapshot = await service.readSnapshot(activeBinding);
      const task = resolveMemberTask(
        snapshot,
        activeBinding.user_id,
        command.reference,
      );
      const result = await service.completeTask(
        activeBinding,
        task.id,
        messageId,
      );
      reply = `已完成：${redactFeishuText(result.title || task.title, 180)}${result.project_closing ? "\n所属项目已进入待收尾。" : ""}`;
    } else if (command.type === "wait") {
      const snapshot = await service.readSnapshot(activeBinding);
      const task = resolveMemberTask(
        snapshot,
        activeBinding.user_id,
        command.reference,
      );
      const result = await service.waitTask(
        activeBinding,
        task.id,
        command.blocker,
        messageId,
      );
      reply = `已记录阻塞：${redactFeishuText(result.title || task.title, 180)}\n原因：${redactFeishuText(command.blocker, 600)}`;
    } else if (command.type === "record") {
      const morning = service.captureMorningFeedback
        ? await service.captureMorningFeedback(
            activeBinding,
            command.content,
            messageId,
          )
        : null;
      if (morning?.handled) {
        reply = morning.reply;
      } else if (service.createWorkRecord) {
        await service.createWorkRecord(
          activeBinding,
          command.content,
          messageId,
        );
      } else if (recordLocal) {
        await recordLocal({
          workspaceId: activeBinding.workspace_id,
          userId: activeBinding.user_id,
          content: command.content,
          messageId,
        });
      } else {
        throw new Error("个人工作记录入口未配置");
      }
      if (!reply)
        reply =
          "已保存为个人工作记录。后续日报、周报和复盘会优先基于这些真实记录生成。";
    } else {
      throw new FeishuCommandError(helpText());
    }
    await sendText(chatId, reply, `reply:${messageId}`);
    await service.finishEvent(messageId, "succeeded", "");
    return { ok: true, command: command.type, binding: activeBinding };
  } catch (error) {
    const messageText = redactFeishuText(error.message || String(error), 500);
    if (error instanceof FeishuCommandError) {
      await sendText(
        chatId,
        `没有修改珠峰 AI Work OS：${messageText}`,
        `reply:${messageId}`,
      );
      await service.finishEvent(messageId, "succeeded", "");
      return { ok: false, userError: true };
    }
    await service.finishEvent(messageId, "failed", messageText);
    try {
      await sendText(
        chatId,
        "操作暂时失败，原工作数据未回滚；系统会保留失败记录并安全重试。",
        `reply:${messageId}`,
      );
    } catch {}
    throw new Error(messageText);
  }
}

export async function queueTeamDailyBriefs(
  service,
  today = workspaceDateKey(),
) {
  await service.enqueueDueNotifications(today);
  for (const binding of await service.listBindings()) {
    const snapshot = await service.readSnapshot(binding);
    await service.queueNotification({
      id: crypto.randomUUID(),
      workspace_id: binding.workspace_id,
      user_id: binding.user_id,
      type: "daily",
      title: "今日工作",
      body: formatMemberDailyBrief(snapshot, binding, today),
      dedupe_key: `daily:${binding.user_id}:${today}`,
    });
  }
}

export async function deliverTeamOutbox(service, sendText, limit = 20) {
  const rows = await service.claimOutbox(limit);
  for (const row of rows) {
    try {
      await sendText(
        row.chat_id,
        [row.title, row.body]
          .filter(Boolean)
          .map((item) => redactFeishuText(item))
          .join("\n"),
        row.id,
      );
      await service.finishOutbox(row.id, true, "");
    } catch (error) {
      await service.finishOutbox(
        row.id,
        false,
        redactFeishuText(error.message || String(error), 500),
      );
    }
  }
  return rows.length;
}

export function createTeamFeishuService({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const status = teamFeishuStatus(env);
  if (!status.teamMode || !status.enabled)
    throw new Error(
      `飞书团队模式未启用：缺少 ${status.missing.join("、") || "OPC_DATA_BACKEND=supabase"}`,
    );
  const base = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const request = async (path, { method = "GET", body, prefer = "" } = {}) => {
    const response = await fetchImpl(`${base}${path}`, {
      method,
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...(prefer ? { prefer } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let result = null;
    try {
      result = text ? JSON.parse(text) : null;
    } catch {
      result = text;
    }
    if (!response.ok)
      throw new Error(
        result?.message ||
          result?.error ||
          `Supabase 请求失败：${response.status}`,
      );
    return result;
  };
  const rpc = (name, body) =>
    request(`/rest/v1/rpc/${name}`, { method: "POST", body });
  const query = (table, params) =>
    request(`/rest/v1/${table}?${new URLSearchParams(params)}`);
  const loadDailyData = async (binding) => {
    const workspace = `eq.${binding.workspace_id}`;
    const [
      policies,
      assignments,
      projects,
      tasks,
      workEvents,
      workResults,
      workReports,
      aiSettings,
    ] = await Promise.all([
      query("report_policies", {
        select: "*",
        workspace_id: workspace,
        report_type: "eq.daily_plan",
        enabled: "eq.true",
      }),
      query("report_policy_members", {
        select: "policy_id,user_id",
        user_id: `eq.${binding.user_id}`,
      }),
      query("projects", {
        select: "id,name,status,department_id",
        workspace_id: workspace,
      }),
      query("tasks", {
        select: "*",
        workspace_id: workspace,
        assignee_id: `eq.${binding.user_id}`,
      }),
      query("work_events", {
        select: "*",
        workspace_id: workspace,
        order: "created_at.desc",
        limit: "300",
      }),
      query("work_results", {
        select: "*",
        user_id: `eq.${binding.user_id}`,
        order: "submitted_at.desc",
        limit: "100",
      }),
      query("work_reports", {
        select: "*",
        workspace_id: workspace,
        user_id: `eq.${binding.user_id}`,
        report_type: "eq.daily_plan",
        order: "period_end.desc",
        limit: "60",
      }),
      query("workspace_ai_settings", {
        select: "provider_id,model",
        workspace_id: workspace,
        limit: "1",
      }),
    ]);
    const assigned = new Set((assignments || []).map((item) => item.policy_id));
    const policy = (policies || []).find((item) => assigned.has(item.id));
    if (!policy)
      throw new FeishuCommandError(
        "当前账号还没有分配今日计划规则，请联系管理者",
      );
    return {
      policy,
      projects: projects || [],
      tasks: tasks || [],
      work_events: workEvents || [],
      work_results: workResults || [],
      work_reports: workReports || [],
      ai_settings: aiSettings?.[0] || {},
    };
  };
  const saveDailyPlanDraft = async (
    binding,
    content,
    evidence,
    sourceMessageId,
  ) => {
    const data = await loadDailyData(binding);
    const available = configuredAIProviders(env);
    const selected =
      available.find((item) => item.id === data.ai_settings.provider_id) ||
      available[0];
    const interpretation = await interpretDailyPlan(content, {
      projects: data.projects,
      tasks: data.tasks,
      userId: binding.user_id,
      providerId: selected?.id || "",
      model: data.ai_settings.model || selected?.model || "",
      env,
      fetchImpl,
    });
    if (interpretation.errors.length && !interpretation.items.length)
      throw new FeishuCommandError(interpretation.errors.join("；"));
    if (!interpretation.items.length && !interpretation.aiUnavailable)
      throw new FeishuCommandError(
        "没有识别到可执行的计划事项，请明确写出今天要推进的行动",
      );
    const window = reportWindow("daily_plan");
    const row = {
      id: crypto.randomUUID(),
      workspace_id: binding.workspace_id,
      policy_id: data.policy.id,
      user_id: binding.user_id,
      report_type: "daily_plan",
      period_start: window.start,
      period_end: window.end,
      due_at: reportDueAt(data.policy, window.end),
      status: "draft",
      content: String(content || "").trim().slice(0, 12000),
      evidence_refs: evidence ? [{ type: "work_record", id: evidence.id }] : [],
      workflow_state: {
        phase: interpretation.items.length
          ? "awaiting_plan_confirmation"
          : "draft_ready",
        plan_items: [],
        semantic_candidates: interpretation.items,
        ignored_segments: interpretation.ignoredSegments || [],
        pending_content: String(content || "").trim().slice(0, 12000),
        pending_source: "feishu",
        pending_revision: false,
        ai_status: interpretation.aiUnavailable ? "unavailable" : "ready",
        source_message_id: sourceMessageId,
      },
      generated_by: interpretation.generatedBy || "rules:intent",
      updated_at: new Date().toISOString(),
    };
    const saved = await request(
      "/rest/v1/work_reports?on_conflict=workspace_id,user_id,report_type,period_start,period_end",
      {
        method: "POST",
        body: row,
        prefer: "resolution=merge-duplicates,return=representation",
      },
    );
    return saved?.[0] || row;
  };
  const currentMorningReport = async (binding) =>
    (
      await query("work_reports", {
        select: "*",
        workspace_id: `eq.${binding.workspace_id}`,
        user_id: `eq.${binding.user_id}`,
        report_type: "eq.daily_plan",
        period_end: `eq.${workspaceDateKey()}`,
        order: "updated_at.desc",
        limit: "1",
      })
    )?.[0] || null;
  return {
    async getBinding(openId) {
      const binding =
        (
          await query("feishu_user_bindings", {
            select: "user_id,workspace_id,open_id,chat_id,workspaces(name)",
            open_id: `eq.${openId}`,
            limit: "1",
          })
        )?.[0] || null;
      if (!binding) return null;
      const active = await query("workspace_members", {
        select: "user_id",
        workspace_id: `eq.${binding.workspace_id}`,
        user_id: `eq.${binding.user_id}`,
        active: "eq.true",
        limit: "1",
      });
      return active?.length ? binding : null;
    },
    async ensureBinding(openId, chatId) {
      const workspaceId =
        env.FEISHU_TEAM_WORKSPACE_ID ||
        (await findDirectoryWorkspace(openId, { env, fetchImpl }));
      const member = await ensureFeishuMember({
        workspaceId,
        openId,
        chatId,
        env,
        fetchImpl,
      });
      return {
        ...member,
        workspaces: { name: "珠峰 AI Work OS" },
        workspace_name: "珠峰 AI Work OS",
      };
    },
    async claimEvent(messageId, openId, command) {
      return Boolean(
        await rpc("claim_feishu_event", {
          event_message_id: messageId,
          sender_open_id: openId,
          command_name: command,
        }),
      );
    },
    async finishEvent(messageId, statusName, error) {
      await rpc("finish_feishu_event", {
        event_message_id: messageId,
        result_status: statusName,
        error_message: error,
      });
    },
    async redeemBinding(code, openId, chatId) {
      const result = await rpc("redeem_feishu_binding_code", {
        raw_code: code,
        sender_open_id: openId,
        sender_chat_id: chatId,
      });
      return Array.isArray(result) ? result[0] : result;
    },
    async readSnapshot(binding) {
      const workspace = `eq.${binding.workspace_id}`;
      const [projects, tasks, workRecords] = await Promise.all([
        query("projects", {
          select: "id,name,status,owner_id,department_id",
          workspace_id: workspace,
        }),
        query("tasks", {
          select:
            "id,project_id,title,status,priority,end_date,planned_date,work_type,assignee_id",
          workspace_id: workspace,
          assignee_id: `eq.${binding.user_id}`,
        }),
        query("work_records", {
          select: "id,user_id,raw_text,record_date,created_at",
          workspace_id: workspace,
          user_id: `eq.${binding.user_id}`,
          record_date: `eq.${workspaceDateKey()}`,
          order: "created_at.asc",
          limit: "5",
        }),
      ]);
      return { projects, tasks, workRecords };
    },
    async createWorkRecord(binding, content, eventId) {
      return rpc("feishu_create_work_record", {
        sender_open_id: binding.open_id,
        event_message_id: eventId,
        work_text: content,
      });
    },
    async captureDailyPlanText(binding, content, eventId) {
      const record = await this.createWorkRecord(binding, content, eventId);
      return saveDailyPlanDraft(binding, content, record, eventId);
    },
    async pendingConfirmation(binding) {
      const phase = (await currentMorningReport(binding))?.workflow_state?.phase;
      if (phase === "awaiting_plan_confirmation") return "daily_plan";
      if (phase === "awaiting_progress_confirmation") return "progress";
      return "";
    },
    async promoteLatestWorkRecord(binding, eventId) {
      const records = await query("work_records", {
        select: "id,raw_text,created_at",
        workspace_id: `eq.${binding.workspace_id}`,
        user_id: `eq.${binding.user_id}`,
        order: "created_at.desc",
        limit: "5",
      });
      const latest = (records || []).find(
        (item) => item.raw_text && !isDailyPlanCorrection(item.raw_text),
      );
      if (!latest)
        throw new FeishuCommandError(
          "没有找到可以转成日报的上一条工作安排，请重新发送完整计划",
        );
      return saveDailyPlanDraft(binding, latest.raw_text, latest, eventId);
    },
    async captureMorningFeedback(binding, content, eventId, force = false) {
      const report = await currentMorningReport(binding);
      const phase = report?.workflow_state?.phase;
      if (
        !report ||
        (!force &&
          !["awaiting_feedback", "awaiting_progress_confirmation"].includes(
            phase,
          ))
      )
        return null;
      if (
        force &&
        !["awaiting_feedback", "awaiting_progress_confirmation"].includes(phase)
      )
        throw new FeishuCommandError("当前没有等待修改的进度确认");
      const record = await this.createWorkRecord(binding, content, eventId);
      const data = await loadDailyData(binding);
      const previousReport = {
        user_id: binding.user_id,
        content: report.workflow_state?.previous_report_content || "",
        workflow_state: {
          plan_items: report.workflow_state?.previous_plan_items || [],
        },
      };
      const planItems = previousReport.workflow_state.plan_items;
      const available = configuredAIProviders(env);
      const selected =
        available.find((item) => item.id === data.ai_settings.provider_id) ||
        available[0];
      let proposals = [];
      if (selected) {
        try {
          const ai = await generateAIText({
            providerId: selected.id,
            model: data.ai_settings.model || selected.model,
            system:
              "你是工作进度解释器。只根据员工反馈和上一份计划输出 JSON 数组，不评价绩效，不补写事实。项目或临时任务 action 只能是 complete、continue、waiting；日常任务写 result_summary。",
            prompt: JSON.stringify({ plan_items: planItems, feedback: content }),
            env,
            fetchImpl,
          });
          proposals = parseAIProgressProposals(ai.text, planItems, content);
        } catch {}
      }
      if (!proposals.length) {
        await request(
          `/rest/v1/work_reports?${new URLSearchParams({ id: `eq.${report.id}`, workspace_id: `eq.${binding.workspace_id}`, user_id: `eq.${binding.user_id}` })}`,
          {
            method: "PATCH",
            body: {
              workflow_state: {
                ...(report.workflow_state || {}),
                phase: "awaiting_feedback",
                feedback_record_id: record.id,
                feedback_text: String(content).slice(0, 4000),
                progress_proposals: [],
                ai_status: "unavailable",
              },
              updated_at: new Date().toISOString(),
            },
            prefer: "return=minimal",
          },
        );
        return {
          handled: true,
          reply:
            "你的原始反馈已经保存。AI 进度解释暂时不可用，所以我没有修改任何任务；你可以稍后重试，或直接发送今天的完整计划。",
        };
      }
      const workflow = {
        ...(report.workflow_state || {}),
        phase: "awaiting_progress_confirmation",
        feedback_record_id: record.id,
        feedback_text: String(content).slice(0, 4000),
        progress_proposals: proposals,
      };
      await request(
        `/rest/v1/work_reports?${new URLSearchParams({ id: `eq.${report.id}`, workspace_id: `eq.${binding.workspace_id}`, user_id: `eq.${binding.user_id}` })}`,
        {
          method: "PATCH",
          body: {
            workflow_state: workflow,
            updated_at: new Date().toISOString(),
          },
          prefer: "return=minimal",
        },
      );
      const actionLabel = {
        complete: "完成",
        continue: "继续推进",
        waiting: "等待/阻塞",
        record_result: "记录日常结果",
      };
      const lines = proposals.length
        ? proposals
            .map(
              (item, index) =>
                `${index + 1}. ${item.title} → ${actionLabel[item.action]}`,
            )
            .join("\n")
        : "上一份计划没有可关联的任务，我会保留你的原始反馈，不自动修改任务。";
      return {
        handled: true,
        reply: `我先这样理解你的进度：\n${lines}\n\n这一步还没有修改任何任务。正确请回复“确认进度”；需要调整请回复“修改进度：……”`,
      };
    },
    async confirmMorningProgress(binding, eventId) {
      const report = await currentMorningReport(binding);
      if (
        !report ||
        report.workflow_state?.phase !== "awaiting_progress_confirmation"
      )
        throw new FeishuCommandError(
          "当前没有等待确认的进度；请先回复上一份计划完成得怎么样",
        );
      const data = await loadDailyData(binding);
      const activeProjects = new Set(
        data.projects
          .filter((project) => ["active", "waiting"].includes(project.status))
          .map((project) => project.id),
      );
      const taskMap = new Map(
        data.tasks
          .filter(
            (task) =>
              task.assignee_id === binding.user_id &&
              task.status !== "done" &&
              (!task.project_id || activeProjects.has(task.project_id)),
          )
          .map((task) => [task.id, task]),
      );
      for (const proposal of report.workflow_state.progress_proposals || []) {
        const task = taskMap.get(proposal.task_id);
        if (!task) continue;
        if (proposal.action === "complete" && task.work_type !== "routine") {
          await request(
            `/rest/v1/tasks?${new URLSearchParams({ id: `eq.${task.id}`, workspace_id: `eq.${binding.workspace_id}`, assignee_id: `eq.${binding.user_id}` })}`,
            {
              method: "PATCH",
              body: {
                status: "done",
                blocker: "",
                completed_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            },
          );
          task.status = "done";
        } else if (proposal.action === "waiting") {
          await request(
            `/rest/v1/tasks?${new URLSearchParams({ id: `eq.${task.id}`, workspace_id: `eq.${binding.workspace_id}`, assignee_id: `eq.${binding.user_id}` })}`,
            {
              method: "PATCH",
              body: {
                status: "waiting",
                blocker: String(proposal.blocker || "等待进一步信息").slice(
                  0,
                  600,
                ),
                updated_at: new Date().toISOString(),
              },
            },
          );
          task.status = "waiting";
        } else if (proposal.action === "continue" && task.status !== "done") {
          await request(
            `/rest/v1/tasks?${new URLSearchParams({ id: `eq.${task.id}`, workspace_id: `eq.${binding.workspace_id}`, assignee_id: `eq.${binding.user_id}` })}`,
            {
              method: "PATCH",
              body: {
                status: "in_progress",
                updated_at: new Date().toISOString(),
              },
            },
          );
          task.status = "in_progress";
        } else if (
          proposal.action === "record_result" &&
          task.work_type === "routine"
        ) {
          await request("/rest/v1/work_results", {
            method: "POST",
            body: {
              id: crypto.randomUUID(),
              work_item_id: task.id,
              user_id: binding.user_id,
              summary: String(
                proposal.result_summary ||
                  report.workflow_state.feedback_text ||
                  "已完成本次日常职责",
              ).slice(0, 3000),
              result_status: "submitted",
            },
          });
        }
        await request("/rest/v1/work_events", {
          method: "POST",
          body: {
            workspace_id: binding.workspace_id,
            user_id: binding.user_id,
            work_item_id: task.id,
            project_id: task.project_id || null,
            event_type: "morning_progress_confirmed",
            from_state: "",
            to_state: proposal.action,
            payload: { title: task.title, source_message_id: eventId },
          },
        });
      }
      const carryIds = new Set(
        (report.workflow_state.progress_proposals || [])
          .filter((item) => ["continue", "waiting"].includes(item.action))
          .map((item) => item.task_id),
      );
      const planItems = data.tasks
        .filter(
          (task) =>
            task.assignee_id === binding.user_id &&
            task.status !== "done" &&
            (task.work_type === "routine" ||
              task.planned_date === workspaceDateKey() ||
              carryIds.has(task.id)),
        )
        .map((task) => {
          const project = data.projects.find(
            (item) => item.id === task.project_id,
          );
          return {
            kind: task.work_type || (task.project_id ? "project" : "adhoc"),
            scope: project
              ? project.department_id
                ? "department"
                : "company"
              : "",
            title: task.title,
            taskId: task.id,
            projectId: project?.id || "",
            projectName: project?.name || "",
          };
        });
      const content = planItems.length
        ? formatPlanItems(planItems)
        : "1. [临时] 请补充今天最重要的工作";
      const workflow = {
        ...(report.workflow_state || {}),
        phase: "draft_ready",
        progress_confirmed_at: new Date().toISOString(),
        plan_items: planItems,
      };
      const saved = await request(
        `/rest/v1/work_reports?${new URLSearchParams({ id: `eq.${report.id}`, workspace_id: `eq.${binding.workspace_id}`, user_id: `eq.${binding.user_id}` })}`,
        {
          method: "PATCH",
          body: {
            content,
            workflow_state: workflow,
            updated_at: new Date().toISOString(),
          },
          prefer: "return=representation",
        },
      );
      return saved?.[0] || { ...report, content, workflow_state: workflow };
    },
    async createReportDraft(binding, reportType) {
      const workspace = `eq.${binding.workspace_id}`;
      const [
        policies,
        members,
        projects,
        tasks,
        workRecords,
        workEvents,
        workResults,
        workReports,
        aiSettings,
      ] = await Promise.all([
        query("report_policies", {
          select: "*",
          workspace_id: workspace,
          report_type: `eq.${reportType}`,
          enabled: "eq.true",
        }),
        query("report_policy_members", {
          select: "policy_id,user_id",
          user_id: `eq.${binding.user_id}`,
        }),
        query("projects", { select: "*", workspace_id: workspace }),
        query("tasks", {
          select: "*",
          workspace_id: workspace,
          assignee_id: `eq.${binding.user_id}`,
        }),
        query("work_records", {
          select: "*",
          workspace_id: workspace,
          user_id: `eq.${binding.user_id}`,
          order: "created_at.asc",
          limit: "200",
        }),
        query("work_events", {
          select: "*",
          workspace_id: workspace,
          user_id: `eq.${binding.user_id}`,
          order: "created_at.asc",
          limit: "500",
        }),
        query("work_results", {
          select: "*",
          user_id: `eq.${binding.user_id}`,
          order: "submitted_at.asc",
          limit: "200",
        }),
        query("work_reports", {
          select: "*",
          workspace_id: workspace,
          user_id: `eq.${binding.user_id}`,
          order: "period_end.desc",
          limit: "60",
        }),
        query("workspace_ai_settings", {
          select: "*",
          workspace_id: workspace,
          limit: "1",
        }),
      ]);
      const assigned = new Set((members || []).map((item) => item.policy_id));
      const policy = (policies || []).find((item) => assigned.has(item.id));
      if (!policy)
        throw new FeishuCommandError(
          "当前账号还没有分配这类报告规则，请联系管理员",
        );
      const window = reportWindow(reportType);
      const existing = (workReports || []).find(
        (item) =>
          item.report_type === reportType &&
          item.period_start === window.start &&
          item.period_end === window.end,
      );
      if (existing && ["submitted", "late"].includes(existing.status)) {
        return existing;
      }
      const available = configuredAIProviders(env);
      const selected =
        available.find((item) => item.id === aiSettings?.[0]?.provider_id) ||
        available[0];
      const draft = await buildReportDraft({
        snapshot: {
          projects,
          tasks,
          work_records: workRecords,
          work_events: workEvents,
          work_results: workResults,
          work_reports: workReports,
        },
        userId: binding.user_id,
        type: reportType,
        providerId: selected?.id || "",
        model: aiSettings?.[0]?.model || selected?.model || "",
        env,
        fetchImpl,
      });
      const parsed =
        reportType === "daily_plan"
          ? parseDailyPlanItems(draft.content, {
              projects,
              tasks,
              userId: binding.user_id,
            })
          : { items: [] };
      const row = {
        id: crypto.randomUUID(),
        workspace_id: binding.workspace_id,
        policy_id: policy.id,
        user_id: binding.user_id,
        report_type: reportType,
        period_start: draft.start,
        period_end: draft.end,
        due_at: reportDueAt(policy, draft.end),
        status: "draft",
        content: draft.content,
        evidence_refs: draft.evidence.map((item) => ({
          type: item.type,
          id: item.id,
        })),
        workflow_state:
          reportType === "daily_plan"
            ? { phase: "draft_ready", plan_items: parsed.items }
            : {},
        generated_by: draft.generatedBy,
        updated_at: new Date().toISOString(),
      };
      const saved = await request(
        "/rest/v1/work_reports?on_conflict=workspace_id,user_id,report_type,period_start,period_end",
        {
          method: "POST",
          body: row,
          prefer: "resolution=merge-duplicates,return=representation",
        },
      );
      return saved?.[0] || row;
    },
    async submitReport(
      binding,
      reportType,
      content,
      { allowRevision = false, confirmed = false } = {},
    ) {
      const window = reportWindow(reportType);
      const rows = await query("work_reports", {
        select: "*",
        workspace_id: `eq.${binding.workspace_id}`,
        user_id: `eq.${binding.user_id}`,
        report_type: `eq.${reportType}`,
        period_start: `eq.${window.start}`,
        period_end: `eq.${window.end}`,
        limit: "1",
      });
      if (!rows?.length)
        throw new FeishuCommandError(
          "请先发送报告名称生成草稿，例如：今日计划",
        );
      const revision = ["submitted", "late"].includes(rows[0].status);
      if (revision && !allowRevision)
        throw new FeishuCommandError(
          "今天的计划已经提交；如需修改，请发送：修改日报：修订后的完整内容",
        );
      const useDraft = /^(以上|上面|原)内容$/.test(
        String(content || "").trim(),
      );
      let clean = String(useDraft ? rows[0].content : content || "")
        .trim()
        .slice(0, 12000);
      if (!clean) throw new FeishuCommandError("正式报告内容不能为空");
      const now = new Date();
      const statusName = now > new Date(rows[0].due_at) ? "late" : "submitted";
      let workflow = rows[0].workflow_state || {};
      if (reportType === "daily_plan") {
        const data = await loadDailyData(binding);
        let parsed;
        if (confirmed) {
          clean = String(rows[0].workflow_state?.pending_content || clean)
            .trim()
            .slice(0, 12000);
          parsed = validateDailyPlanCandidates(
            rows[0].workflow_state?.semantic_candidates || [],
            {
              projects: data.projects,
              tasks: data.tasks,
              userId: binding.user_id,
            },
          );
        } else {
          const available = configuredAIProviders(env);
          const selected =
            available.find((item) => item.id === data.ai_settings.provider_id) ||
            available[0];
          parsed = await interpretDailyPlan(clean, {
            projects: data.projects,
            tasks: data.tasks,
            userId: binding.user_id,
            providerId: selected?.id || "",
            model: data.ai_settings.model || selected?.model || "",
            env,
            fetchImpl,
          });
          if (
            parsed.aiUnavailable ||
            parsed.requiresConfirmation ||
            parsed.errors.length
          ) {
            workflow = {
              ...(rows[0].workflow_state || {}),
              phase: parsed.items.length
                ? "awaiting_plan_confirmation"
                : "draft_ready",
              semantic_candidates: parsed.items,
              ignored_segments: parsed.ignoredSegments || [],
              pending_content: clean,
              pending_source: "feishu",
              pending_revision: revision,
              ai_status: parsed.aiUnavailable ? "unavailable" : "ready",
              semantic_generated_by: parsed.generatedBy || "rules",
            };
            const pending = await request(
              `/rest/v1/work_reports?${new URLSearchParams({ id: `eq.${rows[0].id}`, workspace_id: `eq.${binding.workspace_id}`, user_id: `eq.${binding.user_id}` })}`,
              {
                method: "PATCH",
                body: {
                  ...(revision ? {} : { content: clean }),
                  workflow_state: workflow,
                  updated_at: now.toISOString(),
                },
                prefer: "return=representation",
              },
            );
            return {
              ...(pending?.[0] || rows[0]),
              confirmation_required: Boolean(parsed.items.length),
              ai_unavailable: Boolean(parsed.aiUnavailable),
            };
          }
        }
        if (parsed.errors.length)
          throw new FeishuCommandError(parsed.errors.join("；"));
        if (!parsed.items.length)
          throw new FeishuCommandError("日报里没有识别到可执行事项");
        const today = workspaceDateKey();
        for (const item of parsed.items) {
          let task =
            data.tasks.find((candidate) => candidate.id === item.taskId) ||
            data.tasks.find(
              (candidate) =>
                candidate.assignee_id === binding.user_id &&
                candidate.status !== "done" &&
                candidate.title === item.title &&
                (item.kind !== "project" ||
                  candidate.project_id === item.projectId),
            );
          if (task) {
            await request(
              `/rest/v1/tasks?${new URLSearchParams({ id: `eq.${task.id}`, workspace_id: `eq.${binding.workspace_id}`, assignee_id: `eq.${binding.user_id}` })}`,
              {
                method: "PATCH",
                body: {
                  planned_date: today,
                  ...(task.status === "inbox" ? { status: "planned" } : {}),
                  updated_at: now.toISOString(),
                },
              },
            );
          } else {
            task = {
              id: dailyPlanTaskId({
                workspaceId: binding.workspace_id,
                userId: binding.user_id,
                reportId: rows[0].id,
                item,
              }),
              workspace_id: binding.workspace_id,
              project_id: item.projectId || null,
              title: item.title,
              summary: "由已确认的今日计划创建",
              work_type: item.kind,
              status: item.kind === "routine" ? "in_progress" : "planned",
              priority: "normal",
              planned_date: today,
              assignee_id: binding.user_id,
              created_by: binding.user_id,
            };
            await request("/rest/v1/tasks?on_conflict=id", {
              method: "POST",
              body: task,
              prefer: "resolution=ignore-duplicates,return=representation",
            });
            data.tasks.push(task);
          }
          item.taskId = task.id;
        }
        if (revision) {
          for (const taskId of removedPlanTaskIds(rows[0], parsed.items)) {
            const task = data.tasks.find((item) => item.id === taskId);
            if (
              task &&
              task.work_type !== "routine" &&
              task.planned_date === rows[0].period_end
            ) {
              await request(
                `/rest/v1/tasks?${new URLSearchParams({ id: `eq.${task.id}`, workspace_id: `eq.${binding.workspace_id}`, assignee_id: `eq.${binding.user_id}` })}`,
                {
                  method: "PATCH",
                  body: { planned_date: null, updated_at: now.toISOString() },
                },
              );
            }
          }
        }
        clean = formatPlanItems(parsed.items);
        workflow = submittedReportWorkflow(rows[0], parsed.items, {
          source: "feishu",
          now,
          revision,
        });
        const growth = buildGrowthTrajectory(
          {
            ...data,
            work_reports: [
              ...data.work_reports,
              { ...rows[0], status: statusName },
            ],
          },
          binding.user_id,
          now,
        );
        try {
          await request("/rest/v1/assistant_runs", {
            method: "POST",
            body: {
              id: crypto.randomUUID(),
              workspace_id: binding.workspace_id,
              task_id: null,
              run_type: "growth",
              subject_user_id: binding.user_id,
              status: "completed",
              summary: growth.suggestion,
              artifact: growth,
              completed_at: now.toISOString(),
            },
          });
        } catch {}
      }
      const saved = await request(
        `/rest/v1/work_reports?${new URLSearchParams({ id: `eq.${rows[0].id}`, workspace_id: `eq.${binding.workspace_id}`, user_id: `eq.${binding.user_id}` })}`,
        {
          method: "PATCH",
          body: {
            content: clean,
            workflow_state: workflow,
            status: statusName,
            submitted_at: now.toISOString(),
            updated_at: now.toISOString(),
          },
          prefer: "return=representation",
        },
      );
      try {
        await request("/rest/v1/work_events", {
          method: "POST",
          body: {
            workspace_id: binding.workspace_id,
            user_id: binding.user_id,
            event_type: revision
              ? "daily_plan_revised"
              : "daily_plan_submitted",
            from_state: rows[0].status,
            to_state: statusName,
            payload: {
              report_id: rows[0].id,
              source: "feishu",
              revision_count: workflow.revisions?.length || 0,
            },
          },
        });
      } catch {}
      return saved?.[0] || { status: statusName };
    },
    async confirmDailyPlan(binding) {
      const report = await currentMorningReport(binding);
      if (!report || report.workflow_state?.phase !== "awaiting_plan_confirmation")
        throw new FeishuCommandError("当前没有待确认的今日计划");
      if (
        (report.workflow_state.semantic_candidates || []).some(
          (item) => item.matchStatus === "ambiguous",
        )
      )
        throw new FeishuCommandError(
          "当前计划还有未明确的项目，请先发送“修改日报：完整内容”",
        );
      return this.submitReport(
        binding,
        "daily_plan",
        report.workflow_state.pending_content || report.content,
        {
          allowRevision: Boolean(report.workflow_state.pending_revision),
          confirmed: true,
        },
      );
    },
    async completeTask(binding, taskId, eventId) {
      return rpc("feishu_complete_task", {
        sender_open_id: binding.open_id,
        target_task: taskId,
        event_message_id: eventId,
      });
    },
    async waitTask(binding, taskId, blocker, eventId) {
      return rpc("feishu_wait_task", {
        sender_open_id: binding.open_id,
        target_task: taskId,
        blocker_text: blocker,
        event_message_id: eventId,
      });
    },
    async enqueueDueNotifications(today) {
      await rpc("enqueue_due_notifications", { today_key: today });
    },
    async listBindings() {
      const [bindings, members] = await Promise.all([
        query("feishu_user_bindings", {
          select: "user_id,workspace_id,open_id,chat_id,workspaces(name)",
          order: "created_at.asc",
        }),
        query("workspace_members", {
          select: "workspace_id,user_id",
          active: "eq.true",
        }),
      ]);
      const active = new Set(
        (members || []).map((item) => `${item.workspace_id}:${item.user_id}`),
      );
      return (bindings || []).filter((item) =>
        active.has(`${item.workspace_id}:${item.user_id}`),
      );
    },
    async bindingWorkspaceIds() {
      const bindings = await query("feishu_user_bindings", {
        select: "workspace_id",
      });
      return [
        ...new Set(
          (bindings || []).map((item) => item.workspace_id).filter(Boolean),
        ),
      ];
    },
    async queueReportReminders(reference = new Date()) {
      const date = workspaceDateKey(reference);
      const weekdayText = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Shanghai",
        weekday: "short",
      }).format(reference);
      const weekday = {
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
        Sun: 7,
      }[weekdayText];
      const timeText = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Shanghai",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(reference);
      const [hours, minutes] = timeText.split(":").map(Number);
      const nowMinutes = hours * 60 + minutes;
      let queued = 0;
      for (const workspaceId of await this.bindingWorkspaceIds()) {
        const [
          policies,
          assignments,
          activeMembers,
          reports,
          bindings,
          projects,
          tasks,
        ] = await Promise.all([
          query("report_policies", {
            select: "*",
            workspace_id: `eq.${workspaceId}`,
            enabled: "eq.true",
          }),
          query("report_policy_members", { select: "policy_id,user_id" }),
          query("workspace_members", {
            select: "user_id,manager_id,business_role,active",
            workspace_id: `eq.${workspaceId}`,
            active: "eq.true",
          }),
          query("work_reports", {
            select: "*",
            workspace_id: `eq.${workspaceId}`,
            order: "period_end.desc",
            limit: "2000",
          }),
          query("feishu_user_bindings", {
            select: "user_id,chat_id",
            workspace_id: `eq.${workspaceId}`,
          }),
          query("projects", {
            select: "id,name,status,department_id",
            workspace_id: `eq.${workspaceId}`,
          }),
          query("tasks", {
            select:
              "id,project_id,title,status,work_type,assignee_id,planned_date",
            workspace_id: `eq.${workspaceId}`,
          }),
        ]);
        for (const policy of policies || []) {
          let phase = "";
          if (policy.report_type === "daily_plan") {
            phase = reportSchedulePhase(policy, reference);
          } else {
            if (Number(policy.due_weekday || 0) !== weekday) continue;
            const [dueHour, dueMinute] = String(policy.due_time || "11:00")
              .slice(0, 5)
              .split(":")
              .map(Number);
            const dueMinutes = dueHour * 60 + dueMinute;
            if (nowMinutes >= dueMinutes) phase = "due";
            else if (
              nowMinutes >=
              dueMinutes - Number(policy.reminder_minutes || 0)
            )
              phase = "reminder";
          }
          if (!phase) continue;
          const window = reportWindow(policy.report_type, reference);
          for (const assignment of reportReminderRecipients(
            assignments,
            activeMembers,
            bindings,
            policy.id,
          )) {
            let current = (reports || []).find(
              (item) =>
                item.policy_id === policy.id &&
                item.user_id === assignment.user_id &&
                item.period_end === date,
            );
            if (["submitted", "late"].includes(current?.status)) continue;
            if (policy.report_type === "daily_plan" && !current) {
              const previous = (reports || []).find(
                (item) =>
                  item.policy_id === policy.id &&
                  item.user_id === assignment.user_id &&
                  item.period_end < date &&
                  ["submitted", "late"].includes(item.status),
              );
              const previousItems = Array.isArray(
                previous?.workflow_state?.plan_items,
              )
                ? previous.workflow_state.plan_items
                : parseDailyPlanItems(previous?.content || "", {
                    projects,
                    tasks,
                    userId: assignment.user_id,
                  }).items;
              const row = {
                id: crypto.randomUUID(),
                workspace_id: workspaceId,
                policy_id: policy.id,
                user_id: assignment.user_id,
                report_type: "daily_plan",
                period_start: date,
                period_end: date,
                due_at: reportDueAt(policy, date),
                status: "draft",
                content: "",
                evidence_refs: previous
                  ? [{ type: "work_report", id: previous.id }]
                  : [],
                workflow_state: {
                  phase: previous ? "awaiting_feedback" : "draft_ready",
                  previous_report_id: previous?.id || "",
                  previous_report_date: previous?.period_end || "",
                  previous_report_content: previous?.content || "",
                  previous_plan_items: previousItems,
                },
                generated_by: "rules:morning",
                updated_at: new Date().toISOString(),
              };
              const saved = await request(
                "/rest/v1/work_reports?on_conflict=workspace_id,user_id,report_type,period_start,period_end",
                {
                  method: "POST",
                  body: row,
                  prefer: "resolution=merge-duplicates,return=representation",
                },
              );
              current = saved?.[0] || row;
              reports.unshift(current);
            }
            const label = {
              daily_plan: "今日计划",
              weekly: "周报",
              biweekly: "双周报",
            }[policy.report_type];
            const workflowPhase = current?.workflow_state?.phase || "";
            const body =
              policy.report_type !== "daily_plan"
                ? phase === "due"
                  ? `请在飞书发送“${label}”生成草稿，确认后提交。`
                  : `${String(policy.due_time).slice(0, 5)} 前提交。发送“${label}”即可生成草稿。`
                : phase === "prompt"
                  ? current?.workflow_state?.previous_report_id
                    ? `先回顾 ${current.workflow_state.previous_report_date} 的计划。请直接用自然语言回复：哪些完成、哪些继续、哪些在等待。系统会先让你确认，再修改任务。`
                    : "这是你的第一次晨间计划。直接发送今天的完整任务安排，我会识别为日报草稿并请你确认。"
                  : phase === "followup"
                    ? workflowPhase === "awaiting_progress_confirmation"
                      ? "进度解释正在等你确认。回复“确认进度”，或回复“修改进度：……”。"
                      : workflowPhase === "draft_ready"
                        ? "今日计划草稿还没有正式提交。确认后发送“提交日报：以上内容”。"
                        : "还在等你反馈上一次计划完成得怎么样。直接用自然语言回复即可。"
                    : workflowPhase === "draft_ready"
                      ? "今日计划已到截止时间，请确认后正式提交。"
                      : "今日计划已到截止时间。先补充上一次计划进度，再确认今天的安排。";
            const notification = {
              id: crypto.randomUUID(),
              workspace_id: workspaceId,
              user_id: assignment.user_id,
              type: "report",
              title:
                phase === "prompt"
                  ? "早上好，先复盘再安排今天"
                  : phase === "due"
                    ? `${label}已到截止时间`
                    : `${label}还差一步`,
              body,
              dedupe_key: `report:${phase}:${policy.id}:${assignment.user_id}:${window.end}`,
            };
            await request(
              "/rest/v1/notifications?on_conflict=workspace_id,dedupe_key",
              {
                method: "POST",
                body: notification,
                prefer: "resolution=ignore-duplicates,return=minimal",
              },
            );
            queued += 1;
          }

          if (policy.report_type === "daily_plan" && phase === "due") {
            const assignedIds = new Set(
              (assignments || [])
                .filter((item) => item.policy_id === policy.id)
                .map((item) => item.user_id),
            );
            const bindingIds = new Set(
              (bindings || [])
                .filter((item) => item.chat_id)
                .map((item) => item.user_id),
            );
            const bossIds = (activeMembers || [])
              .filter(
                (member) =>
                  member.business_role === "boss" &&
                  bindingIds.has(member.user_id),
              )
              .map((member) => member.user_id);
            const managerIds = (activeMembers || [])
              .filter(
                (member) =>
                  assignedIds.has(member.user_id) &&
                  member.manager_id &&
                  bindingIds.has(member.manager_id),
              )
              .map((member) => member.manager_id);
            for (const recipientId of new Set([...bossIds, ...managerIds])) {
              const isBoss = bossIds.includes(recipientId);
              const scopeIds = new Set(
                isBoss
                  ? [...assignedIds]
                  : (activeMembers || [])
                      .filter(
                        (member) =>
                          assignedIds.has(member.user_id) &&
                          member.manager_id === recipientId,
                      )
                      .map((member) => member.user_id),
              );
              const expected = scopeIds.size;
              const scopedReports = (reports || []).filter(
                (item) =>
                  item.policy_id === policy.id &&
                  item.period_end === date &&
                  scopeIds.has(item.user_id),
              );
              const submitted = scopedReports.filter((item) =>
                ["submitted", "late"].includes(item.status),
              );
              const late = submitted.filter(
                (item) => item.status === "late",
              ).length;
              const items = submitted.flatMap(
                (item) =>
                  item.workflow_state?.plan_items ||
                  parseDailyPlanItems(item.content || "", {
                    projects,
                    tasks,
                    userId: item.user_id,
                  }).items,
              );
              const counts = { project: 0, routine: 0, adhoc: 0 };
              for (const item of items)
                counts[item.kind] = (counts[item.kind] || 0) + 1;
              await request(
                "/rest/v1/notifications?on_conflict=workspace_id,dedupe_key",
                {
                  method: "POST",
                  body: {
                    id: crypto.randomUUID(),
                    workspace_id: workspaceId,
                    user_id: recipientId,
                    type: "report_digest",
                    title: `团队今日计划汇总 · ${date}`,
                    body: `应交 ${expected} 人 · 已交 ${submitted.length} 人 · 迟交 ${late} 人 · 未交 ${Math.max(0, expected - submitted.length)} 人\n主线 ${counts.project} 项 · 日常 ${counts.routine} 项 · 临时 ${counts.adhoc} 项\n建议：优先处理等待关系和会阻塞主线推进的事项。`,
                    dedupe_key: `report:digest:${policy.id}:${recipientId}:${date}`,
                  },
                  prefer: "resolution=ignore-duplicates,return=minimal",
                },
              );
              queued += 1;
            }
          }
        }
      }
      return queued;
    },
    async queueNotification(notification) {
      await request(
        "/rest/v1/notifications?on_conflict=workspace_id,dedupe_key",
        {
          method: "POST",
          body: notification,
          prefer: "resolution=ignore-duplicates,return=minimal",
        },
      );
    },
    async claimOutbox(limit) {
      return rpc("claim_feishu_outbox", { batch_size: limit });
    },
    async finishOutbox(id, delivered, error) {
      await rpc("finish_feishu_outbox", {
        outbox_id: id,
        delivered,
        error_message: error,
      });
    },
  };
}

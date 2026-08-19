import crypto from "node:crypto";
import { parseFeishuCommand } from "./feishu.mjs";
import { workspaceDateKey } from "./workspace-time.mjs";

const ABSOLUTE_PATH = /(?:\/(?:Users|home|Volumes|private|tmp)\/[^\s"'，。；;）)\]]+|[A-Za-z]:\\[^\r\n"']+)/g;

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
    env.OPC_DATA_BACKEND === "supabase" && !env.NEXT_PUBLIC_SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL",
    env.OPC_DATA_BACKEND === "supabase" && !env.SUPABASE_SERVICE_ROLE_KEY && "SUPABASE_SERVICE_ROLE_KEY"
  ].filter(Boolean);
  return { enabled: missing.length === 0, teamMode: env.OPC_DATA_BACKEND === "supabase", missing };
}

export function redactFeishuText(value, max = 2000) {
  return String(value || "").replace(ABSOLUTE_PATH, "[已隐藏本机路径]").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max);
}

function taskSort(a, b) {
  return (a.end_date || "9999-12-31").localeCompare(b.end_date || "9999-12-31")
    || ({ high: 0, normal: 1, low: 2 }[a.priority] ?? 1) - ({ high: 0, normal: 1, low: 2 }[b.priority] ?? 1);
}

export function buildMemberToday(snapshot, userId, today = workspaceDateKey()) {
  const activeProjects = new Set((snapshot.projects || []).filter((project) => ["active", "waiting"].includes(project.status)).map((project) => project.id));
  const active = (snapshot.tasks || []).filter((task) => task.assignee_id === userId && task.status !== "done" && (!task.project_id || activeProjects.has(task.project_id)));
  const actionable = active.filter((task) => task.status !== "waiting");
  return {
    overdue: actionable.filter((task) => task.end_date && task.end_date < today).sort(taskSort),
    dueToday: actionable.filter((task) => task.end_date === today).sort(taskSort),
    waiting: active.filter((task) => task.status === "waiting").sort(taskSort),
    recommended: actionable.filter((task) => !task.end_date || task.end_date > today).sort(taskSort).slice(0, 3)
  };
}

export function formatMemberDailyBrief(snapshot, binding, today = workspaceDateKey()) {
  const buckets = buildMemberToday(snapshot, binding.user_id, today);
  const due = [...buckets.overdue, ...buckets.dueToday];
  const tasks = [...due, ...buckets.recommended, ...buckets.waiting]
    .filter((task, index, all) => all.findIndex((item) => item.id === task.id) === index)
    .slice(0, 8);
  const lines = tasks.length ? tasks.map((task, index) => {
    const project = (snapshot.projects || []).find((item) => item.id === task.project_id);
    return `${index + 1}. [${task.id.slice(0, 6)}] ${redactFeishuText(task.title, 180)}\n   ${redactFeishuText(project?.name || "未归属项目", 120)}${task.end_date ? ` · ${task.end_date}` : ""}`;
  }) : ["今天没有分配给你的待推进任务。你也可以直接把今天做过的事发给我，我会帮你留下工作记录。"];
  const records = (snapshot.workRecords || [])
    .filter((record) => record.user_id === binding.user_id && record.record_date === today)
    .slice(0, 5)
    .map((record) => `- ${redactFeishuText(record.raw_text, 300)}`);
  return [
    `今日工作 · ${today.slice(5).replace("-", "月")}日`,
    ...(records.length ? ["", "今天已记录：", ...records] : []),
    "",
    ...lines,
    "",
    "直接发工作进展即可记录；也可回复：完成 任务名｜等待 任务名 | 原因"
  ].join("\n");
}

export function resolveMemberTask(snapshot, userId, reference) {
  const needle = String(reference || "").trim().toLowerCase();
  if (!needle) throw new FeishuCommandError("请写任务名称或消息中的任务编号");
  const activeProjects = new Set((snapshot.projects || []).filter((project) => ["active", "waiting"].includes(project.status)).map((project) => project.id));
  const candidates = (snapshot.tasks || []).filter((task) => task.assignee_id === userId && task.status !== "done" && (!task.project_id || activeProjects.has(task.project_id)));
  const exact = candidates.filter((task) => task.id.toLowerCase().startsWith(needle) || task.title.toLowerCase() === needle);
  const matches = exact.length ? exact : candidates.filter((task) => task.title.toLowerCase().includes(needle));
  if (!matches.length) throw new FeishuCommandError(`没有找到分配给你的进行中任务：${reference}`);
  if (matches.length > 1) throw new FeishuCommandError(`找到多个任务，请使用编号：${matches.slice(0, 5).map((task) => `${task.id.slice(0, 6)} ${task.title}`).join("；")}`);
  return matches[0];
}

function helpText() {
  return [
    "我是珠峰 AI 工作助理。",
    "",
    "你可以直接把今天的工作、进展、问题和想法发给我，我会先保存为个人工作记录。",
    "",
    "当前可用：",
    "今日工作 / 日报",
    "完成 任务名或编号",
    "等待 任务名 | 原因",
    "记录：一段工作进展",
    "",
    "周报和 AI 复盘入口已预留，当前版本还未正式启用。"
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
    "绑定完成后，直接发送工作进展即可保存为个人工作记录。"
  ].join("\n");
}

export async function processTeamFeishuMessage({ data, service, sendText, recordLocal }) {
  const { sender, message } = data || {};
  if (sender?.sender_type !== "user" || message?.message_type !== "text") return { ignored: true };
  const openId = sender.sender_id?.open_id || "";
  const chatId = message.chat_id || "";
  const messageId = message.message_id || "";
  if (!openId || !chatId || !messageId) return { ignored: true };
  let rawText = "";
  try { rawText = JSON.parse(message.content || "{}").text || ""; } catch {}
  const command = parseFeishuCommand(rawText);
  const binding = await service.getBinding(openId);
  if (!binding && !["bind", "help"].includes(command.type)) {
    await sendText(chatId, bindingHelpText(), `unbound:${messageId}`);
    return { unbound: true };
  }
  if (!(await service.claimEvent(messageId, openId, command.type))) return { duplicate: true };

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
    } else if (command.type === "weekly") {
      reply = "周报入口已经预留。当前 V0.1 先持续沉淀你的每日工作记录；下一阶段会自动汇总本周记录和任务，生成可确认的周报。";
    } else if (command.type === "review") {
      reply = "AI 工作复盘入口已经预留。当前 V0.1 先积累真实工作数据；下一阶段会基于日报、周报、任务完成与阻塞记录给出复盘建议。";
    } else if (command.type === "today") {
      reply = formatMemberDailyBrief(await service.readSnapshot(activeBinding), activeBinding);
    } else if (command.type === "complete") {
      const snapshot = await service.readSnapshot(activeBinding);
      const task = resolveMemberTask(snapshot, activeBinding.user_id, command.reference);
      const result = await service.completeTask(activeBinding, task.id, messageId);
      reply = `已完成：${redactFeishuText(result.title || task.title, 180)}${result.project_closing ? "\n所属项目已进入待收尾。" : ""}`;
    } else if (command.type === "wait") {
      const snapshot = await service.readSnapshot(activeBinding);
      const task = resolveMemberTask(snapshot, activeBinding.user_id, command.reference);
      const result = await service.waitTask(activeBinding, task.id, command.blocker, messageId);
      reply = `已记录阻塞：${redactFeishuText(result.title || task.title, 180)}\n原因：${redactFeishuText(command.blocker, 600)}`;
    } else if (command.type === "record") {
      if (service.createWorkRecord) {
        await service.createWorkRecord(activeBinding, command.content, messageId);
      } else if (recordLocal) {
        await recordLocal({ workspaceId: activeBinding.workspace_id, userId: activeBinding.user_id, content: command.content, messageId });
      } else {
        throw new Error("个人工作记录入口未配置");
      }
      reply = "已保存为个人工作记录。后续日报、周报和复盘会优先基于这些真实记录生成。";
    } else {
      throw new FeishuCommandError(helpText());
    }
    await sendText(chatId, reply, `reply:${messageId}`);
    await service.finishEvent(messageId, "succeeded", "");
    return { ok: true, command: command.type, binding: activeBinding };
  } catch (error) {
    const messageText = redactFeishuText(error.message || String(error), 500);
    if (error instanceof FeishuCommandError) {
      await sendText(chatId, `没有修改珠峰 AI Work OS：${messageText}`, `reply:${messageId}`);
      await service.finishEvent(messageId, "succeeded", "");
      return { ok: false, userError: true };
    }
    await service.finishEvent(messageId, "failed", messageText);
    try { await sendText(chatId, "操作暂时失败，原工作数据未回滚；系统会保留失败记录并安全重试。", `reply:${messageId}`); } catch {}
    throw new Error(messageText);
  }
}

export async function queueTeamDailyBriefs(service, today = workspaceDateKey()) {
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
      dedupe_key: `daily:${binding.user_id}:${today}`
    });
  }
}

export async function deliverTeamOutbox(service, sendText, limit = 20) {
  const rows = await service.claimOutbox(limit);
  for (const row of rows) {
    try {
      await sendText(row.chat_id, [row.title, row.body].filter(Boolean).map((item) => redactFeishuText(item)).join("\n"), row.id);
      await service.finishOutbox(row.id, true, "");
    } catch (error) {
      await service.finishOutbox(row.id, false, redactFeishuText(error.message || String(error), 500));
    }
  }
  return rows.length;
}

export function createTeamFeishuService({ env = process.env, fetchImpl = fetch } = {}) {
  const status = teamFeishuStatus(env);
  if (!status.teamMode || !status.enabled) throw new Error(`飞书团队模式未启用：缺少 ${status.missing.join("、") || "OPC_DATA_BACKEND=supabase"}`);
  const base = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const request = async (path, { method = "GET", body, prefer = "" } = {}) => {
    const response = await fetchImpl(`${base}${path}`, {
      method,
      headers: { apikey: key, authorization: `Bearer ${key}`, ...(body === undefined ? {} : { "content-type": "application/json" }), ...(prefer ? { prefer } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const text = await response.text();
    let result = null;
    try { result = text ? JSON.parse(text) : null; } catch { result = text; }
    if (!response.ok) throw new Error(result?.message || result?.error || `Supabase 请求失败：${response.status}`);
    return result;
  };
  const rpc = (name, body) => request(`/rest/v1/rpc/${name}`, { method: "POST", body });
  const query = (table, params) => request(`/rest/v1/${table}?${new URLSearchParams(params)}`);
  return {
    async getBinding(openId) {
      return (await query("feishu_user_bindings", { select: "user_id,workspace_id,open_id,chat_id,workspaces(name)", open_id: `eq.${openId}`, limit: "1" }))?.[0] || null;
    },
    async claimEvent(messageId, openId, command) { return Boolean(await rpc("claim_feishu_event", { event_message_id: messageId, sender_open_id: openId, command_name: command })); },
    async finishEvent(messageId, statusName, error) { await rpc("finish_feishu_event", { event_message_id: messageId, result_status: statusName, error_message: error }); },
    async redeemBinding(code, openId, chatId) {
      const result = await rpc("redeem_feishu_binding_code", { raw_code: code, sender_open_id: openId, sender_chat_id: chatId });
      return Array.isArray(result) ? result[0] : result;
    },
    async readSnapshot(binding) {
      const workspace = `eq.${binding.workspace_id}`;
      const [projects, tasks, workRecords] = await Promise.all([
        query("projects", { select: "id,name,status,owner_id", workspace_id: workspace }),
        query("tasks", { select: "id,project_id,title,status,priority,end_date,assignee_id", workspace_id: workspace, assignee_id: `eq.${binding.user_id}` }),
        query("work_records", { select: "id,user_id,raw_text,record_date,created_at", workspace_id: workspace, user_id: `eq.${binding.user_id}`, record_date: `eq.${workspaceDateKey()}`, order: "created_at.asc", limit: "5" })
      ]);
      return { projects, tasks, workRecords };
    },
    async createWorkRecord(binding, content, eventId) {
      return rpc("feishu_create_work_record", {
        sender_open_id: binding.open_id,
        event_message_id: eventId,
        work_text: content
      });
    },
    async completeTask(binding, taskId, eventId) { return rpc("feishu_complete_task", { sender_open_id: binding.open_id, target_task: taskId, event_message_id: eventId }); },
    async waitTask(binding, taskId, blocker, eventId) { return rpc("feishu_wait_task", { sender_open_id: binding.open_id, target_task: taskId, blocker_text: blocker, event_message_id: eventId }); },
    async enqueueDueNotifications(today) { await rpc("enqueue_due_notifications", { today_key: today }); },
    async listBindings() { return query("feishu_user_bindings", { select: "user_id,workspace_id,open_id,chat_id,workspaces(name)", order: "created_at.asc" }); },
    async queueNotification(notification) { await request("/rest/v1/notifications?on_conflict=workspace_id,dedupe_key", { method: "POST", body: notification, prefer: "resolution=ignore-duplicates,return=minimal" }); },
    async claimOutbox(limit) { return rpc("claim_feishu_outbox", { batch_size: limit }); },
    async finishOutbox(id, delivered, error) { await rpc("finish_feishu_outbox", { outbox_id: id, delivered, error_message: error }); }
  };
}

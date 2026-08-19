import * as Lark from "@larksuiteoapi/node-sdk";
import { executeFeishuCommand, formatFeishuDailyBrief, parseFeishuCommand } from "../lib/feishu.mjs";
import { createTeamFeishuService, deliverTeamOutbox, processTeamFeishuMessage, queueTeamDailyBriefs, teamFeishuStatus } from "../lib/feishu-team.mjs";
import { bindFeishuChat, createIntakeDraft, readOpcState, updateFeishuIntegration } from "../lib/opc.mjs";
import { syncFeishuDirectory } from "../lib/feishu-directory.mjs";

const appId = process.env.FEISHU_APP_ID;
const appSecret = process.env.FEISHU_APP_SECRET;
const workspaceId = process.env.FEISHU_WORKSPACE_ID || "";
const pushTime = /^\d{2}:\d{2}$/.test(process.env.FEISHU_DAILY_PUSH_TIME || "") ? process.env.FEISHU_DAILY_PUSH_TIME : "09:00";
const allowedOpenId = process.env.FEISHU_ALLOWED_OPEN_ID || "";
const status = teamFeishuStatus();

if (!appId || !appSecret || (status.teamMode && !status.enabled)) {
  console.error(`珠峰 AI 工作助理未启用：缺少 ${status.missing.join("、") || "FEISHU_APP_ID、FEISHU_APP_SECRET"}。`);
  process.exit(2);
}

const baseConfig = { appId, appSecret, appType: Lark.AppType.SelfBuild, domain: Lark.Domain.Feishu };
const client = new Lark.Client(baseConfig);
const teamService = status.teamMode ? createTeamFeishuService() : null;
let queue = Promise.resolve();
let lastDailyQueueDate = "";
let lastDirectorySyncAt = 0;

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function sendText(chatId, text, uuid = "") {
  const result = await client.im.v1.message.create({
    params: { receive_id_type: "chat_id" },
    data: { receive_id: chatId, msg_type: "text", content: JSON.stringify({ text }), ...(uuid ? { uuid } : {}) }
  });
  if (result.code) throw new Error(result.msg || `飞书发消息失败：${result.code}`);
}

async function handleLocalMessage(data) {
  const { sender, message } = data;
  if (sender?.sender_type !== "user" || message?.message_type !== "text") return;
  const openId = sender.sender_id?.open_id || "";
  const chatId = message.chat_id;
  const messageId = message.message_id;
  if (allowedOpenId && allowedOpenId !== openId) return;
  const state = await readOpcState(workspaceId);
  const feishu = state.integrations?.feishu || {};
  if (feishu.processedMessageIds?.includes(messageId)) return;
  let text = "";
  try { text = JSON.parse(message.content || "{}").text || ""; } catch {}
  const command = parseFeishuCommand(text);
  if (!feishu.boundOpenId && command.type !== "bind") {
    await sendText(chatId, "这台工作台还没有绑定飞书用户。请先发送：绑定工作台");
    return;
  }
  if (feishu.boundOpenId && feishu.boundOpenId !== openId) {
    await sendText(chatId, "这个本地工作台已绑定其他用户，未修改工作台。");
    return;
  }
  await bindFeishuChat(openId, chatId, workspaceId);
  try {
    const reply = await executeFeishuCommand(command, workspaceId);
    await updateFeishuIntegration({ processedMessageId: messageId }, workspaceId);
    await sendText(chatId, reply, `reply:${messageId}`);
  } catch (error) {
    await updateFeishuIntegration({ processedMessageId: messageId, lastError: error.message || String(error) }, workspaceId);
    await sendText(chatId, `没有修改工作台：${error.message || error}`, `reply:${messageId}`);
  }
}

async function pushLocalDailyBrief() {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const today = localDate(now);
  const state = await readOpcState(workspaceId);
  const feishu = state.integrations?.feishu || {};
  if (!feishu.chatId || feishu.lastPushDate === today || currentTime < pushTime) return;
  await sendText(feishu.chatId, await formatFeishuDailyBrief(workspaceId), `daily:${today}`);
  await updateFeishuIntegration({ lastPushDate: today, lastError: "" }, workspaceId);
}

async function runTeamQueue() {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const today = localDate(now);
  if (currentTime >= pushTime && lastDailyQueueDate !== today) {
    await queueTeamDailyBriefs(teamService, today);
    lastDailyQueueDate = today;
  }
  await deliverTeamOutbox(teamService, sendText);
  await teamService.queueReportReminders(now);
  if (Date.now() - lastDirectorySyncAt >= 60 * 60 * 1000) {
    const workspaceIds = process.env.FEISHU_TEAM_WORKSPACE_ID ? [process.env.FEISHU_TEAM_WORKSPACE_ID] : await teamService.bindingWorkspaceIds();
    for (const targetWorkspaceId of workspaceIds) {
      await syncFeishuDirectory({ workspaceId: targetWorkspaceId, client });
    }
    lastDirectorySyncAt = Date.now();
  }
}

async function handleMessage(data) {
  const openId = data?.sender?.sender_id?.open_id || "";
  if (allowedOpenId && allowedOpenId !== openId) return;
  if (!teamService) return handleLocalMessage(data);
  return processTeamFeishuMessage({
    data,
    service: teamService,
    sendText,
    recordLocal: ({ workspaceId: targetWorkspace, content }) => createIntakeDraft({
      title: `工作记录：${content.replace(/\s+/g, " ").slice(0, 32)}`,
      content,
      sourcePath: "珠峰 AI 工作助理",
      kind: "feishu_work_record"
    }, targetWorkspace)
  });
}

const wsClient = new Lark.WSClient({
  ...baseConfig,
  autoReconnect: true,
  handshakeTimeoutMs: 15000,
  wsConfig: { pingTimeout: 10 },
  loggerLevel: Lark.LoggerLevel.info,
  onReady: () => {
    console.log(`珠峰 AI 工作助理已连接；${status.teamMode ? "多成员工作记录与通知模式" : "本地单用户模式"}，每日 ${pushTime} 推送。`);
    if (!teamService) updateFeishuIntegration({ connectionStatus: "connected", lastConnectedAt: new Date().toISOString(), lastError: "" }, workspaceId).catch(console.error);
  },
  onReconnecting: () => !teamService && updateFeishuIntegration({ connectionStatus: "reconnecting" }, workspaceId).catch(console.error),
  onReconnected: () => !teamService && updateFeishuIntegration({ connectionStatus: "connected", lastConnectedAt: new Date().toISOString(), lastError: "" }, workspaceId).catch(console.error),
  onError: (error) => !teamService && updateFeishuIntegration({ connectionStatus: "failed", lastError: error.message || String(error) }, workspaceId).catch(console.error)
});

const dispatcher = new Lark.EventDispatcher({}).register({
  "im.message.receive_v1": (data) => {
    queue = queue.then(() => handleMessage(data)).catch((error) => console.error("飞书消息处理失败：", error.message || error));
  }
});

if (!teamService) await updateFeishuIntegration({ connectionStatus: "connecting", lastError: "" }, workspaceId);
wsClient.start({ eventDispatcher: dispatcher }).catch((error) => console.error("飞书长连接失败：", error.message || error));
const timer = setInterval(() => {
  queue = queue.then(teamService ? runTeamQueue : pushLocalDailyBrief).catch((error) => console.error("飞书通知处理失败：", error.message || error));
}, 30000);
queue = queue.then(teamService ? runTeamQueue : pushLocalDailyBrief).catch((error) => console.error("飞书首次通知检查失败：", error.message || error));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    clearInterval(timer);
    wsClient.close();
    process.exit(0);
  });
}

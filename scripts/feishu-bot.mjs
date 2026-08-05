import * as Lark from "@larksuiteoapi/node-sdk";
import { executeFeishuCommand, formatFeishuDailyBrief, parseFeishuCommand } from "../lib/feishu.mjs";
import { bindFeishuChat, readOpcState, updateFeishuIntegration } from "../lib/opc.mjs";

const appId = process.env.FEISHU_APP_ID;
const appSecret = process.env.FEISHU_APP_SECRET;
const workspaceId = process.env.FEISHU_WORKSPACE_ID || "";
const pushTime = /^\d{2}:\d{2}$/.test(process.env.FEISHU_DAILY_PUSH_TIME || "") ? process.env.FEISHU_DAILY_PUSH_TIME : "09:00";
const allowedOpenId = process.env.FEISHU_ALLOWED_OPEN_ID || "";

if (!appId || !appSecret) {
  console.error("飞书机器人未启用：请在 .env.local 配置 FEISHU_APP_ID 和 FEISHU_APP_SECRET。");
  process.exit(2);
}

const baseConfig = { appId, appSecret, appType: Lark.AppType.SelfBuild, domain: Lark.Domain.Feishu };
const client = new Lark.Client(baseConfig);
let queue = Promise.resolve();

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function sendText(chatId, text) {
  const result = await client.im.v1.message.create({
    params: { receive_id_type: "chat_id" },
    data: { receive_id: chatId, msg_type: "text", content: JSON.stringify({ text }) }
  });
  if (result.code) throw new Error(result.msg || `飞书发消息失败：${result.code}`);
}

async function handleMessage(data) {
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
    await sendText(chatId, "这台 OPC 还没有绑定飞书用户。请先发送：绑定工作台");
    return;
  }
  if (feishu.boundOpenId && feishu.boundOpenId !== openId) {
    await sendText(chatId, "这个机器人已绑定其他用户，未修改工作台。");
    return;
  }
  await bindFeishuChat(openId, chatId, workspaceId);
  try {
    const reply = await executeFeishuCommand(command, workspaceId);
    await updateFeishuIntegration({ processedMessageId: messageId }, workspaceId);
    await sendText(chatId, reply);
  } catch (error) {
    await updateFeishuIntegration({ processedMessageId: messageId, lastError: error.message || String(error) }, workspaceId);
    await sendText(chatId, `没有修改工作台：${error.message || error}`);
  }
}

async function pushDailyBrief() {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const today = localDate(now);
  const state = await readOpcState(workspaceId);
  const feishu = state.integrations?.feishu || {};
  if (!feishu.chatId || feishu.lastPushDate === today || currentTime < pushTime) return;
  await sendText(feishu.chatId, await formatFeishuDailyBrief(workspaceId));
  await updateFeishuIntegration({ lastPushDate: today, lastError: "" }, workspaceId);
}

const wsClient = new Lark.WSClient({
  ...baseConfig,
  autoReconnect: true,
  handshakeTimeoutMs: 15000,
  wsConfig: { pingTimeout: 10 },
  loggerLevel: Lark.LoggerLevel.info,
  onReady: () => {
    console.log(`飞书机器人已连接；每日 ${pushTime} 推送。`);
    updateFeishuIntegration({ connectionStatus: "connected", lastConnectedAt: new Date().toISOString(), lastError: "" }, workspaceId).catch(console.error);
  },
  onReconnecting: () => updateFeishuIntegration({ connectionStatus: "reconnecting" }, workspaceId).catch(console.error),
  onReconnected: () => updateFeishuIntegration({ connectionStatus: "connected", lastConnectedAt: new Date().toISOString(), lastError: "" }, workspaceId).catch(console.error),
  onError: (error) => updateFeishuIntegration({ connectionStatus: "failed", lastError: error.message || String(error) }, workspaceId).catch(console.error)
});

const dispatcher = new Lark.EventDispatcher({}).register({
  "im.message.receive_v1": (data) => {
    queue = queue.then(() => handleMessage(data)).catch((error) => console.error("飞书消息处理失败：", error));
  }
});

await updateFeishuIntegration({ connectionStatus: "connecting", lastError: "" }, workspaceId);
wsClient.start({ eventDispatcher: dispatcher }).catch((error) => console.error("飞书长连接失败：", error));
const timer = setInterval(() => {
  queue = queue.then(pushDailyBrief).catch((error) => console.error("飞书每日推送失败：", error));
}, 30000);
pushDailyBrief().catch((error) => console.error("飞书首次推送检查失败：", error));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    clearInterval(timer);
    wsClient.close();
    process.exit(0);
  });
}

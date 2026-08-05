import Link from "next/link";
import { TopNav } from "@/components/TopNav";
import { readOpcState } from "@/lib/opc.mjs";
import { backendStatus } from "@/lib/backend/supabase.mjs";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const supabaseStatus = backendStatus();
  const supabase = supabaseStatus.enabled;
  const feishu = Boolean(process.env.FEISHU_APP_ID && process.env.FEISHU_APP_SECRET);
  const runner = Boolean(process.env.OPC_RUNNER_ENDPOINT && process.env.OPC_RUNNER_TOKEN);
  const feishuState = (await readOpcState(process.env.FEISHU_WORKSPACE_ID || "")).integrations?.feishu || {};
  return <main className="page-shell"><TopNav currentPath="/settings/integrations" /><div className="shell shell-narrow"><div className="section-heading"><div><div className="eyebrow">协作基础设施</div><h1>账号与集成</h1></div><Link className="button ghost" href="/">返回工作台</Link></div><div className="grid-3 integration-grid">{[["Supabase 账号与协作", supabase, supabase ? "邮箱登录、成员、RLS" : supabaseStatus.message], ["飞书机器人", feishu, feishuState.connectionStatus === "connected" ? "长连接已运行" : "每日任务推送与工作台回写"], ["本地 Codex Runner", runner, "主动轮询，不开放入站端口"]].map(([name, enabled, detail]) => <article className="card" key={name}><span className={`status-pill ${enabled ? "status-done" : "status-waiting"}`}>{enabled ? "已配置" : "未启用"}</span><h2>{name}</h2><p>{detail}</p>{name === "飞书机器人" ? <><small>{feishuState.boundOpenId ? "已绑定一个飞书用户" : "尚未绑定飞书用户"} · 状态 {feishuState.connectionStatus || "disabled"}</small><p className="integration-command">启动：npm run feishu</p></> : !enabled ? <small>配置凭据后才能在线验收；当前不会伪装成可用。</small> : null}</article>)}</div><section className="card feishu-setup"><div><div className="eyebrow">Feishu Bot</div><h2>飞书机器人接入步骤</h2><p>使用官方长连接，本机不需要公网地址。完成飞书后台配置后，把 App ID 和 App Secret 写入本机 `.env.local`，再启动机器人。</p></div><ol><li>创建企业自建应用并开启机器人</li><li>订阅消息事件 im.message.receive_v1</li><li>发布应用版本并添加机器人</li><li>运行 npm run feishu，在私聊中发送“绑定工作台”</li></ol><div className="feishu-command-list"><code>今日任务</code><code>完成 任务名</code><code>等待 任务名 | 原因</code><code>记录：原始想法</code></div></section></div></main>;
}

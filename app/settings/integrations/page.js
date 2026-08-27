import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createTeamDepartmentAction,
  createTeamWorkspaceSettingsAction,
  logoutTeamAccountAction,
  saveTeamAISettingsAction,
} from "@/app/actions";
import { FormDialog } from "@/components/FormDialog";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { TopNav } from "@/components/TopNav";
import { ensureOpcState } from "@/lib/opc.mjs";
import {
  backendStatus,
  getAuthenticatedUser,
  listTeamWorkspaces,
  readWorkspaceSnapshot,
} from "@/lib/backend/supabase.mjs";
import {
  normalizeTeamSnapshot,
  normalizeTeamWorkspace,
} from "@/lib/team-collaboration.mjs";
import { teamFeishuStatus } from "@/lib/feishu-team.mjs";
import { configuredAIProviders } from "@/lib/ai-provider.mjs";
import { FeishuBindingPanel } from "./FeishuBindingPanel";

export const dynamic = "force-dynamic";

const ROLE_LABELS = { owner: "负责人", admin: "管理员", member: "成员" };
const NOTICES = {
  "workspace-created": "团队工作台已创建。",
  "department-created": "部门已创建。",
  "member-updated": "成员设置已更新。",
  "member-removed": "成员已移出当前团队；账号和个人工作台保持不变。",
  "ai-settings-saved": "AI 运行模型已保存。",
  "permission-denied": "当前角色无权执行这项操作。",
  "login-required": "登录已过期，请重新登录。",
  "password-change-required": "请先修改临时密码。",
  "team-action-failed": "操作失败，团队数据未被伪装成已更新。",
};

export default async function IntegrationsPage({ searchParams }) {
  const params = await searchParams;
  const supabaseStatus = backendStatus();
  const supabase = supabaseStatus.enabled;
  const feishuStatus = teamFeishuStatus();
  const feishu = feishuStatus.enabled;
  const runner = Boolean(
    process.env.OPC_RUNNER_ENDPOINT && process.env.OPC_RUNNER_TOKEN,
  );
  const feishuState = feishuStatus.teamMode
    ? {}
    : (await ensureOpcState(process.env.FEISHU_WORKSPACE_ID || "")).integrations
        ?.feishu || {};
  let user = null;
  let workspaces = [];
  let selected = null;
  let state = null;

  if (supabase) {
    const accessToken = (await cookies()).get("opc_access_token")?.value || "";
    if (!accessToken) redirect("/login");
    try {
      user = await getAuthenticatedUser(accessToken);
      workspaces = (await listTeamWorkspaces(accessToken))
        .map(normalizeTeamWorkspace)
        .filter(Boolean);
      const requested = String(params?.team || "");
      selected =
        workspaces.find(
          (workspace) =>
            workspace.id === requested && workspace.kind === "team",
        ) ||
        workspaces.find((workspace) => workspace.kind === "team") ||
        null;
      if (selected)
        state = normalizeTeamSnapshot(
          await readWorkspaceSnapshot(accessToken, selected.id),
        );
    } catch (error) {
      if (error?.code === "PASSWORD_CHANGE_REQUIRED")
        redirect("/account/password");
      if (error?.status === 401) redirect("/login");
      throw error;
    }
  }

  const canManage = ["owner", "admin"].includes(state?.role);
  const providers = configuredAIProviders();
  return (
    <main className="page-shell settings-page">
      <TopNav
        currentPath="/settings/integrations"
        teamWorkspaceId={selected?.id || ""}
        teamWorkspace={selected}
        teamWorkspaces={workspaces}
      />
      <div className="shell shell-narrow account-settings-shell">
        {NOTICES[params?.notice] ? (
          <p className="action-feedback" role="status">
            {NOTICES[params.notice]}
          </p>
        ) : null}
        <div className="section-heading">
          <div>
            <div className="eyebrow">设置 · 集成</div>
            <h1>账号与集成</h1>
            <p className="section-note">管理账号、工作台和外部服务连接。</p>
          </div>
          <Link
            className="button ghost"
            href={selected ? `/?team=${selected.id}&view=today` : "/"}
          >
            返回工作台
          </Link>
        </div>
        {user ? (
          <section className="card account-current-card">
            <div>
              <span className="status-pill status-done">当前账号</span>
              <h2>
                {user.user_metadata?.display_name || user.email?.split("@")[0]}
              </h2>
              <p>{user.email}</p>
            </div>
            <form action={logoutTeamAccountAction}>
              <PendingSubmitButton
                className="button ghost"
                pendingChildren="正在退出…"
              >
                退出并切换账号
              </PendingSubmitButton>
            </form>
          </section>
        ) : null}
        {supabase ? (
          <section className="card account-workspaces-card">
            <div className="subsection-heading">
              <div>
                <h2>我的工作台</h2>
                <span>只显示当前账号拥有或加入的范围</span>
              </div>
              <FormDialog
                label="＋ 创建团队工作台"
                title="创建团队工作台"
                secondary
              >
                <form
                  action={createTeamWorkspaceSettingsAction}
                  className="stack-form"
                >
                  <label className="field-label">
                    工作台名称
                    <input name="name" maxLength={120} required />
                  </label>
                  <PendingSubmitButton
                    className="button"
                    pendingChildren="正在创建…"
                  >
                    创建
                  </PendingSubmitButton>
                </form>
              </FormDialog>
            </div>
            <div className="account-workspace-list">
              {workspaces.map((workspace) => (
                <Link
                  className={workspace.id === selected?.id ? "current" : ""}
                  href={
                    workspace.kind === "team"
                      ? `/settings/integrations?team=${workspace.id}`
                      : `/?team=${workspace.id}&view=today`
                  }
                  key={workspace.id}
                >
                  <strong>{workspace.name}</strong>
                  <small>
                    {workspace.kind === "team"
                      ? `团队 · ${ROLE_LABELS[workspace.role]}`
                      : "云端个人"}
                  </small>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        {state ? (
          <section className="card account-admin-heading">
            <div>
              <div className="eyebrow">团队设置</div>
              <h2>{state.workspace.name}</h2>
              <p>
                {state.members.length} 名成员 · {state.departments.length}{" "}
                个部门 · 我的角色 {ROLE_LABELS[state.role]}
              </p>
            </div>
            <div className="dialog-actions">
              <Link
                className="button"
                href={`/settings/members?team=${state.workspaceId}`}
              >
                {canManage ? "管理团队成员" : "查看我的组织信息"}
              </Link>
              {canManage ? (
                <FormDialog label="＋ 新建部门" title="新建部门" secondary>
                  <form
                    action={createTeamDepartmentAction}
                    className="stack-form"
                  >
                    <input
                      type="hidden"
                      name="teamWorkspaceId"
                      value={state.workspaceId}
                    />
                    <input type="hidden" name="returnTo" value="settings" />
                    <label className="field-label">
                      部门名称
                      <input name="name" maxLength={120} required />
                    </label>
                    <label className="field-label">
                      负责人
                      <select name="leaderId">
                        <option value="">暂不指定</option>
                        {state.members.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <PendingSubmitButton
                      className="button"
                      pendingChildren="正在创建…"
                    >
                      创建部门
                    </PendingSubmitButton>
                  </form>
                </FormDialog>
              ) : null}
            </div>
          </section>
        ) : supabase ? (
          <section className="card empty-state">
            当前账号还没有加入团队工作台。请联系管理员。
          </section>
        ) : null}
        <div className="grid-3 integration-grid">
          {[
            [
              "Supabase 账号与协作",
              supabase,
              supabase ? "邮箱登录、成员、RLS" : supabaseStatus.message,
            ],
            [
              "飞书机器人",
              feishu,
              feishuState.connectionStatus === "connected"
                ? "长连接已运行"
                : feishu
                  ? "凭据已齐全，仍需启动并在线验收"
                  : `缺少 ${feishuStatus.missing.join("、") || "必要配置"}`,
            ],
            ["本地 Codex Runner", runner, "主动轮询，不开放入站端口"],
          ].map(([name, enabled, detail]) => (
            <article className="card" key={name}>
              <span
                className={`status-pill ${enabled ? "status-done" : "status-waiting"}`}
              >
                {enabled ? "已配置" : "未启用"}
              </span>
              <h2>{name}</h2>
              <p>{detail}</p>
              {name === "飞书机器人" ? (
                <>
                  <small>
                    状态 {feishuState.connectionStatus || "未在线验收"}
                  </small>
                  <p className="integration-command">启动：npm run feishu</p>
                </>
              ) : !enabled ? (
                <small>配置凭据后才能在线验收；当前不会伪装成可用。</small>
              ) : null}
            </article>
          ))}
        </div>
        <section className="card feishu-setup">
          <div>
            <div className="eyebrow">Feishu Bot</div>
            <h2>飞书机器人接入步骤</h2>
            <p>
              使用官方长连接，本机不需要公网地址。完成飞书后台配置后，把 App ID
              和 App Secret 写入本机 `.env.local`，再启动机器人。
            </p>
          </div>
          <ol>
            <li>创建企业自建应用并开启机器人</li>
            <li>订阅消息事件 im.message.receive_v1</li>
            <li>发布应用版本并添加机器人</li>
            <li>生成一次性绑定码并在私聊中完成绑定</li>
          </ol>
          <FeishuBindingPanel enabled={supabase && feishuStatus.teamMode} />
          <div className="feishu-command-list">
            <code>今日任务</code>
            <code>完成 任务名</code>
            <code>等待 任务名 | 原因</code>
            <code>记录：原始想法</code>
          </div>
        </section>
        {canManage && state ? (
          <section className="card ai-provider-settings">
            <div className="subsection-heading">
              <div>
                <h2>AI 运行模型</h2>
                <span>
                  只保存 Provider 和模型名；密钥只从服务器环境变量读取。
                </span>
              </div>
            </div>
            {providers.length ? (
              <form action={saveTeamAISettingsAction} className="stack-form">
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <label className="field-label">
                  Provider
                  <select
                    name="providerId"
                    defaultValue={
                      state.workspaceAiSettings?.provider_id || providers[0].id
                    }
                  >
                    {providers.map((provider) => (
                      <option value={provider.id} key={provider.id}>
                        {provider.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  模型
                  <input
                    name="model"
                    defaultValue={
                      state.workspaceAiSettings?.model || providers[0].model
                    }
                  />
                </label>
                <button className="button" type="submit">
                  保存模型设置
                </button>
              </form>
            ) : (
              <p className="empty-state">
                服务器未配置可用模型，系统继续使用规则草稿。
              </p>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}

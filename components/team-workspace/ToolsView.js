import Link from "next/link";
import { href } from "@/components/team-workspace/shared";

export function ToolsView({ state }) {
  const configured = Boolean(
    process.env.SALES_ASSISTANT_URL &&
      process.env.SALES_ASSISTANT_SIGNING_SECRET,
  );
  const canManageWorkflows =
    ["owner", "admin"].includes(state.role) ||
    state.managementScope?.businessRole === "boss";
  const canViewManagement =
    ["owner", "admin"].includes(state.role) ||
    state.managementScope?.businessRole === "boss" ||
    (state.managementScope?.directReportIds || []).length > 0;
  return (
    <section className="workspace-section">
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">工具库</div>
          <h1>需要时再调用</h1>
          <p className="section-note">
            工具不会自动读取全部工作数据。只有你主动打开时，系统才传递当前项目的最小上下文。
          </p>
        </div>
      </div>
      <div className="tool-shortcuts">
        {canViewManagement ? (
          <Link
            className="tool-shortcut"
            href={`/management/${state.workspaceId}`}
          >
            <span>管理态势</span>
            <strong>查看日报完成度、主线风险与成长轨迹 →</strong>
          </Link>
        ) : null}
        <Link
          className="tool-shortcut"
          href={`/settings/members?team=${state.workspaceId}`}
        >
          <span>团队成员</span>
          <strong>岗位、部门、直属上级与业务身份 →</strong>
        </Link>
        <Link
          className="tool-shortcut"
          href={`/settings/integrations?team=${state.workspaceId}`}
        >
          <span>账号与绑定</span>
          <strong>飞书、登录和外部服务状态 →</strong>
        </Link>
        {canManageWorkflows ? (
          <Link
            className="tool-shortcut"
            href={`/settings/workflows?team=${state.workspaceId}`}
          >
            <span>工作协同规则</span>
            <strong>飞书问询、提醒、截止与汇总范围 →</strong>
          </Link>
        ) : null}
        <Link className="tool-shortcut" href={href(state.workspaceId, "knowledge")}>
          <span>知识库</span>
          <strong>查看团队知识与任务上下文 →</strong>
        </Link>
        <Link className="tool-shortcut" href={href(state.workspaceId, "runs")}>
          <span>执行记录</span>
          <strong>查看 Runner 与工作证据 →</strong>
        </Link>
      </div>
      <article className="card tool-library-card">
        <div>
          <span className="tool-kicker">转化工具</span>
          <h2>销售 AI 实时助手</h2>
          <p>
            实时语音识别、销售提示、通话复盘与案例候选。客户和通话数据仍保存在销售助手自己的服务中。
          </p>
        </div>
        <div className="tool-project-links">
          {configured ? (
            state.projects
              .filter((project) =>
                ["active", "waiting"].includes(project.status),
              )
              .map((project) => (
                <Link
                  className="button"
                  href={`/api/tools/sales-assistant?team=${state.workspaceId}&project=${project.id}`}
                  key={project.id}
                >
                  在「{project.name}」中打开
                </Link>
              ))
          ) : (
            <span className="notice notice-warning">
              服务器尚未配置销售助手地址和签名密钥。
            </span>
          )}
        </div>
      </article>
    </section>
  );
}

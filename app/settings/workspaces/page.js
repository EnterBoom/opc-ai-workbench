import {
  archiveWorkspaceAction,
  deleteWorkspaceAction,
  renameWorkspaceAction
} from "@/app/actions";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { TopNav } from "@/components/TopNav";
import { listWorkspaces } from "@/lib/storage";

export const dynamic = "force-dynamic";

const NOTICES = {
  renamed: "工作台名称已更新。",
  archived: "工作台已归档，不再出现在切换菜单中。",
  restored: "工作台已恢复。",
  deleted: "工作台及其本地数据已永久删除。"
};

function WorkspaceRow({ workspace }) {
  const archived = Boolean(workspace.archivedAt);
  return (
    <article className="card workspace-management-row">
      <div className="workspace-management-meta">
        <span className={`status-pill ${archived ? "status-archived" : "status-active"}`}>
          {archived ? "已归档" : workspace.onboarding?.status === "ready" ? "已初始化" : "设置中"}
        </span>
        <strong>{workspace.name}</strong>
        <small>ID · {workspace.id}</small>
      </div>

      <form action={renameWorkspaceAction} className="workspace-rename-form">
        <input type="hidden" name="id" value={workspace.id} />
        <label className="field-label">
          工作台名称
          <input name="name" defaultValue={workspace.name} maxLength={80} required />
        </label>
        <PendingSubmitButton className="button ghost" pendingChildren="正在保存…">保存名称</PendingSubmitButton>
      </form>

      <div className="workspace-management-actions">
        <form action={archiveWorkspaceAction}>
          <input type="hidden" name="id" value={workspace.id} />
          <input type="hidden" name="archived" value={archived ? "false" : "true"} />
          <PendingSubmitButton className="button ghost" pendingChildren="正在处理…">
            {archived ? "恢复到切换菜单" : "归档工作台"}
          </PendingSubmitButton>
        </form>
        <details className="workspace-danger-zone">
          <summary>永久删除</summary>
          <form action={deleteWorkspaceAction} className="stack-form">
            <input type="hidden" name="id" value={workspace.id} />
            <p>这会删除该工作台的项目、任务、知识初稿和执行记录，无法撤销。</p>
            <label className="field-label">
              输入“{workspace.name}”确认
              <input name="confirmation" autoComplete="off" required />
            </label>
            <PendingSubmitButton className="button ghost danger" pendingChildren="正在删除…">
              永久删除这个工作台
            </PendingSubmitButton>
          </form>
        </details>
      </div>
    </article>
  );
}

export default async function WorkspaceSettingsPage({ searchParams }) {
  const params = await searchParams;
  const workspaces = await listWorkspaces({ includeArchived: true });
  const active = workspaces.filter((workspace) => !workspace.archivedAt);
  const archived = workspaces.filter((workspace) => workspace.archivedAt);

  return (
    <main className="page-shell settings-page">
      <TopNav currentPath="/settings/workspaces" />
      <div className="shell shell-narrow workspace-settings-shell">
        {NOTICES[params?.notice] ? <p className="action-feedback" role="status">{NOTICES[params.notice]}</p> : null}
        <div className="section-heading">
          <div>
            <div className="eyebrow">工作台设置</div>
            <h1>管理工作台</h1>
          </div>
          <span className="section-note">{active.length} 个使用中 · {archived.length} 个已归档</span>
        </div>

        <section className="workspace-management-list" aria-labelledby="active-workspaces">
          <div className="subsection-heading">
            <h2 id="active-workspaces">使用中</h2>
            <span>归档后可以恢复，适合先清理重复工作台。</span>
          </div>
          <article className="card workspace-management-row workspace-default-row">
            <div className="workspace-management-meta"><span className="status-pill status-active">默认</span><strong>Vanya 工作台</strong><small>主工作台不可删除</small></div>
          </article>
          {active.map((workspace) => <WorkspaceRow key={workspace.id} workspace={workspace} />)}
        </section>

        {archived.length ? (
          <section className="workspace-management-list" aria-labelledby="archived-workspaces">
            <div className="subsection-heading"><h2 id="archived-workspaces">已归档</h2><span>不在顶部切换菜单中显示。</span></div>
            {archived.map((workspace) => <WorkspaceRow key={workspace.id} workspace={workspace} />)}
          </section>
        ) : null}
      </div>
    </main>
  );
}

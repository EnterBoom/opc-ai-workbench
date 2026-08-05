import { notFound } from "next/navigation";
import { createWorkspaceAction, saveWorkspaceProfileAction } from "@/app/actions";
import { TopNav } from "@/components/TopNav";
import { getWorkspaceBundle, isSafeWorkspaceId } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function StartPage({ searchParams }) {
  const params = await searchParams;
  const workspaceId = String(params?.workspace || "");
  if (workspaceId && !isSafeWorkspaceId(workspaceId)) notFound();
  let bundle = null;
  if (workspaceId) {
    try {
      bundle = await getWorkspaceBundle(workspaceId);
    } catch {
      notFound();
    }
  }
  const editing = Boolean(bundle);

  return (
    <main className="page-shell">
      <TopNav
        currentPath="/start"
        workspaceId={workspaceId}
        setupMode={!editing || bundle?.workspace.onboarding?.status !== "ready"}
      />
      <div className="shell shell-narrow onboarding-shell">
        {params?.saved ? <p className="action-feedback" role="status">基础资料已保存。</p> : null}
        <div className="onboarding-intro">
          <div className="eyebrow">{editing ? "工作台设置 · 基础资料" : "首次设置 · 1 / 4"}</div>
          <h1>{editing ? "修改你的基础资料。" : "先让工作台知道你是谁。"}</h1>
          <p className="muted">
            {editing
              ? "修改后会同步更新当前 workspace，不需要重新走完后面三步。"
              : "四步完成基础知识、真实项目和三个下一步，不需要先配置一堆模块。"}
          </p>
        </div>

        <section className="card onboarding-card">
          <form action={editing ? saveWorkspaceProfileAction : createWorkspaceAction} className="stack-form">
            {editing ? <input type="hidden" name="id" value={workspaceId} /> : null}
            <div className="grid-2 compact-grid">
              <label className="field-label">你的名字<input name="name" defaultValue={bundle?.workspace.name || ""} placeholder="例如：Vanya" required /></label>
              <label className="field-label">当前身份<input name="role" defaultValue={bundle?.workspace.role || ""} placeholder="例如：项目操盘手" required /></label>
            </div>
            <label className="field-label">所在行业<input name="industry" defaultValue={bundle?.workspace.industry || ""} placeholder="你正在深耕的行业" required /></label>
            <label className="field-label">当前最重要的目标<textarea name="primaryGoal" rows={3} defaultValue={bundle?.workspace.primaryGoal || ""} placeholder="未来一段时间最想拿到什么结果" required /></label>
            <button className="button" type="submit">
              {editing ? "保存基础资料" : "下一步：设置真实项目"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

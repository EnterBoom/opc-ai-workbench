import Link from "next/link";
import { createDesktopQuickTaskAction } from "@/app/actions";
import { DesktopControls } from "@/components/DesktopControls";
import { getOpcDashboard } from "@/lib/opc.mjs";
import { getWorkspaceBundle, isSafeWorkspaceId } from "@/lib/storage";

export const dynamic = "force-dynamic";

function href(workspaceId, taskId = "") {
  const query = new URLSearchParams({ view: taskId ? "projects" : "today" });
  if (workspaceId) query.set("workspace", workspaceId);
  if (taskId) query.set("task", taskId);
  return `/?${query.toString()}${taskId ? `#task-${taskId}` : ""}`;
}

export default async function DesktopPage({ searchParams }) {
  const params = await searchParams;
  const workspaceId = isSafeWorkspaceId(params?.workspace) ? params.workspace : "";
  const [{ state, today }, workspaceBundle] = await Promise.all([
    getOpcDashboard(workspaceId),
    workspaceId ? getWorkspaceBundle(workspaceId) : Promise.resolve(null)
  ]);
  const activeProjects = state.projects.filter((project) => ["active", "waiting"].includes(project.status));
  const focus = [...today.overdue, ...today.dueToday, ...today.recommended].slice(0, 3);
  const overdueIds = new Set(today.overdue.map((task) => task.id));
  const reminders = state.notifications.slice(0, 3);
  const fullPath = href(workspaceId);

  return (
    <main className="desktop-page">
      <header className="desktop-header">
        <div><span>珠峰 AI WORK OS</span><h1>{workspaceBundle?.workspace?.name || state.workspace.name}</h1></div>
        <time>{new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "short" }).format(new Date())}</time>
      </header>

      {params?.notice === "captured" ? <p className="desktop-success" role="status">已进入同一工作台的任务收件箱。</p> : null}

      <section className="desktop-section">
        <div className="desktop-section-heading"><h2>今日前三项</h2><span>{focus.length}/3</span></div>
        <div className="desktop-task-list">
          {focus.length ? focus.map((task, index) => (
            <Link href={href(workspaceId, task.id)} key={task.id}>
              <b>0{index + 1}</b>
              <span><strong>{task.title}</strong><small>{state.projects.find((project) => project.id === task.projectId)?.name || "未归属项目"}</small></span>
              <i className={overdueIds.has(task.id) ? "late" : ""}>{task.dueAt || "待排期"}</i>
            </Link>
          )) : <p className="desktop-empty">今天没有待推进任务。</p>}
        </div>
      </section>

      <section className="desktop-section">
        <div className="desktop-section-heading"><h2>最近提醒</h2><span>{state.notifications.filter((item) => !item.readAt).length} 未读</span></div>
        <div className="desktop-reminders">
          {reminders.length ? reminders.map((item) => <p key={item.id}><strong>{item.title}</strong><span>{item.body}</span></p>) : <p className="desktop-empty">没有最近提醒。</p>}
        </div>
      </section>

      <section className="desktop-section desktop-capture">
        <div className="desktop-section-heading"><h2>快速输入</h2><span>写入任务收件箱</span></div>
        {activeProjects.length ? (
          <form action={createDesktopQuickTaskAction}>
            <input type="hidden" name="workspaceId" value={workspaceId} />
            <select name="projectId" aria-label="所属项目" defaultValue={activeProjects[0].id}>
              {activeProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
            <div><input name="title" maxLength={180} placeholder="记下一件要推进的事" aria-label="快速记录" required autoFocus /><button type="submit">加入</button></div>
          </form>
        ) : <p className="desktop-empty">先在完整版创建一个进行中的项目。</p>}
      </section>

      <DesktopControls fullPath={fullPath} notification={state.notifications.find((item) => !item.readAt) || null} />
      <footer>同一份 Next.js 服务 · 同一份业务数据</footer>
    </main>
  );
}

import Link from "next/link";
import { DashboardPlanningBoard } from "@/components/DashboardPlanningBoard";
import { EmptyState } from "@/components/personal-workspace/EmptyState";
import { NewTaskDialog } from "@/components/personal-workspace/NewTaskDialog";
import { PersonalTaskCard, TASK_STATUS_LABELS } from "@/components/personal-workspace/PersonalTaskCard";
import { WorkspaceTools } from "@/components/WorkspaceTools";

const RUN_STATUS_LABELS = {
  proposed: "待验收",
  accepted: "已采用",
  failed: "失败",
  running: "运行中"
};

function projectFor(task, projects) {
  return projects.find((project) => project.id === task.projectId);
}

export function PersonalTodayView({
  hidden,
  hero,
  today,
  focus,
  projects,
  tasks,
  members,
  runs,
  planning,
  todayHrefs,
  workspaceId,
  workspaceToolsProps
}) {
  return (
    <>
      <section className="opc-hero personal-today-hero" hidden={hidden}>
        <div className="dashboard-hero-main workspace-page-heading">
          <div className="dashboard-intro">
            <div className="eyebrow">One Person Company OS</div>
            <h1>你好，{hero.greetingName}</h1>
            <p>{hero.todayLabel} · 已完成 {hero.completedTasks} / {tasks.length} 个任务</p>
          </div>
          <WorkspaceTools {...workspaceToolsProps}>
            <NewTaskDialog
              activeProjects={projects.active}
              defaultProjectId={projects.defaultProjectId}
              initialKind="general"
              initialSummary=""
              initialTitle=""
              label="＋ 新建任务"
              workspaceId={workspaceId}
              members={members}
            />
          </WorkspaceTools>
        </div>
        <nav className="metric-grid" aria-label="工作台状态">
          <Link className="metric" href={todayHrefs.activeProjects}>
            <span>待推进任务</span><strong>{hero.openTaskCount}</strong><small>{today.overdue.length + today.dueToday.length} 项今日或逾期</small>
          </Link>
          <Link className="metric" href={todayHrefs.activeProjects}>
            <span>进行中项目</span><strong>{projects.active.length}</strong><small>查看阶段与节点</small>
          </Link>
          <Link className="metric" href={todayHrefs.closingProjects}>
            <span>待收尾项目</span><strong>{projects.closing.length}</strong><small>{projects.closing.length ? "需要完成复盘" : "当前没有待复盘"}</small>
          </Link>
          <Link className="metric" href={todayHrefs.knowledgeReview}>
            <span>知识待确认</span><strong>{hero.knowledgeReviewCount}</strong><small>{hero.proposedRuns} 份 Codex 产物待验收</small>
          </Link>
        </nav>
      </section>

      <section
        id="today"
        className="workspace-section personal-today-home"
        hidden={hidden}
      >
        <div className="dashboard-execution-grid personal-today-primary">
          <section className="card dashboard-focus-panel">
            <div className="dashboard-panel-heading">
              <div><span className="panel-index">01</span><h2>今日重点</h2></div>
              <span>{today.overdue.length} 项逾期 · {today.dueToday.length} 项今天到期</span>
            </div>
            {focus.tasks.length ? (
              <div className="task-stack dashboard-focus-list">
                {focus.tasks.map((task) => (
                  <PersonalTaskCard
                    key={task.id}
                    task={task}
                    project={projectFor(task, projects.all)}
                    compact
                    workspaceId={workspaceId}
                    projectTaskHref={todayHrefs.taskById[task.id]}
                  />
                ))}
                {focus.total > focus.tasks.length ? (
                  <Link className="dashboard-more-link" href={todayHrefs.activeProjects}>还有 {focus.total - focus.tasks.length} 项待推进任务 →</Link>
                ) : null}
              </div>
            ) : (
              <div className="dashboard-clear-state">
                <span aria-hidden="true">✓</span>
                <div><strong>今天已清空</strong><small>没有逾期、今天到期或系统建议任务。</small></div>
                <Link className="button ghost" href={todayHrefs.newTask}>安排任务</Link>
              </div>
            )}
          </section>

          <aside className="card dashboard-attention-panel">
            <div className="dashboard-panel-heading"><div><span className="panel-index">!</span><h2>需要留意</h2></div></div>
            <nav className="dashboard-attention-list" aria-label="需要留意的事项">
              <Link className={today.overdue.length ? "is-alert" : ""} href={todayHrefs.taskById[today.overdue[0]?.id] || todayHrefs.projects}>
                <span className="attention-dot" aria-hidden="true" /><span><strong>逾期任务</strong><small>需要重新安排或完成</small></span><b>{today.overdue.length}</b>
              </Link>
              <Link className={today.waiting.length ? "is-waiting" : ""} href={todayHrefs.taskById[today.waiting[0]?.id] || todayHrefs.projects}>
                <span className="attention-dot" aria-hidden="true" /><span><strong>等待中</strong><small>检查阻塞是否已经解除</small></span><b>{today.waiting.length}</b>
              </Link>
              <Link className={projects.closing.length ? "is-closing" : ""} href={todayHrefs.closingProjects}>
                <span className="attention-dot" aria-hidden="true" /><span><strong>项目待收尾</strong><small>补复盘后进入完成历史</small></span><b>{projects.closing.length}</b>
              </Link>
              <Link className={hero.proposedRuns ? "is-review" : ""} href={runs.firstProposed ? todayHrefs.runById[runs.firstProposed.id] : todayHrefs.runs}>
                <span className="attention-dot" aria-hidden="true" /><span><strong>Codex 待验收</strong><small>候选产物需要你的判断</small></span><b>{hero.proposedRuns}</b>
              </Link>
            </nav>
          </aside>
        </div>

        <DashboardPlanningBoard
          monthCalendar={planning.monthCalendar}
          timeline={planning.timeline}
          taskStatusLabels={TASK_STATUS_LABELS}
          workspaceId={workspaceId}
          projectsHref={todayHrefs.projects}
        />

        <div className="today-context-grid">
          <section className="card dashboard-panel">
            <div className="dashboard-panel-heading">
              <div><span className="panel-index">02</span><h3>项目进展</h3></div>
              <Link href={todayHrefs.projects}>查看全部项目 →</Link>
            </div>
            <div className="dashboard-project-list">
              {projects.active.length ? projects.active.slice(0, 4).map((project) => {
                const projectTasks = tasks.filter((task) => task.projectId === project.id);
                const done = projectTasks.filter((task) => task.status === "done").length;
                const progress = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;
                return (
                  <Link className="dashboard-project-row" href={todayHrefs.projectById[project.id]} key={project.id}>
                    <div><strong>{project.name}</strong><small>{project.currentStage || "待补充阶段"}</small></div>
                    <div className="dashboard-progress"><span>{progress}%</span><div className="progress-track"><i style={{ width: `${progress}%` }} /></div></div>
                    <span className="project-next">{project.nextAction || "待补充下一动作"}</span>
                    <time>{project.deadline || "未设截止"}</time>
                  </Link>
                );
              }) : <EmptyState>当前没有进行中的项目。</EmptyState>}
            </div>
          </section>

          <section className="card dashboard-panel">
            <div className="dashboard-panel-heading">
              <div><span className="panel-index">05</span><h3>近期 Codex 执行</h3></div>
              <Link href={todayHrefs.runs}>查看全部记录 →</Link>
            </div>
            <div className="dashboard-run-list">
              {runs.recent.length ? runs.recent.map((run) => {
                const task = tasks.find((item) => item.id === run.taskId);
                return (
                  <Link className="dashboard-run-row" href={todayHrefs.runById[run.id]} key={run.id}>
                    <span className={`run-dot status-${run.status}`} aria-hidden="true" />
                    <span className="run-state">{RUN_STATUS_LABELS[run.status] || run.status}</span>
                    <time>{run.createdAt.slice(11, 16)}</time>
                    <div><strong>{task?.title || "未知任务"}</strong><small>{run.status === "running" ? "正在生成候选产物" : run.summary || run.error || "等待查看"}</small></div>
                  </Link>
                );
              }) : <EmptyState>还没有 Codex 执行记录。</EmptyState>}
            </div>
          </section>
        </div>
      </section>
    </>
  );
}

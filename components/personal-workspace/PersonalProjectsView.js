import {
  applyOpcDependencySuggestionsAction,
  closeOpcProjectAction,
  createOpcProjectAction,
  createOpcProjectRetrospectiveAction,
  reopenOpcProjectAction,
  updateOpcProjectAction
} from "@/app/actions";
import Link from "next/link";
import { FormDialog } from "@/components/FormDialog";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { EmptyState } from "@/components/personal-workspace/EmptyState";
import { NewTaskDialog } from "@/components/personal-workspace/NewTaskDialog";
import { PersonalTaskCard, TASK_STATUS_LABELS } from "@/components/personal-workspace/PersonalTaskCard";
import { ProjectTimeline } from "@/components/ProjectTimeline";
import { WorkspaceTools } from "@/components/WorkspaceTools";
import { opcConstants } from "@/lib/opc.mjs";

const PROJECT_STATUS_LABELS = {
  active: "进行中",
  waiting: "等待中",
  closing: "待收尾",
  done: "已完成",
  archived: "已归档"
};
const WORKFLOW_LABELS = {
  operations: "日常综合操盘",
  content: "内容运营",
  product: "产品设计",
  delivery: "项目交付"
};

export function PersonalProjectsView({
  hidden,
  workspaceId,
  workspaceToolsProps,
  focusTaskId,
  createProject,
  newTask,
  projects,
  tasks,
  members,
  runs,
  comments,
  intakeDrafts,
  planning,
  projectHrefs
}) {
  return (
    <section
      id="projects"
      className="workspace-section personal-projects-workspace"
      hidden={hidden}
    >
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">02 · Projects</div>
          <h2>项目推进</h2>
          <p className="section-note">目标、阶段、下一动作与验收统一在这里</p>
        </div>
        <WorkspaceTools {...workspaceToolsProps}>
          <FormDialog label="+ 新建项目" title="新建项目" secondary initiallyOpen={createProject.initiallyOpen}>
              <form action={createOpcProjectAction} className="stack-form">
                <input type="hidden" name="workspaceId" value={workspaceId} />
                <input name="name" placeholder="项目名称" required />
                <textarea
                  name="goal"
                  rows={3}
                  placeholder="最终要拿到什么结果"
                  required
                />
                <select name="workflow" defaultValue="operations">
                  {Object.entries(WORKFLOW_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <input name="currentStage" placeholder="当前阶段，例如：方案确认" />
                <textarea name="nextAction" rows={2} placeholder="下一步具体动作" />
                <label className="field-label">负责人<select name="ownerId" defaultValue=""><option value="">暂不指定</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
                <div className="grid-2 compact-grid"><label className="field-label">开始日期<input name="startDate" type="date" /></label><label className="field-label">截止日期<input name="deadline" type="date" /></label></div>
                <button className="button" type="submit">
                  创建项目
                </button>
              </form>
          </FormDialog>
          <NewTaskDialog
            activeProjects={projects.active}
            defaultProjectId={newTask.defaultProjectId}
            initialKind={newTask.kind}
            initialSummary={newTask.summary}
            initialTitle={newTask.title}
            initiallyOpen={newTask.initiallyOpen}
            workspaceId={workspaceId}
            members={members}
          />
        </WorkspaceTools>
      </div>

      {planning.timeline.rows.length ? (
        <ProjectTimeline timeline={planning.timeline} taskStatusLabels={TASK_STATUS_LABELS} workspaceId={workspaceId} showTasks />
      ) : null}
      {planning.scheduleSuggestions.length ? (
        <details className="card schedule-suggestions">
          <summary><span><strong>{planning.scheduleSuggestions.length} 条排期顺延建议</strong><small>日期变化后只预览，不会自动修改真实排期。</small></span><span>查看并确认</span></summary>
          <form action={applyOpcDependencySuggestionsAction}>
            <input type="hidden" name="workspaceId" value={workspaceId} />
            {planning.scheduleSuggestions.map((item) => <label key={item.id}><input type="checkbox" name="taskId" value={item.suggestion.taskId} /><span>{tasks.find((task) => task.id === item.suggestion.taskId)?.title}：建议{item.suggestion.edge === "start" ? "开始" : "结束"}不早于 {item.suggestion.date}</span></label>)}
            <button className="button" type="submit">应用选中的顺延</button>
          </form>
        </details>
      ) : null}

      <nav className="project-scope-tabs" aria-label="项目分层">
        {[
          ["active", "进行中", projects.active.length],
          ["closing", "待收尾", projects.closing.length],
          ["done", "已完成", projects.done.length],
          ["archived", "已归档", projects.archived.length]
        ].map(([scope, label, count]) => (
          <Link key={scope} className={projects.scope === scope ? "active" : ""} href={projectHrefs.scopeByName[scope]}>
            <span>{label}</span><strong>{count}</strong>
          </Link>
        ))}
      </nav>

      {projects.scoped.length ? (
        <nav className="project-tabs" aria-label="切换项目">
          {projects.scoped.map((project) => {
            const taskCount = tasks.filter((task) => task.projectId === project.id).length;
            const active = project.id === projects.selected?.id;
            return (
              <Link
                key={project.id}
                className={`project-tab${active ? " active" : ""}`}
                href={projectHrefs.projectById[project.id]}
                aria-current={active ? "page" : undefined}
              >
                <span>{project.name}</span>
                <small>{PROJECT_STATUS_LABELS[project.status]} · {taskCount}</small>
              </Link>
            );
          })}
        </nav>
      ) : null}

      <div className="project-layout">
        <div className="project-list">
          {projects.visible.map((project) => {
            const projectTasks = tasks.filter(
              (task) => task.projectId === project.id
            );
            const done = projectTasks.filter((task) => task.status === "done").length;
            const progress = projectTasks.length
              ? Math.round((done / projectTasks.length) * 100)
              : 0;
            const retrospectiveDraft = intakeDrafts.find((draft) => draft.kind === "project_retrospective" && draft.projectId === project.id);
            const projectCard = (
              <article className="card project-card personal-project-object" key={project.id}>
                <div className="task-card-head">
                  <div>
                    <span className={`status-pill status-${project.status}`}>
                      {PROJECT_STATUS_LABELS[project.status]}
                    </span>
                    <h3>{project.name}</h3>
                  </div>
                  <span className="date-chip">{project.deadline || "未设截止"}</span>
                </div>
                <p>{project.goal}</p>
                <dl className="detail-grid">
                  <div>
                    <dt>当前阶段</dt>
                    <dd>{project.currentStage}</dd>
                  </div>
                  <div>
                    <dt>下一动作</dt>
                    <dd>{project.nextAction || "待补充"}</dd>
                  </div>
                </dl>
                <div className="progress-row">
                  <div className="progress-track">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <strong>{progress}%</strong>
                </div>
                {["active", "waiting"].includes(project.status) ? <Link
                  className="button ghost project-next-link"
                  href={projectHrefs.newTaskByProjectId[project.id]}
                >
                  把下一步拆成任务
                </Link> : null}
                {["active", "waiting"].includes(project.status) ? (
                  <FormDialog label="编辑项目" title={`编辑项目：${project.name}`} secondary>
                    <form action={updateOpcProjectAction} className="stack-form">
                      <input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="status" value={project.status} />
                      <label className="field-label">项目名称<input name="name" defaultValue={project.name} required /></label>
                      <label className="field-label">目标结果<textarea name="goal" rows={3} defaultValue={project.goal} required /></label>
                      <div className="grid-2 compact-grid"><label className="field-label">业务类型<select name="workflow" defaultValue={project.workflow}>{Object.entries(WORKFLOW_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="field-label">负责人<select name="ownerId" defaultValue={project.ownerId || ""}><option value="">暂不指定</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label></div>
                      <label className="field-label">当前阶段<input name="currentStage" defaultValue={project.currentStage} /></label>
                      <label className="field-label">下一动作<textarea name="nextAction" rows={3} defaultValue={project.nextAction} /></label>
                      <div className="grid-2 compact-grid"><label className="field-label">开始日期<input name="startDate" type="date" defaultValue={project.startDate} /></label><label className="field-label">截止日期<input name="deadline" type="date" defaultValue={project.deadline} /></label></div>
                      <button className="button" type="submit">保存项目</button>
                    </form>
                  </FormDialog>
                ) : null}
                {["active", "waiting", "archived"].includes(project.status) ? <form action={updateOpcProjectAction} className="inline-form">
                  <input type="hidden" name="workspaceId" value={workspaceId} />
                  <input type="hidden" name="projectId" value={project.id} />
                  <select name="status" defaultValue={project.status}>
                    {opcConstants.projectStatuses.filter((status) => ["active", "waiting", "archived"].includes(status)).map((status) => (
                      <option key={status} value={status}>
                        {PROJECT_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                  <button className="button ghost" type="submit">
                    更新项目
                  </button>
                </form> : null}
                {project.status === "closing" ? (
                  <form action={closeOpcProjectAction} className="closeout-form">
                    <input type="hidden" name="workspaceId" value={workspaceId} />
                    <input type="hidden" name="projectId" value={project.id} />
                    <div><strong>任务已全部完成</strong><span>系统会保存任务完成和指标快照。</span></div>
                    <textarea name="closeoutSummary" rows={4} placeholder="简要写清：结果如何、未达标原因、这轮最关键的结论" required />
                    <button className="button" type="submit">保存复盘，完成项目</button>
                  </form>
                ) : null}
                {project.status === "done" ? (
                  <section className="closeout-history">
                    <div><strong>项目复盘</strong><span>{project.completedAt?.slice(0, 10)}</span></div>
                    <p>{project.closeoutSummary}</p>
                    <div className="closeout-actions">
                      <form action={reopenOpcProjectAction}>
                        <input type="hidden" name="workspaceId" value={workspaceId} />
                        <input type="hidden" name="projectId" value={project.id} />
                        <button className="button ghost" type="submit">重新开启项目</button>
                      </form>
                      {!workspaceId ? retrospectiveDraft ? (
                        <Link className="button ghost" href={projectHrefs.retrospectiveByProjectId[project.id]}>
                          {retrospectiveDraft.status === "pending" || retrospectiveDraft.status === "failed" ? "查看 AI 复盘草稿" : "复盘已进入知识流程"}
                        </Link>
                      ) : (
                        <form action={createOpcProjectRetrospectiveAction}>
                          <input type="hidden" name="projectId" value={project.id} />
                          <PendingSubmitButton className="button ghost" pendingChildren="AI 正在整理复盘…">AI 整理复盘</PendingSubmitButton>
                        </form>
                      ) : null}
                    </div>
                    {!retrospectiveDraft && !workspaceId ? <small>AI 只生成待确认草稿，不会直接改正式知识库。</small> : null}
                  </section>
                ) : null}
                {project.status !== "closing" ? <div className={`task-stack project-tasks${["done", "archived"].includes(project.status) ? " history-tasks" : ""}`}>
                  {projectTasks.length ? (
                    projectTasks.map((task) => {
                      const latestRun = runs.find((run) => run.taskId === task.id);
                      return <PersonalTaskCard
                        key={task.id}
                        task={task}
                        project={project}
                        focusTaskId={focusTaskId}
                        workspaceId={workspaceId}
                        latestRun={latestRun}
                        latestRunHref={latestRun ? projectHrefs.runById[latestRun.id] : ""}
                        members={members}
                        projectTasks={tasks.filter((item) => projects.active.some((activeProject) => activeProject.id === item.projectId))}
                        dependencies={planning.dependencyAnalysis.filter((item) => item.predecessorTaskId === task.id || item.successorTaskId === task.id)}
                        comments={comments.filter((item) => item.targetType === "task" && item.targetId === task.id)}
                      />;
                    })
                  ) : (
                    <EmptyState>先把“下一动作”拆成第一条可验收任务。</EmptyState>
                  )}
                </div> : null}
              </article>
            );
            return project.status === "done" ? (
              <details className="completed-project-details" key={project.id}>
                <summary>
                  <span className="completed-project-title"><span className="status-pill status-done">已完成</span><strong>{project.name}</strong></span>
                  <span className="completed-project-meta"><time>{project.completedAt?.slice(0, 10) || project.deadline || ""}</time><small>{projectTasks.length} 项任务</small><b>查看详情</b></span>
                </summary>
                <div className="completed-project-body">{projectCard}</div>
              </details>
            ) : projectCard;
          })}
          {!projects.visible.length ? <EmptyState>这个分层当前没有项目。</EmptyState> : null}
        </div>
      </div>
    </section>
  );
}

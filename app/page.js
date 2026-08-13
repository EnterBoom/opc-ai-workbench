import {
  acceptOpcRunAction,
  confirmKnowledgeDocumentAction,
  confirmKnowledgeDocumentsAction,
  createOpcIntakeAction,
  createOpcProjectAction,
  createOpcTaskAction,
  closeOpcProjectAction,
  createOpcProjectRetrospectiveAction,
  reopenOpcProjectAction,
  structureOpcTaskAction,
  suggestOpcTaskStructureAction,
  toggleOpcTaskChecklistAction,
  updateOpcTaskMetricAction,
  promoteAllOpcIntakesAction,
  promoteOpcIntakeAction,
  reviseKnowledgeDocumentAction,
  runOpcTaskAction,
  updateOpcProjectAction,
  updateOpcTaskScheduleAction,
  upsertOpcTaskDependencyAction,
  applyOpcDependencySuggestionsAction,
  addOpcCommentAction,
  markOpcNotificationsReadAction,
  updateOpcTaskAction,
  updateWorkspaceKnowledgeAction,
  startOpcDistillationBatchAction,
  applyOpcDistillationBatchAction
} from "@/app/actions";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { FormDialog } from "@/components/FormDialog";
import { DashboardPlanningBoard } from "@/components/DashboardPlanningBoard";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { TaskEditorForm } from "@/components/TaskEditorForm";
import { TeamWorkspace, TeamWorkspaceUnavailable } from "@/components/TeamWorkspace";
import { TopNav } from "@/components/TopNav";
import { WorkspaceTools } from "@/components/WorkspaceTools";
import { analyzeTaskDependencies, getOpcDashboard, opcConstants, taskProgress } from "@/lib/opc.mjs";
import { buildMonthCalendar } from "@/lib/monthCalendar.mjs";
import { buildEmployeeInsights } from "@/lib/insights.mjs";
import { buildDailyReview, buildWeeklyReview } from "@/lib/review.mjs";
import { buildWorkbenchView } from "@/lib/workbench-view.mjs";
import { currentWorkTasks } from "@/lib/domain/work-items.mjs";
import { workspaceDateKey } from "@/lib/workspace-time.mjs";
import { backendStatus, getAuthenticatedUser, listTeamWorkspaces, readWorkspaceSnapshot } from "@/lib/backend/supabase.mjs";
import { assertTeamIds, normalizeTeamSnapshot, normalizeTeamWorkspace } from "@/lib/team-collaboration.mjs";
import {
  calculateOnboardingCoverage,
  getWorkspaceBundle,
  isSafeWorkspaceId
} from "@/lib/storage";

export const dynamic = "force-dynamic";

const TASK_STATUS_LABELS = {
  inbox: "收件箱",
  planned: "已计划",
  in_progress: "进行中",
  waiting: "等待中",
  review: "待验收",
  done: "已完成"
};
const PROJECT_STATUS_LABELS = {
  active: "进行中",
  waiting: "等待中",
  closing: "待收尾",
  done: "已完成",
  archived: "已归档"
};
const RUN_STATUS_LABELS = {
  proposed: "待验收",
  accepted: "已采用",
  failed: "失败",
  running: "运行中"
};
const WORKFLOW_LABELS = {
  operations: "日常综合操盘",
  content: "内容运营",
  product: "产品设计",
  delivery: "项目交付"
};
const OPC_VIEWS = ["today", "projects", "review", "ai", "content", "knowledge", "runs"];
const NOTICE_MESSAGES = {
  "project-created": "项目已创建。下一步把当前动作拆成一条可验收任务。",
  "task-created": "任务已加入工作台，并已打开它的执行与验收信息。",
  "task-updated": "任务状态已更新。",
  "task-structured": "任务已切换为指标与完成项结构。",
  "project-updated": "项目状态已更新。",
  "task-scheduled": "任务排期和负责人已更新。",
  "dependency-created": "任务依赖已保存；冲突只提示，不会阻止现实推进。",
  "schedule-applied": "已应用你确认的下游顺延建议。",
  "comment-created": "评论已发布，@提醒已进入站内通知。",
  "project-closed": "项目复盘已保存，项目进入已完成历史。",
  "project-reopened": "项目已重新开启，可以继续增加任务。",
  "project-retro-ready": "AI 已整理项目复盘草稿；请确认内容后再送入待蒸馏区。",
  "project-retro-failed": "AI 未能生成可用复盘，项目、任务和知识库均未发生变化。",
  "run-ready": "Codex 已完成候选产物，等你在这里验收。",
  "run-failed": "本次 Codex 未完成，真实任务和知识库都没有被写入。",
  "run-accepted": "产物已采用，任务已进入待验收。",
  "intake-created": "内容已保存为待提交，原知识文档尚未修改。",
  "intake-promoted": "记录已进入知识库待蒸馏区，并已刷新知识库状态。",
  "intake-failed": "知识库暂未写入，请查看这条待蒸馏记录的错误信息。",
  "intakes-promoted": "所有记录已送入知识库待蒸馏区。",
  "intakes-partial": "部分记录未能写入，失败原因已保留在对应记录下。",
  "document-confirmed": "原知识文档已确认完成，并已刷新知识库状态。",
  "document-confirm-failed": "本次未能写入本地知识库，原文没有变化。请检查 OPC 服务的知识库写入权限后重试。",
  "documents-confirmed": "已批量确认选中的草稿文档，并刷新知识库状态。",
  "documents-confirm-failed": "批量复核未能安全完成，所有文档均保持原状。",
  "document-revised": "修改已写入原知识文档，复核状态和知识库产物均已刷新。",
  "document-revision-failed": "系统无法安全完成这次修改，原文没有变化。请把要替换的原句和新句写得更明确后重试。",
  "start-project-saved": "起始项目资料已保存，当前项目和任务没有被重复创建。",
  "workspace-ready": "工作台已生成。一个真实项目和三个下一步已经进入 Today。"
  ,"distillation-ready": "本轮整理提案已生成，请逐条确认后一次应用。"
  ,"distillation-failed": "本轮整理未生成有效提案，知识库没有发生修改。"
  ,"distillation-applied": "已原子应用本轮决定，并刷新知识库看板、缺口和投喂包。"
  ,"distillation-reconciled": "已应用仍有效的提案；先前已整理的素材已自动跳过，没有重复入库。"
  ,"distillation-apply-failed": "本轮决定未能安全应用，知识库已保持原状。请检查提案状态后重试。"
};

function opcHref(workspaceId, view, extra = {}) {
  const query = new URLSearchParams({ view, ...extra });
  if (workspaceId) query.set("workspace", workspaceId);
  return `/?${query.toString()}`;
}

function documentReviewGroup(item) {
  if (["证据不足", "待回答"].includes(item.reason)) return "gaps";
  if (item.status === "draft" || item.reason === "草稿待确认") return "draft";
  return "review";
}

function projectFor(task, projects) {
  return projects.find((project) => project.id === task.projectId);
}

const METRIC_OPERATORS = { gte: "≥", lte: "≤", eq: "=" };

function metricMet(metric) {
  if (metric.actualValue === null || metric.actualValue === undefined) return null;
  if (metric.operator === "lte") return metric.actualValue <= metric.targetValue;
  if (metric.operator === "eq") return metric.actualValue === metric.targetValue;
  return metric.actualValue >= metric.targetValue;
}

function TaskCard({ task, project, compact = false, focusTaskId = "", workspaceId = "", latestRun = null, members = [], projectTasks = [], dependencies = [], comments = [] }) {
  const progress = taskProgress(task);
  const candidateLabel = task.expectedOutput || task.summary || task.title;
  return (
    <article
      id={`task-${task.id}`}
      className={`task-card${compact ? " task-card-compact" : ""}`}
    >
      <div className="task-card-head">
        <div>
          <span className={`status-pill status-${task.status}`}>
            {TASK_STATUS_LABELS[task.status] || task.status}
          </span>
          <h3>{task.title}</h3>
        </div>
        <div className="task-card-head-actions">
          <span className="date-chip">{task.dueAt || "未设日期"}</span>
          {!compact ? (
            <FormDialog label="编辑 / AI 整理" title={`编辑任务：${task.title}`} secondary>
              <TaskEditorForm
                action={structureOpcTaskAction}
                suggestAction={suggestOpcTaskStructureAction}
                workspaceId={workspaceId}
                taskId={task.id}
                fullEdit
                members={members}
                initialTitle={task.title}
                initialSummary={task.summary || task.expectedOutput || task.acceptanceCriteria}
                initialKind={task.kind}
                initialPriority={task.priority}
                initialStartDate={task.startDate}
                initialEndDate={task.endDate || task.dueAt}
                initialAssigneeId={task.assigneeId}
                initialMetrics={task.metrics}
                initialChecklist={task.checklist}
                submitLabel="保存任务"
              />
            </FormDialog>
          ) : null}
        </div>
      </div>
      <p className="task-summary">
        {task.summary || task.expectedOutput || task.acceptanceCriteria || "待补充任务简要"}
      </p>
      <div className="task-card-meta-row">
        <span className="project-tag">{project?.name || "未归属项目"}</span>
        {progress.structured ? (
          <><span>{progress.checklistDone}/{progress.checklistTotal} 完成项</span><span className={`result-state result-${progress.resultStatus}`}>{progress.resultStatus === "met" ? "已达标" : progress.resultStatus === "unmet" ? "未达标" : "数据待回填"}</span></>
        ) : <span className="legacy-flag">待结构化</span>}
      </div>
      {compact ? (
        <Link className="task-jump" href={`${opcHref(workspaceId, "projects", { task: task.id })}#task-${task.id}`}>
          去项目推进 →
        </Link>
      ) : (
        <details className="task-detail" open={focusTaskId === task.id}>
          <summary>{progress.structured ? "完成项、指标与操作" : "历史要求与结构化"}</summary>
          <div className="task-detail-body">
            {progress.structured ? (
              <div className="task-execution-grid">
                <section>
                  <div className="subsection-heading"><h4>完成项</h4><span>{progress.checklistDone} / {progress.checklistTotal}</span></div>
                  <div className="task-checklist">
                    {task.checklist.map((item) => (
                      <form action={toggleOpcTaskChecklistAction} key={item.id}>
                        <input type="hidden" name="workspaceId" value={workspaceId} />
                        <input type="hidden" name="taskId" value={task.id} />
                        <input type="hidden" name="checklistId" value={item.id} />
                        <button className={`checklist-toggle${item.done ? " done" : ""}`} name="done" value={item.done ? "false" : "true"} aria-pressed={item.done}>
                          <span aria-hidden="true">{item.done ? "✓" : ""}</span>{item.title}
                        </button>
                      </form>
                    ))}
                  </div>
                </section>
                <section>
                  <div className="subsection-heading"><h4>数据指标</h4><span>{progress.metricsMet} / {progress.metricsTotal} 达标</span></div>
                  <div className="task-metrics">
                    {task.metrics.map((metric) => {
                      const met = metricMet(metric);
                      return (
                        <form action={updateOpcTaskMetricAction} className="metric-result-row" key={metric.id}>
                          <input type="hidden" name="workspaceId" value={workspaceId} />
                          <input type="hidden" name="taskId" value={task.id} />
                          <input type="hidden" name="metricId" value={metric.id} />
                          <div><strong>{metric.name}</strong><span>{METRIC_OPERATORS[metric.operator]} {metric.targetValue}{metric.unit}</span></div>
                          <input name="actualValue" type="number" step="any" defaultValue={metric.actualValue ?? ""} placeholder="实际值" aria-label={`${metric.name}实际值`} />
                          <button className="button ghost" type="submit">保存</button>
                          <span className={`metric-mark ${met === null ? "pending" : met ? "met" : "unmet"}`}>{met === null ? "待回填" : met ? "达标" : "未达标"}</span>
                        </form>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : (
              <section className="legacy-task-panel">
                <div><strong>原预期产物</strong><p>{task.expectedOutput || "未填写"}</p></div>
                <div><strong>原验收标准</strong><p>{task.acceptanceCriteria || "未填写"}</p></div>
                <p className="legacy-edit-hint">使用任务标题右侧的“编辑 / AI 整理”，可让 Codex 重新提取指标和完成项。</p>
              </section>
            )}
            {task.blocker ? (
              <p className="notice notice-warning">阻塞：{task.blocker}</p>
            ) : null}
            {task.artifactPaths?.length ? (
              <p className="path-line">产物：{task.artifactPaths.at(-1)}</p>
            ) : null}
            {task.status !== "done" ? (
              <section className="codex-run-brief">
                <div>
                  <strong>这次让 Codex 做什么</strong>
                  <p>根据任务说明、完成项和指标，生成“{candidateLabel}”的候选稿。</p>
                </div>
                <ul>
                  <li>最多读取 5 份相关知识与显式资料</li>
                  <li>不会自动勾选完成项，也不会修改正式知识库</li>
                  <li>完成后自动进入「05 执行记录」等你验收</li>
                </ul>
                {latestRun?.status === "failed" ? <p className="run-inline-state failed">上一次未完成：{latestRun.error || "Codex 没有返回有效产物"}</p> : null}
              </section>
            ) : null}
            <div className="task-collaboration-grid">
              <FormDialog label="排期与依赖" title={`排期与依赖：${task.title}`} secondary>
                <form action={updateOpcTaskScheduleAction} className="stack-form">
                  <input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="taskId" value={task.id} />
                  <div className="grid-2 compact-grid"><label className="field-label">开始日期<input type="date" name="startDate" defaultValue={task.startDate} /></label><label className="field-label">结束日期<input type="date" name="endDate" defaultValue={task.endDate || task.dueAt} /></label></div>
                  <label className="field-label">负责人<select name="assigneeId" defaultValue={task.assigneeId || ""}><option value="">暂不指派</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
                  <button className="button" type="submit">保存排期</button>
                </form>
                {projectTasks.length > 1 ? <form action={upsertOpcTaskDependencyAction} className="stack-form dependency-form"><input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="successorTaskId" value={task.id} /><label className="field-label">前置任务<select name="predecessorTaskId" required defaultValue=""><option value="" disabled>选择前置任务</option>{projectTasks.filter((item) => item.id !== task.id).map((item) => <option key={item.id} value={item.id}>{projectTasks.find((entry) => entry.id === item.id)?.projectId !== task.projectId ? `${item.title}（其他项目）` : item.title}</option>)}</select></label><div className="grid-2 compact-grid"><label className="field-label">依赖类型<select name="type" defaultValue="FS"><option value="FS">FS 完成后开始</option><option value="SS">SS 同时开始</option><option value="FF">FF 同时完成</option><option value="SF">SF 开始后完成</option></select></label><label className="field-label">间隔天数<input name="lagDays" type="number" defaultValue="0" /></label></div><button className="button ghost" type="submit">添加依赖</button></form> : null}
                {dependencies.length ? <ul className="dependency-list">{dependencies.map((item) => <li key={item.id} className={item.conflict ? "conflict" : ""}>{item.type} · {projectTasks.find((entry) => entry.id === item.predecessorTaskId)?.title} → {projectTasks.find((entry) => entry.id === item.successorTaskId)?.title}{item.conflict ? <strong>{item.dateConflict ? `日期冲突，建议不早于 ${item.requiredDate}` : "前置未完成"}</strong> : <span>正常</span>}</li>)}</ul> : null}
              </FormDialog>
              <FormDialog label={`评论 ${comments.length || ""}`} title={`评论：${task.title}`} secondary>
                <div className="comment-list">{comments.length ? comments.map((comment) => <article key={comment.id}><strong>{members.find((member) => member.id === comment.authorId)?.name || "本机成员"}</strong><p>{comment.body}</p><time>{comment.createdAt.slice(0, 16).replace("T", " ")}</time></article>) : <p>还没有评论。输入 @姓名 可生成站内提醒。</p>}</div>
                <form action={addOpcCommentAction} className="stack-form"><input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="targetType" value="task" /><input type="hidden" name="targetId" value={task.id} /><input type="hidden" name="authorId" value={members[0]?.id || "local"} /><textarea name="body" rows={3} placeholder="写评论，支持 @成员姓名" required /><button className="button" type="submit">发布评论</button></form>
              </FormDialog>
            </div>
            <div className="task-actions">
              <form action={updateOpcTaskAction} className="inline-form">
                <input type="hidden" name="workspaceId" value={workspaceId} />
                <input type="hidden" name="taskId" value={task.id} />
                <select name="status" defaultValue={task.status} aria-label="任务状态">
                  {opcConstants.taskStatuses.filter((status) => !progress.structured || status !== "done").map((status) => (
                    <option key={status} value={status}>
                      {TASK_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <input
                  name="blocker"
                  defaultValue={task.blocker}
                  placeholder="阻塞原因，可留空"
                  aria-label="阻塞原因"
                />
                <button className="button ghost" type="submit">
                  更新
                </button>
              </form>
              {task.status !== "done" && latestRun?.status === "proposed" ? (
                <Link className="button" href={`${opcHref(workspaceId, "runs", { run: latestRun.id })}#run-${latestRun.id}`}>
                  查看待验收候选产物
                </Link>
              ) : task.status !== "done" && latestRun?.status === "running" ? (
                <span className="run-inline-state running">Codex 正在生成候选产物，完成后刷新本页或进入执行记录。</span>
              ) : task.status !== "done" ? (
                <form action={runOpcTaskAction}>
                  <input type="hidden" name="workspaceId" value={workspaceId} />
                  <input type="hidden" name="taskId" value={task.id} />
                  <PendingSubmitButton
                    pendingChildren="Codex 正在生成候选产物…"
                    pendingHint="正在读取任务说明和相关资料；完成后会自动跳到 05 执行记录，不会直接改任务。"
                  >
                    生成候选产物草稿
                  </PendingSubmitButton>
                </form>
              ) : null}
            </div>
          </div>
        </details>
      )}
    </article>
  );
}

function EmptyState({ children }) {
  return <p className="empty-state">{children}</p>;
}

function NewTaskDialog({
  activeProjects,
  defaultProjectId,
  initialKind,
  initialSummary,
  initialTitle,
  initiallyOpen = false,
  label = "+ 新建任务",
  workspaceId,
  members = []
}) {
  return (
    <FormDialog label={label} title="新建任务" initiallyOpen={initiallyOpen}>
      {activeProjects.length ? (
        <TaskEditorForm
          action={createOpcTaskAction}
          workspaceId={workspaceId}
          projects={activeProjects}
          defaultProjectId={defaultProjectId}
          initialTitle={initialTitle}
          initialSummary={initialSummary}
          initialKind={initialKind}
          suggestAction={suggestOpcTaskStructureAction}
          members={members}
        />
      ) : <EmptyState>先新建或重新开启一个项目。</EmptyState>}
    </FormDialog>
  );
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(key) {
  return new Date(`${key}T12:00:00`);
}

function buildProjectTimeline(projects, tasks, dependencies = [], length = 30) {
  const todayDate = new Date();
  todayDate.setHours(12, 0, 0, 0);
  const startDate = new Date(todayDate);
  startDate.setDate(startDate.getDate() - 3);
  const days = Array.from({ length }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);
    return {
      key: dateKey(date),
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      isToday: dateKey(date) === dateKey(todayDate)
    };
  });
  const offset = (key) =>
    Math.round((dateFromKey(key).getTime() - startDate.getTime()) / 86400000);
  const clamp = (value) => Math.max(0, Math.min(days.length - 1, value));
  return {
    days,
    todayIndex: 3,
    rows: projects.map((project) => {
      const projectTasks = tasks.filter((task) => task.projectId === project.id);
      const done = projectTasks.filter((task) => task.status === "done").length;
      const start = clamp(offset(project.startDate || project.createdAt.slice(0, 10)));
      const end = project.deadline ? clamp(offset(project.deadline)) : days.length - 1;
      return {
        project,
        tasks: projectTasks,
        progress: projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0,
        start,
        end: Math.max(start, end),
        overdue: Boolean(
          project.deadline &&
            project.deadline < dateKey(todayDate) &&
            project.status !== "done"
        ),
        taskBars: projectTasks.flatMap((task) => {
          const taskStart = task.startDate || task.endDate || task.dueAt;
          const taskEnd = task.endDate || task.dueAt || task.startDate;
          if (!taskStart || !taskEnd) return [];
          return [{
            task,
            start: clamp(offset(taskStart)),
            end: clamp(offset(taskEnd)),
            progress: taskProgress(task).checklistTotal ? Math.round((taskProgress(task).checklistDone / taskProgress(task).checklistTotal) * 100) : task.status === "done" ? 100 : 0,
            conflicts: dependencies.filter((item) => item.conflict && (item.predecessorTaskId === task.id || item.successorTaskId === task.id))
          }];
        }),
        nodes: days.flatMap((day, column) => {
          const exactTasks = projectTasks.filter((task) => task.dueAt === day.key);
          const nodeTasks = day.isToday
            ? projectTasks.filter((task) => task.dueAt && task.dueAt <= day.key)
            : exactTasks;
          if (!day.isToday && !exactTasks.length) return [];
          return [{
            key: day.key,
            label: day.label,
            isToday: day.isToday,
            column,
            tasks: nodeTasks,
            overdue: nodeTasks.some((task) => task.dueAt < dateKey(todayDate) && task.status !== "done"),
            done: Boolean(nodeTasks.length && nodeTasks.every((task) => task.status === "done"))
          }];
        })
      };
    })
  };
}

export default async function HomePage({ searchParams }) {
  const params = await searchParams;
  const teamWorkspaceId = String(params?.team || "");
  const requestedView = String(params?.view || "today");
  const currentView = OPC_VIEWS.includes(requestedView) ? requestedView : "today";
  const requestedPerspective = String(params?.perspective || "mine");
  const backend = backendStatus();
  if (backend.enabled && !teamWorkspaceId) {
    const accessToken = (await cookies()).get("opc_access_token")?.value || "";
    if (!accessToken) redirect("/login");
    try { await getAuthenticatedUser(accessToken); } catch (error) {
      if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
      redirect("/login");
    }
    const rows = await listTeamWorkspaces(accessToken);
    const personal = rows.map(normalizeTeamWorkspace).find((item) => item?.kind === "personal");
    const target = personal || rows.map(normalizeTeamWorkspace)[0];
    if (target?.id) redirect(`/?team=${target.id}&view=${currentView}`);
    redirect("/settings/workspaces");
  }
  if (teamWorkspaceId) {
    try {
      assertTeamIds(teamWorkspaceId);
    } catch {
      notFound();
    }
    if (!backend.enabled) return <TeamWorkspaceUnavailable message={backend.message} />;
    const accessToken = (await cookies()).get("opc_access_token")?.value || "";
    try {
      const [snapshot, rows] = await Promise.all([
        readWorkspaceSnapshot(accessToken, teamWorkspaceId),
        listTeamWorkspaces(accessToken)
      ]);
      return <TeamWorkspace
        state={normalizeTeamSnapshot(snapshot)}
        currentView={currentView}
        requestedPerspective={requestedPerspective}
        notice={String(params?.notice || "")}
        teamWorkspaces={rows.map(normalizeTeamWorkspace).filter(Boolean)}
      />;
    } catch (error) {
      if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
      if (error?.status === 401) redirect("/login");
      return <TeamWorkspaceUnavailable message={error?.message || "团队 Workspace 暂时不可用"} />;
    }
  }
  const requestedWorkspaceId = String(params?.workspace || "");
  if (requestedWorkspaceId && !isSafeWorkspaceId(requestedWorkspaceId)) notFound();
  const workspaceId = requestedWorkspaceId;
  const focusTaskId = String(params?.task || "");
  const focusRunId = String(params?.run || "");
  const selectedProjectId = String(params?.project || "");
  const selectedContentId = String(params?.content || "");
  const notice = NOTICE_MESSAGES[params?.notice] || "";
  let workspaceBundle = null;
  if (workspaceId) {
    try {
      workspaceBundle = await getWorkspaceBundle(workspaceId);
    } catch {
      notFound();
    }
  }
  const dashboard = await getOpcDashboard(workspaceId);
  const { state, today, knowledge, content } = dashboard;
  const activeProjects = state.projects.filter((project) => ["active", "waiting"].includes(project.status));
  const closingProjects = state.projects.filter((project) => project.status === "closing");
  const doneProjects = state.projects.filter((project) => project.status === "done");
  const archivedProjects = state.projects.filter((project) => project.status === "archived");
  const dependencyAnalysis = analyzeTaskDependencies(state);
  const timeline = buildProjectTimeline(activeProjects, state.tasks, dependencyAnalysis, currentView === "today" ? 30 : 30);
  const scheduleSuggestions = dependencyAnalysis.filter((item) => item.suggestion);
  const todayKey = workspaceDateKey(new Date());
  const completedToday = state.tasks.filter((task) => task.status === "done" && (task.completedAt || "").slice(0, 10) === todayKey).length;
  const currentTaskCount = currentWorkTasks(state).length;
  const proposedRuns = state.runs.filter((run) => run.status === "proposed").length;
  const pendingIntakeItems = state.intakeDrafts.filter(
    (draft) => ["pending", "failed"].includes(draft.status)
  );
  const knowledgeReviewItems = knowledge.reviewItems || [];
  const knowledgeReviewCount = knowledgeReviewItems.length + pendingIntakeItems.length;
  const reviewQuestionCount = knowledgeReviewItems.filter(
    (item) => item.kind === "question"
  ).length;
  const reviewDocumentCount = knowledgeReviewItems.filter(
    (item) => item.kind === "document"
  ).length;
  const documentReviewItems = knowledgeReviewItems.filter((item) => item.kind === "document");
  const documentGroupCounts = {
    review: documentReviewItems.filter((item) => documentReviewGroup(item) === "review").length,
    draft: documentReviewItems.filter((item) => documentReviewGroup(item) === "draft").length,
    gaps: documentReviewItems.filter((item) => documentReviewGroup(item) === "gaps").length
  };
  const documentGroup = ["review", "draft", "gaps"].includes(params?.doc)
    ? params.doc
    : "review";
  const workspaceReviewCount = knowledgeReviewItems.filter((item) => item.kind === "workspace").length;
  const intakeReviewCount = pendingIntakeItems.length + workspaceReviewCount;
  const reviewKind = ["questions", "documents", "intakes"].includes(params?.review)
    ? params.review
    : reviewQuestionCount
      ? "questions"
      : reviewDocumentCount
        ? "documents"
        : "intakes";
  const knowledgeMode = params?.review
    ? "review"
    : params?.knowledge === "organize"
      ? "organize"
      : params?.knowledge === "distill"
        ? "distill"
        : "overview";
  const pendingProposalCount = state.distillationBatches.reduce(
    (total, batch) => total + (batch.status === "ready" ? batch.proposals.filter((proposal) => proposal.decision === "pending").length : 0),
    0
  );
  const activeBatch = state.distillationBatches.find((batch) => batch.id === params?.batch)
    || state.distillationBatches.find((batch) => ["ready", "failed"].includes(batch.status));
  const lockedDistillationSources = new Set(state.distillationBatches.filter((batch) => ["running", "ready"].includes(batch.status)).flatMap((batch) => batch.sourcePaths || []));
  const availablePendingIntakes = knowledge.pendingIntakes.filter((item) => !lockedDistillationSources.has(item.relativePath));
  const visibleReviewItems = knowledgeReviewItems.filter((item) =>
    reviewKind === "questions"
      ? item.kind === "question"
      : reviewKind === "documents"
        ? item.kind === "document" && documentReviewGroup(item) === documentGroup
        : item.kind === "workspace"
  );
  const coverage = workspaceBundle ? calculateOnboardingCoverage(workspaceBundle) : null;
  const focusTask = state.tasks.find((task) => task.id === focusTaskId);
  const requestedProject = state.projects.find((project) => project.id === selectedProjectId)
    || state.projects.find((project) => project.id === focusTask?.projectId);
  const inferredScope = requestedProject?.status === "closing"
    ? "closing"
    : requestedProject?.status === "done"
      ? "done"
      : requestedProject?.status === "archived"
        ? "archived"
        : "active";
  const projectScope = ["active", "closing", "done", "archived"].includes(params?.scope)
    ? params.scope
    : inferredScope;
  const scopedProjects = {
    active: activeProjects,
    closing: closingProjects,
    done: doneProjects,
    archived: archivedProjects
  }[projectScope];
  const selectedProject = scopedProjects.find((project) => project.id === requestedProject?.id)
    || scopedProjects[0];
  const visibleProjects = selectedProject ? [selectedProject] : [];
  const defaultProjectId = activeProjects.find((project) => project.id === requestedProject?.id)?.id
    || activeProjects[0]?.id
    || "";
  const selectedContent = content.items.find((item) => item.id === selectedContentId);
  const newTaskKind =
    params?.kind === "content" || selectedContent?.stage === "draft" ? "content" : "general";
  const newTaskTitle = selectedContent
    ? `${selectedContent.title}：${selectedContent.nextAction}`
    : "";
  const newTaskSummary = selectedContent
    ? `${selectedContent.nextAction}。完成后回到内容页核对状态。`
    : "";
  const todayFocusTasks = [...today.overdue, ...today.dueToday, ...today.recommended].slice(0, 5);
  const firstProposedRun = state.runs.find((run) => run.status === "proposed");
  const taskHref = (task) => task
    ? `${opcHref(workspaceId, "projects", { task: task.id })}#task-${task.id}`
    : opcHref(workspaceId, "projects");
  const todayLabel = new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(new Date());
  const monthCalendar = buildMonthCalendar([
    ...activeProjects.map((project) => ({
      id: project.id,
      kind: "project",
      status: project.status,
      title: project.name,
      startDate: project.startDate || project.createdAt?.slice(0, 10),
      endDate: project.deadline || project.startDate,
      href: opcHref(workspaceId, "projects", { project: project.id })
    })),
    ...state.tasks.filter((task) => activeProjects.some((project) => project.id === task.projectId)).map((task) => ({
      id: task.id,
      kind: "task",
      status: task.status,
      title: task.title,
      startDate: task.startDate || task.endDate || task.dueAt,
      endDate: task.endDate || task.dueAt || task.startDate,
      href: `${opcHref(workspaceId, "projects", { task: task.id })}#task-${task.id}`
    }))
  ], new Date(), 2);
  const unreadNotifications = state.notifications.filter((item) => !item.readAt);
  const workspaceToolNotifications = unreadNotifications.map((item) => ({
    ...item,
    href: item.targetType === "project"
      ? opcHref(workspaceId, "projects", { project: item.targetId })
      : item.targetType === "task"
        ? `${opcHref(workspaceId, "projects", { task: item.targetId })}#task-${item.targetId}`
        : opcHref(workspaceId, "runs", { run: item.targetId })
  }));
  const searchItems = [
    ...state.projects.map((item) => ({ id: item.id, type: "项目", title: item.name, subtitle: item.currentStage, href: opcHref(workspaceId, "projects", { project: item.id }) })),
    ...state.tasks.map((item) => ({ id: item.id, type: "任务", title: item.title, subtitle: item.summary, href: `${opcHref(workspaceId, "projects", { task: item.id })}#task-${item.id}` })),
    ...knowledge.documents.filter((item) => item.safeForTaskContext).map((item) => ({ id: item.id || item.relativePath, type: "知识", title: item.title, subtitle: item.moduleLabel || item.module, href: opcHref(workspaceId, "knowledge") })),
    ...state.runs.map((item) => ({ id: item.id, type: "Codex", title: state.tasks.find((task) => task.id === item.taskId)?.title || "执行记录", subtitle: item.summary || item.status, href: `${opcHref(workspaceId, "runs", { run: item.id })}#run-${item.id}` }))
  ];
  const workspaceToolsProps = {
    items: searchItems,
    notifications: workspaceToolNotifications,
    workspaceId,
    markReadAction: markOpcNotificationsReadAction,
    view: currentView,
    showNewMenu: false
  };
  const greetingName = String(workspaceBundle?.workspace?.name || state.workspace?.name || "Vanya")
    .replace(/\s*(OPC|工作台).*$/i, "") || "Vanya";
  const personalState = { ...state, userId: state.members[0]?.id || "vanya" };
  const employeeInsights = buildEmployeeInsights(personalState);
  const workbench = buildWorkbenchView(personalState, {
    focusTasks: todayFocusTasks,
    aiInsights: employeeInsights,
    knowledgeCount: knowledge.documents.length,
    proposedRunCount: proposedRuns
  });
  const dailyReview = buildDailyReview(personalState);
  const weeklyReview = buildWeeklyReview(personalState);

  return (
    <main className="page-shell workspace-app">
      <TopNav
        currentPath="/"
        currentView={currentView}
        knowledgeReviewCount={knowledgeReviewCount}
        workspaceId={workspaceId}
        perspective="mine"
        setupMissingCount={coverage?.percent < 80 ? coverage.missingCount : 0}
        sidebar
      />
      <div className="shell workspace-shell" id="main-content">
        {notice ? <p className="action-feedback" role="status">{notice}</p> : null}
        <section className="scope-banner personal"><div><strong>本地个人范围</strong><span>项目、任务、评论和私人知识保存在当前本机 JSON，不会自动同步或发布到团队 Workspace。</span></div><span className="role-chip">个人工作台</span></section>
        <section className="opc-hero" hidden={currentView !== "today"}>
          <div className="dashboard-hero-main workspace-page-heading">
            <div className="dashboard-intro">
              <div className="eyebrow">我的工作</div>
              <h1>你好，{greetingName}</h1>
              <p>{todayLabel} · 今日完成 {completedToday} 项 · 当前待推进 {currentTaskCount} 项</p>
            </div>
            <WorkspaceTools {...workspaceToolsProps}>
              <NewTaskDialog
                activeProjects={activeProjects}
                defaultProjectId={defaultProjectId}
                initialKind="general"
                initialSummary=""
                initialTitle=""
                label="＋ 新建任务"
                workspaceId={workspaceId}
                members={state.members}
              />
            </WorkspaceTools>
          </div>
        </section>

        <section
          id="today"
          className="workspace-section"
          hidden={currentView !== "today"}
        >
          <div className="dashboard-execution-grid">
            <section className="card dashboard-focus-panel">
              <div className="dashboard-panel-heading">
                <div><span className="panel-index">今</span><h2>最重要的 3 件事</h2></div>
                <span>{workbench.top.length}/3</span>
              </div>
              {workbench.top.length ? (
                <div className="task-stack dashboard-focus-list">
                  {workbench.top.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      project={projectFor(task, state.projects)}
                      compact
                      workspaceId={workspaceId}
                    />
                  ))}
                  {workbench.accountable.length > workbench.top.length ? (
                    <Link className="dashboard-more-link" href={opcHref(workspaceId, "projects", { scope: "active" })}>还有 {workbench.accountable.length - workbench.top.length} 项待推进 →</Link>
                  ) : null}
                </div>
              ) : (
                <div className="dashboard-clear-state">
                  <span aria-hidden="true">✓</span>
                  <div><strong>今天已清空</strong><small>没有逾期、今天到期或系统建议任务。</small></div>
                  <Link className="button ghost" href={opcHref(workspaceId, "projects", { create: "task" })}>安排任务</Link>
                </div>
              )}
            </section>

            <aside className="card dashboard-attention-panel">
              <div className="dashboard-panel-heading"><div><span className="panel-index">!</span><h2>需要留意</h2></div></div>
              <nav className="dashboard-attention-list" aria-label="需要留意的事项">
                <Link className={today.overdue.length ? "is-alert" : ""} href={taskHref(today.overdue[0])}>
                  <span className="attention-dot" aria-hidden="true" /><span><strong>逾期任务</strong><small>需要重新安排或完成</small></span><b>{today.overdue.length}</b>
                </Link>
                <Link className={today.waiting.length ? "is-waiting" : ""} href={taskHref(today.waiting[0])}>
                  <span className="attention-dot" aria-hidden="true" /><span><strong>等待中</strong><small>检查阻塞是否已经解除</small></span><b>{today.waiting.length}</b>
                </Link>
                <Link className={closingProjects.length ? "is-closing" : ""} href={opcHref(workspaceId, "projects", { scope: "closing" })}>
                  <span className="attention-dot" aria-hidden="true" /><span><strong>项目待收尾</strong><small>补复盘后进入完成历史</small></span><b>{closingProjects.length}</b>
                </Link>
                <Link className={proposedRuns ? "is-review" : ""} href={firstProposedRun ? `${opcHref(workspaceId, "runs", { run: firstProposedRun.id })}#run-${firstProposedRun.id}` : opcHref(workspaceId, "runs")}>
                  <span className="attention-dot" aria-hidden="true" /><span><strong>Codex 待验收</strong><small>候选产物需要你的判断</small></span><b>{proposedRuns}</b>
                </Link>
              </nav>
            </aside>
          </div>

          {workbench.aiSuggestion ? <section className="workbench-ai-strip"><span>AI 建议</span><div><strong>{workbench.aiSuggestion.content}</strong><small>依据：{workbench.aiSuggestion.why}</small></div><em>{workbench.aiSuggestion.action}</em></section> : null}

          <section className="work-pools" aria-label="工作关系">
            {[
              ["我主责", workbench.accountable.length, "需要我对结果负责"],
              ["我协作", workbench.collaborating.length, "我参与但不主责"],
              ["等我处理", workbench.waitingOnMe.length, "别人正在等我的动作"],
              ["我等待别人", workbench.waitingForOthers.length, "需要主动推进依赖"]
            ].map(([label, count, hint]) => <div key={label}><span>{label}</span><strong>{count}</strong><small>{hint}</small></div>)}
          </section>

          <div className="today-context-grid">
            <section className="card dashboard-panel">
              <div className="dashboard-panel-heading">
                <div><span className="panel-index">02</span><h3>项目进展</h3></div>
                <Link href={opcHref(workspaceId, "projects")}>查看全部项目 →</Link>
              </div>
              <div className="dashboard-project-list">
                {activeProjects.length ? activeProjects.slice(0, 4).map((project) => {
                  const projectTasks = state.tasks.filter((task) => task.projectId === project.id);
                  const done = projectTasks.filter((task) => task.status === "done").length;
                  const progress = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;
                  return (
                    <Link className="dashboard-project-row" href={opcHref(workspaceId, "projects", { project: project.id })} key={project.id}>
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
              <div className="dashboard-panel-heading"><div><span className="panel-index">协</span><h3>异常与等待</h3></div><Link href={opcHref(workspaceId, "review")}>进入复盘 →</Link></div>
              <nav className="dashboard-attention-list" aria-label="异常与等待">
                <Link className={workbench.exceptions.overdue.length ? "is-alert" : ""} href={taskHref(workbench.exceptions.overdue[0])}><span className="attention-dot" /><span><strong>逾期任务</strong><small>重新安排或完成</small></span><b>{workbench.exceptions.overdue.length}</b></Link>
                <Link className={workbench.exceptions.blocked.length ? "is-waiting" : ""} href={taskHref(workbench.exceptions.blocked[0])}><span className="attention-dot" /><span><strong>阻塞与等待</strong><small>确认依赖是否解除</small></span><b>{workbench.exceptions.blocked.length}</b></Link>
                <Link className={proposedRuns ? "is-review" : ""} href={opcHref(workspaceId, "runs")}><span className="attention-dot" /><span><strong>候选产物待验收</strong><small>人工确认后才算结果</small></span><b>{proposedRuns}</b></Link>
              </nav>
            </section>
          </div>
        </section>

        <section
          id="projects"
          className="workspace-section"
          hidden={currentView !== "projects"}
        >
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">02 · Projects</div>
              <h2>项目推进</h2>
              <p className="section-note">目标、阶段、下一动作与验收统一在这里</p>
            </div>
            <WorkspaceTools {...workspaceToolsProps}>
              <FormDialog label="+ 新建项目" title="新建项目" secondary initiallyOpen={params?.create === "project"}>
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
                    <label className="field-label">负责人<select name="ownerId" defaultValue=""><option value="">暂不指定</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
                    <div className="grid-2 compact-grid"><label className="field-label">开始日期<input name="startDate" type="date" /></label><label className="field-label">截止日期<input name="deadline" type="date" /></label></div>
                    <button className="button" type="submit">
                      创建项目
                    </button>
                  </form>
                </FormDialog>
              <NewTaskDialog
                activeProjects={activeProjects}
                defaultProjectId={defaultProjectId}
                initialKind={newTaskKind}
                initialSummary={newTaskSummary}
                initialTitle={newTaskTitle}
                initiallyOpen={params?.create === "task"}
                workspaceId={workspaceId}
                members={state.members}
              />
            </WorkspaceTools>
          </div>

          <DashboardPlanningBoard monthCalendar={monthCalendar} timeline={timeline} taskStatusLabels={TASK_STATUS_LABELS} workspaceId={workspaceId} projectsHref={opcHref(workspaceId, "projects")} />
          {scheduleSuggestions.length ? (
            <details className="card schedule-suggestions">
              <summary><span><strong>{scheduleSuggestions.length} 条排期顺延建议</strong><small>日期变化后只预览，不会自动修改真实排期。</small></span><span>查看并确认</span></summary>
              <form action={applyOpcDependencySuggestionsAction}>
                <input type="hidden" name="workspaceId" value={workspaceId} />
                {scheduleSuggestions.map((item) => <label key={item.id}><input type="checkbox" name="taskId" value={item.suggestion.taskId} /><span>{state.tasks.find((task) => task.id === item.suggestion.taskId)?.title}：建议{item.suggestion.edge === "start" ? "开始" : "结束"}不早于 {item.suggestion.date}</span></label>)}
                <button className="button" type="submit">应用选中的顺延</button>
              </form>
            </details>
          ) : null}

          <nav className="project-scope-tabs" aria-label="项目分层">
            {[
              ["active", "进行中", activeProjects.length],
              ["closing", "待收尾", closingProjects.length],
              ["done", "已完成", doneProjects.length],
              ["archived", "已归档", archivedProjects.length]
            ].map(([scope, label, count]) => (
              <Link key={scope} className={projectScope === scope ? "active" : ""} href={opcHref(workspaceId, "projects", { scope })}>
                <span>{label}</span><strong>{count}</strong>
              </Link>
            ))}
          </nav>

          {scopedProjects.length ? (
            <nav className="project-tabs" aria-label="切换项目">
              {scopedProjects.map((project) => {
                const taskCount = state.tasks.filter((task) => task.projectId === project.id).length;
                const active = project.id === selectedProject?.id;
                return (
                  <Link
                    key={project.id}
                    className={`project-tab${active ? " active" : ""}`}
                    href={opcHref(workspaceId, "projects", { scope: projectScope, project: project.id })}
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
              {visibleProjects.map((project) => {
                const projectTasks = state.tasks.filter(
                  (task) => task.projectId === project.id
                );
                const done = projectTasks.filter((task) => task.status === "done").length;
                const progress = projectTasks.length
                  ? Math.round((done / projectTasks.length) * 100)
                  : 0;
                const retrospectiveDraft = state.intakeDrafts.find((draft) => draft.kind === "project_retrospective" && draft.projectId === project.id);
                const projectCard = (
                  <article className="card project-card" key={project.id}>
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
                      href={opcHref(workspaceId, "projects", { create: "task", project: project.id })}
                    >
                      把下一步拆成任务
                    </Link> : null}
                    {["active", "waiting"].includes(project.status) ? (
                      <FormDialog label="编辑项目" title={`编辑项目：${project.name}`} secondary>
                        <form action={updateOpcProjectAction} className="stack-form">
                          <input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="status" value={project.status} />
                          <label className="field-label">项目名称<input name="name" defaultValue={project.name} required /></label>
                          <label className="field-label">目标结果<textarea name="goal" rows={3} defaultValue={project.goal} required /></label>
                          <div className="grid-2 compact-grid"><label className="field-label">业务类型<select name="workflow" defaultValue={project.workflow}>{Object.entries(WORKFLOW_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="field-label">负责人<select name="ownerId" defaultValue={project.ownerId || ""}><option value="">暂不指定</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label></div>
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
                            <Link className="button ghost" href={opcHref("", "knowledge", retrospectiveDraft.status === "promoted" ? { knowledge: "organize" } : { review: "intakes" })}>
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
                        projectTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            project={project}
                            focusTaskId={focusTaskId}
                            workspaceId={workspaceId}
                            latestRun={state.runs.find((run) => run.taskId === task.id)}
                            members={state.members}
                            projectTasks={state.tasks.filter((item) => activeProjects.some((activeProject) => activeProject.id === item.projectId))}
                            dependencies={dependencyAnalysis.filter((item) => item.predecessorTaskId === task.id || item.successorTaskId === task.id)}
                            comments={state.comments.filter((item) => item.targetType === "task" && item.targetId === task.id)}
                          />
                        ))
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
              {!visibleProjects.length ? <EmptyState>这个分层当前没有项目。</EmptyState> : null}
            </div>
          </div>
        </section>

        <section id="review" className="workspace-section" hidden={currentView !== "review"}>
          <div className="section-heading workspace-page-heading"><div><div className="eyebrow">复盘</div><h2>从结果和事件回看工作</h2><p className="section-note">草稿来自真实工作记录，不自动修改任务、项目或知识。</p></div></div>
          <div className="review-grid"><section className="review-sheet"><header><span>今日</span><h3>{dailyReview.date}</h3><small>{dailyReview.evidence.length} 条依据</small></header><p>{dailyReview.summary}</p>{dailyReview.blockers.length ? <p><strong>阻塞：</strong>{dailyReview.blockers.join("；")}</p> : null}{dailyReview.nextActions.length ? <p><strong>下一步：</strong>{dailyReview.nextActions.join("；")}</p> : null}<ul>{dailyReview.evidence.slice(0, 8).map((item) => <li key={item.ref}>{item.text}</li>)}</ul></section><section className="review-sheet"><header><span>本周</span><h3>{weeklyReview.range}</h3><small>{weeklyReview.evidenceCount} 条事件</small></header><p>{weeklyReview.summary}</p>{weeklyReview.completed.length ? <p><strong>完成：</strong>{weeklyReview.completed.join("、")}</p> : null}{weeklyReview.recurringBlockers.length ? <p><strong>反复阻塞：</strong>{weeklyReview.recurringBlockers.join("、")}</p> : null}</section></div>
        </section>

        <section id="ai" className="workspace-section" hidden={currentView !== "ai"}>
          <div className="section-heading workspace-page-heading"><div><div className="eyebrow">AI 助手</div><h2>基于真实工作给建议</h2><p className="section-note">观察、解释、建议；所有业务状态仍由人确认。</p></div></div>
          <div className="ai-workspace-grid"><section className="ai-primary-panel"><span>当前建议</span>{employeeInsights.map((insight) => <article key={`${insight.type}-${insight.content}`}><h3>{insight.content}</h3><p>{insight.why}</p><strong>{insight.action}</strong></article>)}</section><aside className="ai-context-panel"><h3>可用上下文</h3><Link href={opcHref(workspaceId, "knowledge")}>知识库 <b>{knowledge.documents.length}</b></Link><Link href={opcHref(workspaceId, "runs")}>执行记录 <b>{state.runs.length}</b></Link><Link href={opcHref(workspaceId, "review")}>工作复盘 <b>{dailyReview.evidence.length}</b></Link></aside></div>
        </section>

        <section
          id="content"
          className="workspace-section"
          hidden={currentView !== "content"}
        >
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">03 · Content Loop</div>
              <h2>内容运营闭环</h2>
              <p className="section-note">rubric {content.rubricVersion} · 校准样本 {content.calibrationSamples}</p>
            </div>
            <WorkspaceTools {...workspaceToolsProps}>
              <Link className="button ghost" href={opcHref(workspaceId, "projects", { create: "task", kind: "content" })}>
                ＋ 新建内容任务
              </Link>
            </WorkspaceTools>
          </div>
          <div className="content-flow" aria-label="内容运营阶段">
            {["草稿", "已预测", "已拍摄", "已发布", "已复盘"].map((label, index) => (
              <div className="flow-step" key={label}>
                <span>{index + 1}</span>
                <strong>{label}</strong>
              </div>
            ))}
          </div>
          <div className="card section-card">
            {content.coldStart ? (
              <div className="empty-state">
                <p>当前内容目录还是冷启动。先创建一条内容任务，让 Codex 生成脚本并点击采用。</p>
                <Link className="button" href={opcHref(workspaceId, "projects", { create: "task", kind: "content" })}>
                  去创建内容任务
                </Link>
              </div>
            ) : (
              <div className="content-grid">
                {content.items.map((item) => (
                  <article className="content-item" key={item.id}>
                    <span className={`status-pill content-${item.stage}`}>
                      {item.stageLabel}
                    </span>
                    <h3>{item.title}</h3>
                    <p>{item.nextAction}</p>
                    <p className="path-line">
                      {item.scriptPath || item.predictionPath || item.videoDir}
                    </p>
                    <Link
                      className="button ghost"
                      href={opcHref(workspaceId, "projects", {
                        create: "task",
                        content: item.id,
                        kind: item.stage === "draft" ? "content" : "general"
                      })}
                    >
                      把这一步加入项目
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section
          id="knowledge"
          className="workspace-section"
          hidden={currentView !== "knowledge"}
        >
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">04 · Knowledge & AI</div>
              <h2>知识与 AI</h2>
              <p className="section-note">
                {knowledge.available
                  ? `${knowledgeReviewCount} 条待处理 · ${knowledge.pendingCount} 份原始材料待整理`
                  : "知识库当前不可用"}
              </p>
            </div>
            <WorkspaceTools {...workspaceToolsProps}>
              {knowledgeMode !== "overview" ? <Link className="back-link" href={opcHref(workspaceId, "knowledge")}>← 返回知识总览</Link> : null}
              <Link className="button" href={workspaceId ? `/chat/${workspaceId}` : opcHref("", "knowledge", { knowledge: "distill" })}>＋ 知识补充</Link>
            </WorkspaceTools>
          </div>

          {knowledge.available && knowledgeMode === "overview" ? (
            <section className="knowledge-overview">
              <div className="knowledge-action-grid">
                <article className="card knowledge-action-card">
                  <span>待提交</span><strong>{pendingIntakeItems.length}</strong><p>仍在 OPC 内，尚未进入知识库。</p>
                </article>
                <article className="card knowledge-action-card">
                  <span>待蒸馏</span><strong>{knowledge.pendingCount}</strong><p>已进入真实待整理目录。</p>
                </article>
                <article className="card knowledge-action-card">
                  <span>待确认提案</span><strong>{pendingProposalCount}</strong><p>Codex 已整理，等待你的决定。</p>
                </article>
                <article className="card knowledge-action-card priority">
                  <span>当前优先补充</span><strong>{knowledge.moduleCounts.slice().sort((a, b) => a.count - b.count)[0]?.label || "暂无"}</strong><p>按现有正式文档数量识别。</p>
                </article>
              </div>
              <div className="card knowledge-primary-actions">
                <div><div className="eyebrow">下一步</div><h3>知识总览与行动提醒</h3><p className="muted">确认事实、补充真实素材，再手动启动一轮正式整理。</p></div>
                <div className="section-actions">
                  <Link className="button" href={opcHref(workspaceId, "knowledge", { review: "questions" })}>处理待确认</Link>
                  {workspaceId ? <Link className="button ghost" href={`/chat/${workspaceId}`}>继续蒸馏</Link> : <Link className="button ghost" href={opcHref("", "knowledge", { knowledge: "distill" })}>继续蒸馏</Link>}
                  {!workspaceId ? <Link className="button ghost" href={opcHref("", "knowledge", { knowledge: "organize" })}>开始本轮整理</Link> : null}
                </div>
              </div>
            </section>
          ) : null}

          {knowledge.available && knowledgeMode === "organize" && !workspaceId ? (
            <section className="card distillation-workspace">
              <div className="knowledge-review-heading">
                <div><div className="eyebrow">人工蒸馏整理</div><h3>从真实待整理目录生成提案</h3><p className="muted">先选素材；Codex 只生成预览，确认后才一次写入正式模块。</p></div>
                <Link className="button ghost" href={opcHref("", "knowledge")}>返回总览</Link>
              </div>
              {activeBatch ? (
                <section className={`distillation-batch status-${activeBatch.status}`}>
                  <div className="subsection-heading"><h4>最近批次 · {activeBatch.id}</h4><span>{activeBatch.status === "ready" ? "待确认提案" : activeBatch.status === "failed" ? "生成失败" : activeBatch.status}</span></div>
                  {activeBatch.error ? <p className="notice notice-warning">{activeBatch.error}</p> : null}
                  {activeBatch.status === "ready" ? (
                    <form action={applyOpcDistillationBatchAction} className="proposal-list">
                      <input type="hidden" name="batchId" value={activeBatch.id} />
                      {activeBatch.proposals.map((proposal) => (
                        <article className="proposal-card" key={proposal.id}>
                          <input type="hidden" name="proposalId" value={proposal.id} />
                          <div className="review-item-meta"><span className="review-reason reason-document">{proposal.operation === "update" ? "更新" : "新建"}</span><span>证据 {proposal.evidenceLevel}</span></div>
                          <h4>{proposal.targetPath}</h4><p>{proposal.summary}</p><p className="path-line">来源：{proposal.sourcePath}</p>
                          <label className="field-label">本轮决定<select name="decision" defaultValue="apply"><option value="apply">应用到正式模块</option><option value="keep">保留待确认</option><option value="defer">暂不处理</option></select></label>
                          <label className="field-label">完整 Markdown 预览<textarea name="markdown" rows={14} defaultValue={proposal.markdown} /></label>
                          <label className="field-label">暂不处理原因（仅选择暂不处理时使用）<input name="reason" placeholder="例如：证据不足，等补充后再整理" /></label>
                        </article>
                      ))}
                      <PendingSubmitButton pendingChildren="正在原子写入并刷新…">应用本轮决定</PendingSubmitButton>
                    </form>
                  ) : null}
                </section>
              ) : null}
              <form action={startOpcDistillationBatchAction} className="intake-selector">
                <div className="subsection-heading"><h4>选择本轮素材</h4><span>{availablePendingIntakes.length} 份可选</span></div>
                {availablePendingIntakes.length ? availablePendingIntakes.map((item) => (
                  <label className="intake-select-row" key={item.relativePath}>
                    <input type="checkbox" name="sourcePath" value={item.relativePath} />
                    <span><strong>{item.title}</strong><small>{item.excerpt || item.relativePath}</small></span>
                  </label>
                )) : <EmptyState>{activeBatch?.status === "ready" ? "这些素材已经生成了上方提案，请先应用、保留或暂不处理。" : "真实待整理目录当前为空。"}</EmptyState>}
                {availablePendingIntakes.length ? <PendingSubmitButton pendingChildren="Codex 正在生成提案…">生成本轮整理提案</PendingSubmitButton> : null}
              </form>
            </section>
          ) : null}

          {knowledge.available && knowledgeMode === "distill" && !workspaceId ? (
            <section className="card knowledge-capture-panel">
              <div><div className="eyebrow">持续补充</div><h3>先记录真实判断，不直接改正式知识</h3><p className="muted">提交后进入“待提交”，你确认送入知识库后才成为“待蒸馏”。</p></div>
              <form action={createOpcIntakeAction} className="stack-form">
                <input name="title" placeholder="这条思考的标题" required />
                <select name="projectId" defaultValue=""><option value="">不绑定项目</option>{activeProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select>
                <textarea name="content" rows={7} placeholder="保留原始说法、适用场景和还不确定的地方。" required />
                <button className="button" type="submit">保存为待提交</button>
              </form>
            </section>
          ) : null}

          {knowledge.available && knowledgeMode === "review" ? (
            <section className="card knowledge-review">
              <div className="knowledge-review-heading">
                <div>
                  <div className="eyebrow">需要你判断</div>
                  <h3>待确认与待追问</h3>
                  <p className="muted">
                    先处理真实性、关键条款和证据缺口；确认后再写回唯一知识源。
                  </p>
                </div>
                {workspaceId ? (
                  <Link className="button" href={`/chat/${workspaceId}`}>补充知识</Link>
                ) : (
                  <Link className="button" href={opcHref("", "knowledge", { review: "questions" })}>处理待回答问题</Link>
                )}
              </div>

              <div className="knowledge-review-stats" aria-label="待处理知识统计">
                <Link className={reviewKind === "questions" ? "active" : ""} href={opcHref(workspaceId, "knowledge", { review: "questions" })}>
                  <strong>{reviewQuestionCount}</strong>
                  <span>待回答问题</span>
                </Link>
                <Link className={reviewKind === "documents" ? "active" : ""} href={opcHref(workspaceId, "knowledge", { review: "documents" })}>
                  <strong>{reviewDocumentCount}</strong>
                  <span>待复核文档</span>
                </Link>
                <Link className={reviewKind === "intakes" ? "active" : ""} href={opcHref(workspaceId, "knowledge", { review: "intakes" })}>
                  <strong>{intakeReviewCount}</strong>
                  <span>待整理判断</span>
                </Link>
              </div>

              {reviewKind === "documents" ? (
                <nav className="document-review-filters" aria-label="复核文档分类">
                  <Link className={documentGroup === "review" ? "active" : ""} href={opcHref(workspaceId, "knowledge", { review: "documents", doc: "review" })}>
                    <span>待复核</span><strong>{documentGroupCounts.review}</strong>
                  </Link>
                  <Link className={documentGroup === "draft" ? "active" : ""} href={opcHref(workspaceId, "knowledge", { review: "documents", doc: "draft" })}>
                    <span>草稿待确认</span><strong>{documentGroupCounts.draft}</strong>
                  </Link>
                  <Link className={documentGroup === "gaps" ? "active" : ""} href={opcHref(workspaceId, "knowledge", { review: "documents", doc: "gaps" })}>
                    <span>证据与缺口</span><strong>{documentGroupCounts.gaps}</strong>
                  </Link>
                </nav>
              ) : null}

              {reviewKind === "documents" && documentGroup === "draft" && !workspaceId && visibleReviewItems.length > 1 ? (
                <div className="knowledge-batch-bar">
                  <div><strong>{visibleReviewItems.length} 篇草稿待确认</strong><span>仅批量确认你判断为原文无误的文档</span></div>
                  <FormDialog label="批量复核" title="批量确认草稿文档" secondary>
                    <form action={confirmKnowledgeDocumentsAction} className="stack-form">
                      <p>下方默认勾选当前分栏全部文档；需要修改或仍有疑问的文档请先取消勾选，之后单独复核。</p>
                      <div className="batch-document-selector">
                        {visibleReviewItems.map((item) => (
                          <label key={item.id}>
                            <input type="checkbox" name="relativePath" value={item.relativePath} defaultChecked />
                            <span><strong>{item.title}</strong><small>{item.moduleLabel} · 证据 {item.evidenceLevel}</small></span>
                          </label>
                        ))}
                      </div>
                      <PendingSubmitButton pendingChildren="正在批量确认并刷新…">确认勾选文档</PendingSubmitButton>
                    </form>
                  </FormDialog>
                </div>
              ) : null}

              {reviewKind === "intakes" && !workspaceId && pendingIntakeItems.length > 1 ? (
                <div className="knowledge-batch-bar">
                  <div><strong>{pendingIntakeItems.length} 条待提交</strong><span>确认后进入知识库“待蒸馏”目录</span></div>
                  <FormDialog label={`批量处理 ${pendingIntakeItems.length} 条`} title="批量送入知识库待蒸馏区" secondary>
                    <form action={promoteAllOpcIntakesAction} className="stack-form">
                      {pendingIntakeItems.map((draft) => <input key={draft.id} type="hidden" name="intakeId" value={draft.id} />)}
                      <p>这些内容会写入唯一知识库的“待整理”区，保留草稿和低证据等级，不会自动变成已确认事实。</p>
                      <ul className="batch-preview-list">
                        {pendingIntakeItems.slice(0, 6).map((draft) => <li key={draft.id}>{draft.title}</li>)}
                        {pendingIntakeItems.length > 6 ? <li>还有 {pendingIntakeItems.length - 6} 条</li> : null}
                      </ul>
                      <PendingSubmitButton pendingChildren="正在批量写入…">全部送入待蒸馏区</PendingSubmitButton>
                    </form>
                  </FormDialog>
                </div>
              ) : null}

              {reviewKind === "intakes" && intakeReviewCount ? (
                <div className="knowledge-review-list">
                  {pendingIntakeItems.map((draft) => (
                    <article className="knowledge-review-item" key={draft.id}>
                      <div className="review-item-main">
                        <div className="review-item-meta">
                          <span className="review-reason reason-intake">{draft.status === "failed" ? "提交失败" : "待提交"}</span>
                          <span>工作台记录</span>
                        </div>
                        <h3>{draft.title}</h3>
                        <p>{draft.content}</p>
                      </div>
                      <div className="review-item-actions">
                        <form action={promoteOpcIntakeAction}>
                          <input type="hidden" name="workspaceId" value={workspaceId} />
                          <input type="hidden" name="intakeId" value={draft.id} />
                          <PendingSubmitButton className="button ghost" pendingChildren="正在写入并刷新…">
                            送入待蒸馏区
                          </PendingSubmitButton>
                        </form>
                        {draft.error ? (
                          <p className="notice notice-warning" role="alert">
                            上次写入失败：{/EPERM|EACCES|operation not permitted|permission denied/i.test(draft.error)
                              ? "当前 OPC 服务没有知识库写权限，请从正常本机终端启动后重试。"
                              : draft.error}
                          </p>
                        ) : null}
                      </div>
                    </article>
                  ))}
                  {visibleReviewItems.map((item) => (
                    <article className="knowledge-review-item" key={item.id}>
                      <div className="review-item-main">
                        <div className="review-item-meta"><span className="review-reason reason-intake">待确认</span><span>{item.moduleLabel}</span></div>
                        <h3>{item.title}</h3><p>{item.content}</p>
                      </div>
                      <FormDialog label="确认 / 修改" title={`确认：${item.title}`} secondary>
                        <form action={updateWorkspaceKnowledgeAction} className="stack-form">
                          <input type="hidden" name="workspaceId" value={workspaceId} />
                          <input type="hidden" name="itemId" value={item.id} />
                          <textarea name="content" rows={6} defaultValue={item.content} required />
                          <div className="dialog-actions">
                            <button className="button" name="decision" value="confirm" type="submit">确认并采用</button>
                            <button className="button ghost danger" name="decision" value="reject" type="submit">拒绝</button>
                          </div>
                        </form>
                      </FormDialog>
                    </article>
                  ))}
                </div>
              ) : visibleReviewItems.length ? (
                <div className="knowledge-review-list">
                  {visibleReviewItems.map((item) => (
                    <article className="knowledge-review-item" key={item.id}>
                      <div className="review-item-main">
                        <div className="review-item-meta">
                          <span
                            className={`review-reason reason-${item.kind}${item.kind === "document" ? ` reason-${documentReviewGroup(item)}` : ""}`}
                          >
                            {item.reason}
                          </span>
                          <span>{item.moduleLabel}</span>
                          {item.kind === "document" ? (
                            <span>证据 {item.evidenceLevel}</span>
                          ) : null}
                        </div>
                        <h3>{item.title}</h3>
                        <p>{item.nextAction}</p>
                        <details className="review-source">
                          <summary>查看本地来源</summary>
                          <p className="path-line">{item.relativePath}</p>
                        </details>
                      </div>
                      <FormDialog
                        label={item.kind === "question" ? "回答问题" : "复核文档"}
                        title={item.kind === "question" ? `回答：${item.title}` : `复核：${item.title}`}
                        secondary
                      >
                        {item.kind === "document" ? (
                          <section className="review-document-preview">
                            <div className="review-preview-heading">
                              <strong>待复核原文节选</strong>
                              <Link
                                href={`/knowledge/document?path=${encodeURIComponent(item.relativePath)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                查看完整文档 ↗
                              </Link>
                            </div>
                            <pre>{item.excerpt || "当前文档没有可展示的正文。"}</pre>
                            <p className="path-line">文件索引：{item.relativePath}</p>
                          </section>
                        ) : null}
                        <div className="review-dialog-guide">
                          <strong>{item.kind === "question" ? "这里需要补充你的真实答案" : "先判断原文是否需要修改"}</strong>
                          <p>
                            {item.kind === "question"
                              ? "直接写你真实想怎么说；还没想清楚也可以写“暂不确定”。提交后先进入待确认，不会立刻改知识库。"
                              : "确认无误会直接完成复核；填写修改意见则会先修改原文、校验并刷新知识库，再完成复核。"}
                          </p>
                        </div>
                        {item.kind === "document" ? (
                          <>
                            <form action={confirmKnowledgeDocumentAction} className="stack-form">
                              <input type="hidden" name="relativePath" value={item.relativePath} />
                              <input type="hidden" name="documentGroup" value={documentGroup} />
                              <PendingSubmitButton pendingChildren="正在更新原文并刷新…">
                                确认无误，完成复核
                              </PendingSubmitButton>
                            </form>
                            <div className="form-divider"><span>需要修改</span></div>
                          </>
                        ) : null}
                        {item.kind === "document" ? (
                          <form action={reviseKnowledgeDocumentAction} className="stack-form">
                            <input type="hidden" name="relativePath" value={item.relativePath} />
                            <input type="hidden" name="documentGroup" value={documentGroup} />
                            <label className="field-label">
                              需要修改什么
                              <textarea
                                name="instruction"
                                rows={6}
                                placeholder="例如：把“她负责项目”改成“他负责项目”；其余内容保持不变。"
                                required
                              />
                            </label>
                            <p className="field-hint">提交后直接修改原文并刷新知识库；无法明确定位时不会写回。</p>
                            <PendingSubmitButton pendingChildren="正在修改原文并校验…">
                              应用修改，完成复核
                            </PendingSubmitButton>
                          </form>
                        ) : (
                          <form action={createOpcIntakeAction} className="stack-form">
                            <input type="hidden" name="workspaceId" value={workspaceId} />
                            <input type="hidden" name="title" value={`回答：${item.title}`} />
                            <input type="hidden" name="source" value={`来源：${item.relativePath}\n待处理：${item.title}`} />
                            <input type="hidden" name="sourcePath" value={item.relativePath} />
                            <input type="hidden" name="kind" value="question_answer" />
                            <input type="hidden" name="returnReview" value="questions" />
                            <label className="field-label">
                              我的回答
                            <textarea
                              name="content"
                              rows={6}
                              placeholder="请直接填写你的答案"
                              required
                            />
                            </label>
                            <PendingSubmitButton pendingChildren="正在保存…">
                              提交回答，进入待确认
                            </PendingSubmitButton>
                          </form>
                        )}
                      </FormDialog>
                    </article>
                  ))}
                </div>
              ) : (
                reviewKind === "intakes" ? (
                  <section className="intake-empty-guide">
                    <div>
                      <div className="eyebrow">当前已清空</div>
                      <h3>没有等待整理的判断</h3>
                      <p>这里接收尚未归档的新回答和原始判断，不接收已经直接完成的文档复核。</p>
                    </div>
                    <ol>
                      <li><strong>待提交</strong><span>内容只保存在 OPC 工作台。</span></li>
                      <li><strong>待蒸馏</strong><span>{workspaceId ? "写入当前工作台的私有知识。" : "写入本地知识库的 10_原始素材收件箱/待整理。"}</span></li>
                      <li><strong>蒸馏后</strong><span>归档到正式模块，并刷新看板、缺口和投喂包。</span></li>
                    </ol>
                  </section>
                ) : <EmptyState>这个分类当前没有待处理内容。</EmptyState>
              )}
            </section>
          ) : !knowledge.available ? (
            <p className="notice notice-warning">知识库读取失败：{knowledge.error}</p>
          ) : null}

          {knowledge.available ? (
            <section className="knowledge-inventory" aria-label="知识模块统计">
              <div className="knowledge-inventory-heading">
                <h3>知识模块</h3>
                <span>{knowledge.documents.length} 份本地文档</span>
              </div>
              <div className="knowledge-grid">
                {knowledge.moduleCounts.map((item) => (
                  <article className="knowledge-card" key={item.module}>
                    <span>{item.count}</span>
                    <div>
                      <h3>{item.label}</h3>
                      <p>{item.module.slice(0, 2)}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {knowledgeMode === "review" ? <div className="card knowledge-actions">
            <section className="knowledge-action-copy">
              <h3>知识入口</h3>
              <p className="muted">
                {workspaceId ? "继续补充自己的知识，所有初稿仍需在这里确认。" : "查看原有知识快照，或先记录一条还没整理好的判断。"}
              </p>
              <p className="path-line">知识源：{workspaceId ? "当前 workspace 私有知识" : knowledge.root}</p>
            </section>
            <div className="section-actions">
              {workspaceId ? (
                <Link className="button ghost" href={`/chat/${workspaceId}`}>补充知识</Link>
              ) : (
                <Link className="button ghost" href={opcHref("", "knowledge", { review: "questions" })}>处理待回答问题</Link>
              )}
              {!workspaceId ? <FormDialog label="+ 记录待蒸馏判断" title="记录一条待蒸馏判断">
                <form action={createOpcIntakeAction} className="stack-form">
                  <input type="hidden" name="workspaceId" value={workspaceId} />
                  <input name="title" placeholder="这条思考的标题" required />
                  <select name="projectId" defaultValue="">
                    <option value="">不绑定项目</option>
                    {state.projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                  <textarea
                    name="content"
                    rows={5}
                    placeholder="先保留原始判断，不要求整理好。确认后才会进入知识库待整理区。"
                    required
                  />
                  <button className="button" type="submit">
                    放入待蒸馏箱
                  </button>
                </form>
              </FormDialog> : null}
            </div>
          </div> : null}

        </section>

        <section
          id="runs"
          className="workspace-section"
          hidden={currentView !== "runs"}
        >
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">05 · Runs & Review</div>
              <h2>执行记录与验收</h2>
              <p className="section-note">Codex 只提案，采用后才写回</p>
            </div>
            <WorkspaceTools {...workspaceToolsProps}>
              <Link className="button" href={opcHref(workspaceId, "projects", { create: "task" })}>＋ 新建任务</Link>
            </WorkspaceTools>
          </div>

          <div className="run-list">
            {state.runs.length ? (
              state.runs.map((run) => {
                const task = state.tasks.find((item) => item.id === run.taskId);
                return (
                  <article className="card run-card" id={`run-${run.id}`} key={run.id}>
                    <div className="task-card-head">
                      <div>
                        <span className={`status-pill status-${run.status}`}>
                          {run.status === "proposed"
                            ? "待验收"
                            : run.status === "accepted"
                              ? "已采用"
                              : run.status === "failed"
                                ? "失败"
                                : "运行中"}
                        </span>
                        <h3>{task?.title || "未知任务"}</h3>
                      </div>
                      <span className="date-chip">{run.createdAt.slice(0, 16)}</span>
                    </div>
                    {run.error ? (
                      <p className="notice notice-warning">{run.error}</p>
                    ) : (
                      <>
                        <p>{run.summary}</p>
                        {run.knowledgeGap ? (
                          <p className="notice notice-warning">
                            知识缺口：本次没有足够的本地证据，请先补充资料再把判断当成事实。
                          </p>
                        ) : null}
                        {run.inputRefs?.length ? (
                          <details>
                            <summary>本次读取的本地来源（{run.inputRefs.length}）</summary>
                            <ul className="source-list">
                              {run.inputRefs.map((source) => (
                                <li key={source}>{source}</li>
                              ))}
                            </ul>
                          </details>
                        ) : null}
                        {run.artifact ? (
                          <details open={run.status === "proposed" || run.id === focusRunId}>
                            <summary>候选产物</summary>
                            <pre className="code-block">{run.artifact.slice(0, 6000)}</pre>
                          </details>
                        ) : null}
                        {run.artifactPath ? (
                          <p className="path-line">已写入：{run.artifactPath}</p>
                        ) : null}
                        {run.status === "proposed" ? (
                          <form action={acceptOpcRunAction} className="toolbar">
                            <input type="hidden" name="workspaceId" value={workspaceId} />
                            <input type="hidden" name="runId" value={run.id} />
                            <PendingSubmitButton pendingChildren="正在写入产物…">
                              采用产物并进入复核
                            </PendingSubmitButton>
                          </form>
                        ) : null}
                      </>
                    )}
                  </article>
                );
              })
            ) : (
              <div className="card section-card">
                <EmptyState>
                  还没有执行记录。在任一任务上点击“Codex 帮我推进”，结果会先进入这里等待验收。
                </EmptyState>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

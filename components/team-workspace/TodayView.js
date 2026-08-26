import Link from "next/link";
import {
  confirmTeamReportPlanAction,
  createTeamTaskAction,
  generateTeamReportAction,
  saveRoutineDutyAction,
  saveTeamReportDraftAction,
  submitTeamReportAction,
} from "@/app/actions";
import {
  canEditTask,
  TaskEditDrawer,
} from "@/components/team-workspace/TaskEditDrawer";
import { MemberCheckboxPicker } from "@/components/team-workspace/MemberCheckboxPicker";
import {
  href,
  TASK_STATUS_LABELS,
} from "@/components/team-workspace/shared";
import { buildEmployeeInsights } from "@/lib/insights.mjs";
import {
  collaboratingTasksForMember,
  tasksForMember,
  tasksMemberIsWaitingFor,
  tasksPlannedForMember,
  tasksWaitingOnMember,
} from "@/lib/team-collaboration.mjs";
import { workspaceDateKey } from "@/lib/workspace-time.mjs";

function TodayTaskRow({
  state,
  task,
  compact = false,
}) {
  const project = state.projects.find((item) => item.id === task.projectId);
  const label =
    task.workType === "project"
      ? project?.departmentId
        ? "部门主线"
        : "公司主线"
      : task.workType === "routine"
        ? "日常"
        : "临时";
  const content = (
    <>
      <span className={`today-priority priority-${task.priority || "normal"}`} aria-label={`${task.priority || "normal"} 优先级`} />
      <div className="today-task-copy">
        <strong>{task.title}</strong>
        <small>{task.summary || project?.name || "待补充说明"}</small>
      </div>
      <span className="today-task-kind">{label}</span>
      <span className={`today-task-status status-${task.status}`}>
        {TASK_STATUS_LABELS[task.status] || task.status}
      </span>
      {!compact ? <time>{task.endDate ? `${task.endDate.slice(5)} 截止` : ""}</time> : null}
      <span className="today-task-more" aria-hidden="true">•••</span>
    </>
  );
  return canEditTask(state, task) ? (
    <Link
      className="today-task-row"
      href={href(state.workspaceId, "today", { task: task.id })}
      scroll={false}
    >
      {content}
    </Link>
  ) : (
    <article className="today-task-row readonly">{content}</article>
  );
}

function DailyPlanPanel({ state, report, policy, phaseLabel }) {
  const submitted = ["submitted", "late"].includes(report?.status);
  const awaitingPlanConfirmation =
    report?.workflowState?.phase === "awaiting_plan_confirmation";
  const candidates = report?.workflowState?.semantic_candidates || [];
  const activeProjects = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  return (
    <section className="daily-plan-panel" aria-labelledby="daily-plan-title">
      <header>
        <div>
          <span className={`status-pill status-${report?.status || "waiting"}`}>
            {submitted ? (report.status === "late" ? "迟交" : "已提交") : phaseLabel}
          </span>
          <h2 id="daily-plan-title">今天的完整工作计划</h2>
        </div>
        <small>网页与飞书共用同一份</small>
      </header>
      {!policy ? (
        <p className="empty-state">
          当前账号还没有分配工作协同规则，请联系系统管理员或业务 Boss。
        </p>
      ) : !report ? (
        <form action={generateTeamReportAction}>
          <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
          <input type="hidden" name="reportType" value="daily_plan" />
          <input type="hidden" name="returnView" value="today" />
          <p>先根据现有项目、日常职责和工作证据生成一份可编辑计划。</p>
          <button className="button" type="submit">开始今天的计划</button>
        </form>
      ) : awaitingPlanConfirmation ? (
        <form action={confirmTeamReportPlanAction} className="semantic-plan-confirmation">
          <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
          <input type="hidden" name="reportId" value={report.id} />
          <div className="semantic-plan-heading">
            <div>
              <strong>确认系统理解的今日任务</strong>
              <p>新任务确认前不会写入；项目不明确的事项必须先选择项目。</p>
            </div>
            <span>{candidates.length} 项</span>
          </div>
          <div className="semantic-candidate-list">
            {candidates.map((candidate, index) => (
              <fieldset className="semantic-candidate" key={`${candidate.title}-${index}`}>
                <legend>
                  {candidate.matchStatus === "existing_exact" ? "现有任务" : candidate.matchStatus === "ambiguous" ? "需要确认" : "新任务"}
                </legend>
                <input type="hidden" name="candidateTaskId" value={candidate.taskId || ""} />
                <input type="hidden" name="candidateEvidence" value={candidate.evidenceText || ""} />
                <label className="field-label">
                  任务标题
                  <input name="candidateTitle" defaultValue={candidate.title} required />
                </label>
                <label className="field-label">
                  任务说明
                  <input name="candidateSummary" defaultValue={candidate.summary || ""} />
                </label>
                <div className="semantic-candidate-fields">
                  <label className="field-label">
                    类型
                    <select name="candidateKind" defaultValue={candidate.kind || "adhoc"}>
                      <option value="project">主线</option>
                      <option value="routine">日常</option>
                      <option value="adhoc">临时</option>
                    </select>
                  </label>
                  <label className="field-label">
                    项目
                    <select name="candidateProjectId" defaultValue={candidate.projectId || ""}>
                      <option value="">不关联项目</option>
                      {activeProjects.map((project) => (
                        <option value={project.id} key={project.id}>{project.name}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {candidate.error ? <small className="candidate-warning">{candidate.error}</small> : null}
                {candidate.evidenceText ? <small>依据：{candidate.evidenceText}</small> : null}
              </fieldset>
            ))}
          </div>
          <button className="button" type="submit">确认今日计划并同步任务</button>
        </form>
      ) : submitted ? (
        <>
          <pre className="daily-plan-content">{report.content}</pre>
          <div className="daily-plan-meta">
            <span>提交来源：{report.workflowState?.submission_source === "feishu" ? "飞书" : "网页"}</span>
            <span>{report.submittedAt?.slice(0, 16).replace("T", " ")}</span>
          </div>
          <details className="daily-plan-revision">
            <summary>修订今日计划</summary>
            <form action={submitTeamReportAction} className="stack-form">
              <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
              <input type="hidden" name="reportId" value={report.id} />
              <input type="hidden" name="returnView" value="today" />
              <input type="hidden" name="mode" value="revision" />
              <textarea name="content" rows={8} defaultValue={report.content} required />
              <small>修订会保留上一版内容和来源，不会生成第二份日报。</small>
              <button className="button" type="submit">确认修订</button>
            </form>
          </details>
        </>
      ) : (
        <form className="stack-form" action={submitTeamReportAction}>
          <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
          <input type="hidden" name="reportId" value={report.id} />
          <input type="hidden" name="returnView" value="today" />
          <textarea name="content" rows={8} defaultValue={report.content} required />
          {report.workflowState?.ai_status === "unavailable" ? (
            <p className="notice notice-warning">
              AI 暂不可用，原文已经保存且没有修改任务。可改成 “[日常] …”“[临时] …” 或 “[公司主线:项目名] …” 后重新提交。
            </p>
          ) : null}
          <div className="dialog-actions">
            <button className="button ghost" formAction={saveTeamReportDraftAction} type="submit">
              保存草稿
            </button>
            <button className="button" type="submit">正式提交并同步任务</button>
          </div>
        </form>
      )}
    </section>
  );
}

export function TodayView({
  state,
  focusTaskId = "",
}) {
  const mine = tasksForMember(state);
  const waitingOnMe = tasksWaitingOnMember(state);
  const waitingForOthers = tasksMemberIsWaitingFor(state);
  const collaboratorPool = collaboratingTasksForMember(state);
  const waitingOnMeIds = new Set(waitingOnMe.map((task) => task.id));
  const collaborating = collaboratorPool.filter(
    (task) => !waitingOnMeIds.has(task.id),
  );
  const insights = buildEmployeeInsights(state);
  const today = workspaceDateKey(new Date());
  const overdue = mine.filter(
    (task) => task.status !== "done" && task.endDate && task.endDate < today,
  );
  const dueToday = mine.filter(
    (task) => task.status !== "done" && task.endDate === today,
  );
  const todayItems = tasksPlannedForMember(state, today);
  const routineTasks = mine.filter((task) => task.workType === "routine");
  const projectTasks = todayItems.filter((task) => task.workType === "project");
  const adhocTasks = todayItems.filter((task) => task.workType === "adhoc");
  const dailyReport = (state.workReports || []).find(
    (report) =>
      report.userId === state.userId &&
      report.reportType === "daily_plan" &&
      report.periodEnd === today,
  );
  const assignedPolicyIds = new Set(
    (state.reportPolicyMembers || [])
      .filter((item) => item.userId === state.userId)
      .map((item) => item.policyId),
  );
  const dailyPolicy = (state.reportPolicies || []).find(
    (item) =>
      item.reportType === "daily_plan" &&
      item.enabled &&
      assignedPolicyIds.has(item.id),
  );
  const reportPhase =
    dailyReport?.workflowState?.phase ||
    (dailyReport?.status === "draft"
      ? "draft_ready"
      : dailyReport?.status
        ? "submitted"
        : "not_started");
  const reportPhaseLabel =
    {
      not_started: "尚未开始",
      awaiting_feedback: "等待回顾",
      awaiting_progress_confirmation: "等待确认进度",
      awaiting_plan_confirmation: "等待确认任务",
      draft_ready: "草稿待提交",
      submitted: "已提交",
    }[reportPhase] || "尚未开始";
  const todayResults = (state.workResults || []).filter(
    (result) => (result.submittedAt || "").slice(0, 10) === today,
  );
  const uniqueTasks = (items) => [
    ...new Map(items.map((task) => [task.id, task])).values(),
  ];
  const focus = uniqueTasks([
    ...waitingOnMe,
    ...todayItems,
    ...overdue,
    ...dueToday,
  ])
    .sort(
      (a, b) =>
        (({ high: 0, normal: 1, low: 2 })[a.priority || "normal"] || 1) -
        ({ high: 0, normal: 1, low: 2 }[b.priority || "normal"] || 1),
    )
    .slice(0, 3);
  const blocked = uniqueTasks([
    ...waitingForOthers,
    ...mine.filter(
      (task) => task.status === "waiting" && !task.waitingOnUserId,
    ),
  ]);
  const focusIds = new Set(focus.map((task) => task.id));
  const remaining = uniqueTasks([...todayItems, ...routineTasks]).filter(
    (task) => !focusIds.has(task.id),
  );
  const remainingProject = remaining.filter((task) => task.workType === "project");
  const remainingRoutine = remaining.filter((task) => task.workType === "routine");
  const remainingAdhoc = remaining.filter((task) => task.workType === "adhoc");
  const displayedIds = new Set([...focus, ...remaining].map((task) => task.id));
  const attention = uniqueTasks([
    ...waitingOnMe,
    ...collaborating,
    ...blocked,
    ...overdue,
    ...dueToday,
  ]).filter((task) => !displayedIds.has(task.id));
  const activeProjects = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  const selectedTask = state.tasks.find((task) => task.id === focusTaskId);
  const submitted = ["submitted", "late"].includes(dailyReport?.status);
  const dateLabel = new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
    timeZone: "Asia/Shanghai",
  }).format(new Date());
  const Group = ({ label, tasks }) =>
    tasks.length ? (
      <section className="task-map-group">
        <header><strong>{label}</strong><span>{tasks.length}</span></header>
        {tasks.map((task) => (
          <TodayTaskRow
            state={state}
            task={task}
            compact
            key={task.id}
          />
        ))}
      </section>
    ) : null;
  return (
    <section className="workspace-section today-workspace">
      <header className="today-page-header">
        <div>
          <h1>我的工作</h1>
          <span>{dateLabel}</span>
        </div>
        <span className="scope-chip">我的范围</span>
      </header>

      <section className="today-plan-status" aria-label="今日计划状态">
        <strong>今日计划 · {submitted ? "已提交" : reportPhaseLabel}</strong>
        <span><b>{uniqueTasks([...todayItems, ...routineTasks]).length}</b> 项待推进</span>
        <span><b>{mine.filter((task) => task.status === "in_progress").length}</b> 项进行中</span>
        <span><b>{blocked.length}</b> 项等待</span>
        <span className={overdue.length ? "danger" : ""}><b>{overdue.length}</b> 项逾期</span>
        <a href="#today-plan-detail">{submitted ? "修订今日计划" : "完成今日计划"} →</a>
      </section>

      <details className="today-plan-detail" id="today-plan-detail" open={!submitted}>
        <summary>{submitted ? "查看或修订完整计划" : "今日计划还需要处理"}</summary>
        <DailyPlanPanel
          state={state}
          report={dailyReport}
          policy={dailyPolicy}
          phaseLabel={reportPhaseLabel}
        />
      </details>

      <div className="today-primary-grid">
        <section className="today-focus-surface">
          <header className="today-section-heading">
            <h2>今日最重要的 3 件事</h2>
            <span>{focus.length}/3</span>
          </header>
          <div className="today-task-list">
            {focus.length ? focus.map((task) => (
              <TodayTaskRow
                state={state}
                task={task}
                key={task.id}
              />
            )) : <p className="empty-state">今天还没有待推进任务。</p>}
          </div>
        </section>

        <aside className="today-quick-add">
          <header className="today-section-heading"><h2>快速记录</h2></header>
          <form action={createTeamTaskAction} className="stack-form">
            <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
            <input type="hidden" name="returnView" value="today" />
            <input type="hidden" name="plannedDate" value={today} />
            <input type="hidden" name="assigneeId" value={state.userId} />
            <textarea name="title" rows={2} placeholder="写下要推进的工作…" required />
            <div className="grid-2 compact-grid">
              <label className="field-label">分类
                <select name="workType" defaultValue="adhoc">
                  <option value="project">主线</option>
                  <option value="routine">日常</option>
                  <option value="adhoc">临时</option>
                </select>
              </label>
              <label className="field-label">项目
                <select name="projectId" defaultValue="">
                  <option value="">不关联</option>
                  {activeProjects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}
                </select>
              </label>
            </div>
            <MemberCheckboxPicker members={state.members} />
            <button className="button" type="submit">加入今天</button>
          </form>
          <details className="routine-duty-entry">
            <summary>这是每天都会做的固定职责？</summary>
            <form action={saveRoutineDutyAction} className="stack-form">
              <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
              <input type="hidden" name="returnView" value="today" />
              <input type="hidden" name="userId" value={state.userId} />
              <input name="title" placeholder="日常职责" required />
              <textarea name="summary" rows={2} placeholder="每天做到什么程度" />
              <button className="button ghost" type="submit">保存为持续职责</button>
            </form>
          </details>
        </aside>
      </div>

      <section className="today-task-map">
        <header className="today-section-heading task-map-heading">
          <h2>任务地图</h2>
          <div>
            <span className="active">全部 {remaining.length}</span>
            <span>主线 {remainingProject.length}</span>
            <span>日常 {remainingRoutine.length}</span>
            <span>临时 {remainingAdhoc.length}</span>
          </div>
        </header>
        {remaining.length ? (
          <>
            <Group label="公司 / 部门主线" tasks={remainingProject} />
            <Group label="持续日常职责" tasks={remainingRoutine} />
            <Group label="临时事项" tasks={remainingAdhoc} />
          </>
        ) : <p className="empty-state">Top 3 已覆盖今天的全部任务。</p>}
      </section>

      <section className="today-attention-strip">
        <h2>需要留意</h2>
        <div className="attention-item">
          <span>等待与协作</span>
          <strong>{attention[0]?.title || (blocked.length ? `${blocked.length} 项等待关系已进入 Top 3` : "当前没有新的等待事项")}</strong>
        </div>
        <div className="attention-item ai-evidence">
          <span>AI 证据建议</span>
          <strong>{insights[0]?.content || "今天暂无新的证据建议"}</strong>
          {insights[0] ? <small>{insights[0].action}</small> : null}
        </div>
      </section>

      <section className="today-result-strip">
        <div><h2>今日结果</h2><span>{todayResults.length} 条</span></div>
        {todayResults.length ? todayResults.slice(0, 3).map((result) => (
          <p key={result.id}><strong>{state.tasks.find((task) => task.id === result.workItemId)?.title || "日常事项"}</strong>{result.summary}</p>
        )) : <p className="empty-state">完成工作后，从任务抽屉提交一条可验证结果。</p>}
      </section>
      <TaskEditDrawer state={state} task={selectedTask} returnView="today" />
    </section>
  );
}

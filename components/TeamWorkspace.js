import Link from "next/link";
import {
  addTeamCommentAction,
  createTeamDecisionAction,
  createTeamMilestoneAction,
  createTeamProjectAction,
  createTeamProjectMemberAction,
  createTeamRiskAction,
  createTeamTaskAction,
  markTeamNotificationsReadAction,
  submitTeamWorkResultAction,
  updateTeamProjectOwnerAction,
  updateTeamMilestoneStatusAction,
  updateTeamRiskStatusAction,
  updateTeamTaskAction,
  generateTeamReportAction,
  saveTeamAISettingsAction,
  saveTeamReportPolicyAction,
  saveRoutineDutyAction,
  submitTeamReportAction,
  enableTeamDeliveryAction,
  createDeliveryCohortAction,
  createDeliveryGroupAction,
  createDeliveryLearnerAction,
  createDeliveryDayPlanAction,
  createDeliveryExceptionAction,
} from "@/app/actions";
import { FormDialog } from "@/components/FormDialog";
import { TopNav } from "@/components/TopNav";
import { WorkspaceTools } from "@/components/WorkspaceTools";
import { DashboardPlanningBoard } from "@/components/DashboardPlanningBoard";
import { buildMonthCalendar } from "@/lib/monthCalendar.mjs";
import { buildEmployeeInsights } from "@/lib/insights.mjs";
import { buildDailyReview, buildWeeklyReview } from "@/lib/review.mjs";
import {
  collaboratorIdsForTask,
  collaboratingTasksForMember,
  tasksForMember,
  tasksMemberIsWaitingFor,
  tasksPlannedForMember,
  tasksWaitingOnMember,
} from "@/lib/team-collaboration.mjs";
import { workspaceDateKey } from "@/lib/workspace-time.mjs";
import { configuredAIProviders } from "@/lib/ai-provider.mjs";

const ROLE_LABELS = { owner: "负责人", admin: "管理员", member: "成员" };
const TASK_STATUS_LABELS = {
  inbox: "收件箱",
  planned: "已计划",
  in_progress: "进行中",
  waiting: "等待中",
  review: "待验收",
  done: "已完成",
};
const NOTICES = {
  "team-project-created": "团队项目已创建。",
  "team-task-created": "团队任务已创建。",
  "team-project-updated": "项目负责人已更新。",
  "team-task-updated": "任务负责人和状态已更新。",
  "team-comment-created": "评论已发布，@成员已收到站内通知。",
  "notifications-read": "通知已标为已读。",
  "permission-denied": "当前角色无权执行这项操作，服务端已拒绝。",
  "login-required": "登录已过期，请重新登录。",
  "team-action-failed": "操作未完成，团队数据没有被伪装成已更新。",
  "report-draft-created": "报告草稿已生成，请确认或修改后提交。",
  "report-submitted": "报告已正式提交。",
  "report-policy-saved": "报告规则已保存。",
  "ai-settings-saved": "报告模型设置已保存。",
  "delivery-enabled": "项目交付模块已启用。",
  "delivery-updated": "交付数据已更新。",
};

function href(workspaceId, view, extra = {}) {
  return `/?${new URLSearchParams({ team: workspaceId, view, ...extra }).toString()}`;
}

function memberName(members, id) {
  return members.find((member) => member.id === id)?.name || "暂未指派";
}

function dateFromKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
  if (!match) return null;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function buildTimeline(projects, tasks, length = 30) {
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
      isToday: dateKey(date) === dateKey(todayDate),
    };
  });
  const offset = (key) =>
    Math.round((dateFromKey(key).getTime() - startDate.getTime()) / 86400000);
  const clamp = (value) => Math.max(0, Math.min(days.length - 1, value));
  return {
    days,
    todayIndex: 3,
    rows: projects.map((project) => {
      const projectTasks = tasks.filter(
        (task) => task.projectId === project.id,
      );
      const done = projectTasks.filter((task) => task.status === "done").length;
      const start = project.startDate ? clamp(offset(project.startDate)) : 0;
      const end = project.deadline
        ? clamp(offset(project.deadline))
        : days.length - 1;
      return {
        project,
        tasks: projectTasks,
        progress: projectTasks.length
          ? Math.round((done / projectTasks.length) * 100)
          : 0,
        start,
        end: Math.max(start, end),
        overdue: Boolean(
          project.deadline &&
            project.deadline < dateKey(todayDate) &&
            project.status !== "done",
        ),
        taskBars: projectTasks.flatMap((task) => {
          const taskStart = task.startDate || task.endDate;
          const taskEnd = task.endDate || task.startDate;
          if (!taskStart || !taskEnd) return [];
          const doneItems = (task.checklist || []).filter(
            (item) => item.done,
          ).length;
          return [
            {
              task,
              start: clamp(offset(taskStart)),
              end: clamp(offset(taskEnd)),
              progress: (task.checklist || []).length
                ? Math.round((doneItems / task.checklist.length) * 100)
                : task.status === "done"
                  ? 100
                  : 0,
              conflicts: [],
            },
          ];
        }),
        nodes: days
          .flatMap((day, column) => {
            const exact = projectTasks.filter(
              (task) => task.endDate === day.key || task.dueAt === day.key,
            );
            const nodeTasks = day.isToday
              ? projectTasks.filter((task) =>
                  task.endDate || task.dueAt
                    ? (task.dueAt || task.endDate) <= day.key
                    : false,
                )
              : exact;
            if (!day.isToday && !exact.length) return [];
            return [
              {
                key: day.key,
                label: day.label,
                isToday: day.isToday,
                tasks: nodeTasks.slice(0, 3),
                column,
              },
            ];
          })
          .filter(Boolean),
      };
    }),
  };
}

function ScopeBanner({ state }) {
  const isTeam = state.workspace.kind === "team";
  const canViewManagement =
    ["owner", "admin"].includes(state.role) ||
    state.managementScope?.businessRole === "boss" ||
    (state.managementScope?.directReportIds || []).length > 0;
  return (
    <section className={`scope-banner ${isTeam ? "team" : "personal"}`}>
      <div>
        <strong>{isTeam ? "团队共享范围" : "云端个人范围"}</strong>
        <span>
          {isTeam
            ? "这里的项目、任务和团队评论对当前 Workspace 成员可见；私人知识仍只对本人开放。"
            : "这里只展示你的账号数据，不会自动发布到团队 Workspace。"}
        </span>
      </div>
      <div className="scope-banner-actions">
        <span className="role-chip">
          我的角色 ·{" "}
          {state.managementScope?.businessRole === "boss"
            ? "业务 Boss"
            : ROLE_LABELS[state.role] || state.role}
        </span>
        {isTeam && canViewManagement ? (
          <Link
            className="button ghost"
            href={`/management/${state.workspaceId}`}
          >
            管理驾驶舱
          </Link>
        ) : null}
      </div>
    </section>
  );
}

function MemberPanel({ state }) {
  return (
    <section className="card team-member-panel">
      <div className="dashboard-panel-heading">
        <div>
          <span className="panel-index">◎</span>
          <h2>协作成员</h2>
        </div>
        <span>
          {state.members.length} 人 · {state.departments?.length || 0} 部门
        </span>
      </div>
      <div className="team-member-summary-list">
        {state.members.slice(0, 8).map((member) => (
          <span className="role-chip" key={member.id}>
            {member.name} · {member.positionTitle || ROLE_LABELS[member.role]}
          </span>
        ))}
      </div>
      <div className="dialog-actions">
        <Link
          className="button ghost"
          href={`/settings/members?team=${state.workspaceId}`}
        >
          {["owner", "admin"].includes(state.role)
            ? "管理成员与岗位"
            : "查看我的组织信息"}
        </Link>
      </div>
    </section>
  );
}

function CommentThread({ state, targetType, targetId, title }) {
  const comments = state.comments.filter(
    (item) => item.targetType === targetType && item.targetId === targetId,
  );
  return (
    <FormDialog
      label={`评论 ${comments.length || ""}`}
      title={`评论：${title}`}
      secondary
    >
      <div className="comment-list">
        {comments.length ? (
          comments.map((comment) => (
            <article key={comment.id}>
              <strong>{memberName(state.members, comment.authorId)}</strong>
              <p>{comment.body}</p>
              <time>{comment.createdAt?.slice(0, 16).replace("T", " ")}</time>
            </article>
          ))
        ) : (
          <p>还没有评论。</p>
        )}
      </div>
      <form action={addTeamCommentAction} className="stack-form">
        <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
        <input type="hidden" name="targetType" value={targetType} />
        <input type="hidden" name="targetId" value={targetId} />
        <textarea
          name="body"
          rows={3}
          placeholder={`写评论；输入 ${
            state.members
              .filter((member) => member.id !== state.userId)
              .slice(0, 3)
              .map((member) => `@${member.name}`)
              .join("、") || "@成员名"
          } 可提醒成员`}
          required
        />
        <button className="button" type="submit">
          发布评论
        </button>
      </form>
    </FormDialog>
  );
}

function TaskRow({ state, task, returnView = "projects" }) {
  const latestResult = state.workResults?.find(
    (result) => result.workItemId === task.id,
  );
  const collaboratorIds = collaboratorIdsForTask(state, task.id);
  const collaboratorNames =
    collaboratorIds
      .map((id) => memberName(state.members, id))
      .filter(Boolean)
      .join("、") || "无";
  const projectName =
    state.projects.find((item) => item.id === task.projectId)?.name ||
    "日常工作";
  return (
    <article className="team-task-row" id={`team-task-${task.id}`}>
      <div className="team-task-main">
        <span className={`status-pill status-${task.status}`}>
          {TASK_STATUS_LABELS[task.status] || task.status}
        </span>
        <div>
          <strong>{task.title}</strong>
          <p>{task.summary || "待补充任务说明"}</p>
          {task.blocker ? (
            <p className="team-task-blocker">阻塞：{task.blocker}</p>
          ) : null}
        </div>
        <time>{task.endDate || "未设日期"}</time>
      </div>
      <div className="task-collaboration-line">
        <span>来源：{memberName(state.members, task.createdBy) || "系统"}</span>
        <span>
          主责：{memberName(state.members, task.assigneeId) || "未指派"}
        </span>
        <span>协作：{collaboratorNames}</span>
        <span>
          等待：{memberName(state.members, task.waitingOnUserId) || "无"}
        </span>
        <span>所属：{projectName}</span>
      </div>
      <div className="team-task-controls">
        <form action={updateTeamTaskAction} className="inline-form">
          <input
            type="hidden"
            name="teamWorkspaceId"
            value={state.workspaceId}
          />
          <input type="hidden" name="taskId" value={task.id} />
          <input type="hidden" name="returnView" value={returnView} />
          <label>
            负责人
            <select name="assigneeId" defaultValue={task.assigneeId}>
              <option value="">暂不指派</option>
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            协作人
            <select
              name="collaboratorIds"
              multiple
              size={2}
              defaultValue={collaboratorIds}
            >
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            等待谁
            <select
              name="waitingOnUserId"
              defaultValue={task.waitingOnUserId || ""}
            >
              <option value="">无</option>
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            优先级
            <select name="priority" defaultValue={task.priority || "normal"}>
              <option value="high">高</option>
              <option value="normal">普通</option>
              <option value="low">低</option>
            </select>
          </label>
          <label>
            状态
            <select name="status" defaultValue={task.status}>
              {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            阻塞原因
            <input
              name="blocker"
              defaultValue={task.blocker || ""}
              placeholder="无阻塞可留空"
            />
          </label>
          <button className="button ghost" type="submit">
            保存
          </button>
        </form>
        <FormDialog
          label="提交工作结果"
          title={`提交结果：${task.title}`}
          secondary
        >
          <form action={submitTeamWorkResultAction} className="stack-form">
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <input type="hidden" name="taskId" value={task.id} />
            <input type="hidden" name="returnView" value={returnView} />
            <label className="field-label">
              这次做出了什么结果
              <textarea name="summary" rows={3} required />
            </label>
            <label className="field-label">
              遇到的问题
              <textarea name="issues" rows={2} />
            </label>
            <label className="field-label">
              下一步
              <textarea name="nextAction" rows={2} />
            </label>
            <button className="button" type="submit">
              提交
            </button>
          </form>
        </FormDialog>
        {latestResult ? (
          <p className="team-task-result">
            <strong>最新结果：</strong>
            {latestResult.summary}
          </p>
        ) : null}
        <CommentThread
          state={state}
          targetType="task"
          targetId={task.id}
          title={task.title}
        />
      </div>
    </article>
  );
}

function DeliveryModule({ state, project }) {
  const cohorts = (state.delivery?.cohorts || []).filter(
    (item) => item.project_id === project.id,
  );
  const cohortIds = new Set(cohorts.map((item) => item.id));
  const groups = (state.delivery?.groups || []).filter((item) =>
    cohortIds.has(item.cohort_id),
  );
  const groupIds = new Set(groups.map((item) => item.id));
  const learners = (state.delivery?.learners || []).filter((item) =>
    groupIds.has(item.group_id),
  );
  const plans = (state.delivery?.dayPlans || [])
    .filter((item) => cohortIds.has(item.cohort_id))
    .sort((a, b) => a.sort_order - b.sort_order);
  const exceptions = (state.delivery?.exceptions || []).filter((item) =>
    groupIds.has(item.group_id),
  );
  const hidden = (
    <>
      <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
      <input type="hidden" name="projectId" value={project.id} />
    </>
  );
  return (
    <section className="delivery-module">
      <header className="delivery-module-head">
        <div>
          <span className="tool-kicker">项目交付子系统</span>
          <h3>跃迁交付</h3>
          <p>
            人员、任务与飞书通知沿用 Work
            OS；这里只保留营期、分组、学员推进和异常。
          </p>
        </div>
        <div className="delivery-kpis">
          <span>
            <strong>{cohorts.length}</strong> 营期
          </span>
          <span>
            <strong>{groups.length}</strong> 小组
          </span>
          <span>
            <strong>{learners.length}</strong> 学员
          </span>
          <span>
            <strong>
              {exceptions.filter((item) => item.status !== "resolved").length}
            </strong>{" "}
            异常
          </span>
        </div>
      </header>
      <div className="delivery-section-grid">
        <details open>
          <summary>交付总览</summary>
          {cohorts.length ? (
            <div className="delivery-list">
              {cohorts.map((item) => (
                <article key={item.id}>
                  <strong>{item.name}</strong>
                  <span>
                    {item.pre_start_date} → {item.post_start_date}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">还没有营期。</p>
          )}
          <FormDialog label="＋ 新建营期" title="新建营期" secondary>
            <form action={createDeliveryCohortAction} className="stack-form">
              {hidden}
              <label className="field-label">
                营期名称
                <input name="name" required />
              </label>
              <label className="field-label">
                线上前置开始
                <input name="preStartDate" type="date" required />
              </label>
              <label className="field-label">
                线下营开始
                <input name="offlineStartDate" type="date" required />
              </label>
              <label className="field-label">
                线上后置开始
                <input name="postStartDate" type="date" required />
              </label>
              <button className="button" type="submit">
                创建营期
              </button>
            </form>
          </FormDialog>
        </details>
        <details>
          <summary>学员推进</summary>
          <p>
            {learners.length
              ? `${learners.length} 名学员正在按 ${plans.length} 个日程推进。`
              : "添加小组和学员后开始推进。"}
          </p>
        </details>
        <details>
          <summary>异常协同</summary>
          {exceptions.length ? (
            <div className="delivery-list">
              {exceptions.map((item) => (
                <article key={item.id}>
                  <strong>{item.problem}</strong>
                  <span>{item.request}</span>
                  <small>
                    {item.status === "open"
                      ? "待处理"
                      : item.status === "handling"
                        ? "处理中"
                        : "已解决"}
                  </small>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">当前没有异常。</p>
          )}
          {groups.length ? (
            <FormDialog label="＋ 提报异常" title="提报交付异常" secondary>
              <form
                action={createDeliveryExceptionAction}
                className="stack-form"
              >
                {hidden}
                <label className="field-label">
                  小组
                  <select name="groupId">
                    {groups.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  当前问题
                  <textarea name="problem" required />
                </label>
                <label className="field-label">
                  需要项目方支持
                  <textarea name="request" required />
                </label>
                <button className="button" type="submit">
                  提交异常
                </button>
              </form>
            </FormDialog>
          ) : null}
        </details>
        <details>
          <summary>教练任务</summary>
          <p>
            教练任务复用本项目任务清单。负责人、协作人、等待关系和飞书提醒只有一套状态。
          </p>
        </details>
        <details>
          <summary>营期管理</summary>
          {plans.length ? (
            <div className="delivery-list">
              {plans.map((item) => (
                <article key={item.id}>
                  <strong>
                    {item.label} · {item.title}
                  </strong>
                  <span>{item.due_date}</span>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">还没有交付日程。</p>
          )}
          {cohorts.length ? (
            <FormDialog label="＋ 新建日程" title="新建交付日程" secondary>
              <form action={createDeliveryDayPlanAction} className="stack-form">
                {hidden}
                <label className="field-label">
                  营期
                  <select name="cohortId">
                    {cohorts.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  阶段
                  <select name="phase">
                    <option value="pre_online">线上前置</option>
                    <option value="offline_camp">线下营</option>
                    <option value="post_online">线上后置</option>
                  </select>
                </label>
                <div className="grid-2 compact-grid">
                  <label className="field-label">
                    第几天
                    <input name="dayNumber" type="number" min="1" required />
                  </label>
                  <label className="field-label">
                    排序
                    <input name="sortOrder" type="number" min="1" required />
                  </label>
                </div>
                <label className="field-label">
                  标签
                  <input name="label" placeholder="D1" required />
                </label>
                <label className="field-label">
                  标题
                  <input name="title" required />
                </label>
                <label className="field-label">
                  教练动作
                  <textarea name="coachAction" />
                </label>
                <label className="field-label">
                  群公告
                  <textarea name="groupAnnouncement" />
                </label>
                <label className="field-label">
                  截止日期
                  <input name="dueDate" type="date" required />
                </label>
                <button className="button" type="submit">
                  创建日程
                </button>
              </form>
            </FormDialog>
          ) : null}
        </details>
        <details>
          <summary>成员与分组</summary>
          {groups.length ? (
            <div className="delivery-list">
              {groups.map((item) => (
                <article key={item.id}>
                  <strong>{item.name}</strong>
                  <span>
                    教练：{memberName(state.members, item.coach_user_id)}
                  </span>
                  <small>
                    {
                      learners.filter((learner) => learner.group_id === item.id)
                        .length
                    }{" "}
                    名学员
                  </small>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">还没有小组。</p>
          )}
          {cohorts.length ? (
            <FormDialog label="＋ 新建小组" title="新建小组" secondary>
              <form action={createDeliveryGroupAction} className="stack-form">
                {hidden}
                <label className="field-label">
                  营期
                  <select name="cohortId">
                    {cohorts.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  小组名称
                  <input name="name" required />
                </label>
                <label className="field-label">
                  教练
                  <select name="coachUserId">
                    <option value="">暂不指定</option>
                    {state.members.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button" type="submit">
                  创建小组
                </button>
              </form>
            </FormDialog>
          ) : null}
          {groups.length ? (
            <FormDialog label="＋ 添加学员" title="添加学员" secondary>
              <form action={createDeliveryLearnerAction} className="stack-form">
                {hidden}
                <label className="field-label">
                  小组
                  <select name="groupId">
                    {groups.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  学员姓名
                  <input name="name" required />
                </label>
                <label className="field-label">
                  备注
                  <textarea name="note" />
                </label>
                <button className="button" type="submit">
                  添加学员
                </button>
              </form>
            </FormDialog>
          ) : null}
        </details>
      </div>
    </section>
  );
}

function ProjectWorkspaceView({ state }) {
  const active = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  const done = state.projects.filter((project) =>
    ["done", "archived"].includes(project.status),
  );
  const projectCard = (project) => {
    const tasks = state.tasks.filter((task) => task.projectId === project.id);
    const milestones = (state.projectMilestones || [])
      .filter((item) => item.projectId === project.id)
      .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
    const nextMilestone = milestones.find((item) => item.status !== "done");
    const risks = (state.projectRisks || []).filter(
      (item) => item.projectId === project.id,
    );
    const openRisks = risks.filter((item) => item.status === "open");
    const decisions = (state.projectDecisions || []).filter(
      (item) => item.projectId === project.id,
    );
    const members = (state.projectMembers || []).filter(
      (item) => item.projectId === project.id,
    );
    const waitingTasks = tasks.filter((task) => task.waitingOnUserId);
    const departmentNames = [
      ...new Set(
        members
          .map(
            (member) =>
              state.members.find((item) => item.id === member.userId)
                ?.departmentId,
          )
          .filter(Boolean),
      ),
    ]
      .map((id) => state.departments?.find((item) => item.id === id)?.name)
      .filter(Boolean);
    const collaborationSummary = (
      <div className="project-collaboration-summary">
        <span>
          <small>项目负责人</small>
          <strong>
            {memberName(state.members, project.ownerId) || "未指派"}
          </strong>
        </span>
        <span>
          <small>参与成员</small>
          <strong>
            {members.length
              ? members
                  .map(
                    (member) =>
                      memberName(state.members, member.userId) || "成员",
                  )
                  .join("、")
              : "未添加"}
          </strong>
        </span>
        <span>
          <small>涉及部门</small>
          <strong>
            {departmentNames.length ? departmentNames.join("、") : "未设置"}
          </strong>
        </span>
        <span>
          <small>当前交接 / 等待</small>
          <strong>
            {waitingTasks.length
              ? waitingTasks
                  .slice(0, 3)
                  .map(
                    (task) =>
                      `${memberName(state.members, task.assigneeId) || "?"} → ${memberName(state.members, task.waitingOnUserId)} · ${task.title}`,
                  )
                  .join("；")
              : "无等待"}
          </strong>
        </span>
      </div>
    );
    return (
      <article
        className="card team-project-card"
        id={`team-project-${project.id}`}
        key={project.id}
      >
        <header>
          <div>
            <span className={`status-pill status-${project.status}`}>
              {project.status === "active"
                ? "进行中"
                : project.status === "waiting"
                  ? "等待中"
                  : project.status === "done"
                    ? "已完成"
                    : project.status}
            </span>
            <span className="quest-scope-label">
              {project.departmentId
                ? `${state.departments.find((item) => item.id === project.departmentId)?.name || "部门"}主线`
                : "公司主线"}
            </span>
            <h3>{project.name}</h3>
            <p>{project.goal}</p>
          </div>
          <time>{project.deadline || "未设截止"}</time>
        </header>
        <div className="team-project-health">
          <span>
            <small>当前阶段</small>
            <strong>{project.currentStage || "待定义"}</strong>
          </span>
          <span>
            <small>下一节点</small>
            <strong>
              {nextMilestone
                ? nextMilestone.title
                : milestones.length
                  ? "里程碑全部完成"
                  : "未设里程碑"}
            </strong>
          </span>
          <span>
            <small>开放风险</small>
            <strong>{openRisks.length} 项</strong>
          </span>
          <span>
            <small>项目成员</small>
            <strong>
              {members.length
                ? members
                    .map(
                      (member) =>
                        memberName(state.members, member.userId) || "成员",
                    )
                    .join("、")
                : "未添加"}
            </strong>
          </span>
        </div>
        {collaborationSummary}
        <div className="team-project-meta">
          <form action={updateTeamProjectOwnerAction} className="inline-form">
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <input type="hidden" name="projectId" value={project.id} />
            <label>
              项目负责人
              <select name="ownerId" defaultValue={project.ownerId}>
                <option value="">暂不指派</option>
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              主线范围
              <select
                name="departmentId"
                defaultValue={project.departmentId || ""}
              >
                <option value="">公司主线</option>
                {state.departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}主线
                  </option>
                ))}
              </select>
            </label>
            <button className="button ghost" type="submit">
              保存
            </button>
          </form>
          <FormDialog
            label="＋ 添加项目成员"
            title={`添加成员：${project.name}`}
            secondary
          >
            <form action={createTeamProjectMemberAction} className="stack-form">
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="projectId" value={project.id} />
              <label className="field-label">
                成员
                <select name="userId" required>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                项目角色
                <input
                  name="projectRole"
                  defaultValue="member"
                  placeholder="member / owner / admin"
                />
              </label>
              <button className="button" type="submit">
                添加
              </button>
            </form>
          </FormDialog>
          <CommentThread
            state={state}
            targetType="project"
            targetId={project.id}
            title={project.name}
          />
          <FormDialog
            label="＋ 新建任务"
            title={`新建任务：${project.name}`}
            secondary
          >
            <form action={createTeamTaskAction} className="stack-form">
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="projectId" value={project.id} />
              <label className="field-label">
                任务标题
                <input name="title" required />
              </label>
              <label className="field-label">
                任务说明
                <textarea name="summary" rows={3} />
              </label>
              <label className="field-label">
                负责人
                <select name="assigneeId" defaultValue="">
                  <option value="">暂不指派</option>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                当前等待谁
                <select name="waitingOnUserId">
                  <option value="">无</option>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid-2 compact-grid">
                <label className="field-label">
                  开始日期
                  <input name="startDate" type="date" />
                </label>
                <label className="field-label">
                  结束日期
                  <input name="endDate" type="date" />
                </label>
              </div>
              <button className="button" type="submit">
                创建任务
              </button>
            </form>
          </FormDialog>
        </div>
        <details className="team-task-details" open={project.status !== "done"}>
          <summary>
            <span>任务清单</span>
            <span className="task-count">
              {tasks.filter((task) => task.status === "done").length}/
              {tasks.length} 已完成
            </span>
          </summary>
          <div className="team-task-list">
            {tasks.length ? (
              tasks.map((task) => (
                <TaskRow state={state} task={task} key={task.id} />
              ))
            ) : (
              <p className="empty-state">这个项目还没有任务。</p>
            )}
          </div>
        </details>
        <details className="team-task-details">
          <summary>
            <span>里程碑</span>
            <span className="task-count">
              {milestones.filter((item) => item.status === "done").length}/
              {milestones.length} 完成
            </span>
          </summary>
          <FormDialog
            label="＋ 里程碑"
            title={`新建里程碑：${project.name}`}
            secondary
          >
            <form action={createTeamMilestoneAction} className="stack-form">
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="projectId" value={project.id} />
              <label className="field-label">
                里程碑名称
                <input name="title" required />
              </label>
              <label className="field-label">
                截止日期
                <input name="dueDate" type="date" />
              </label>
              <button className="button" type="submit">
                创建
              </button>
            </form>
          </FormDialog>
          <div className="team-result-list">
            {milestones.length ? (
              milestones.map((item) => (
                <article className="team-task-row" key={item.id}>
                  <div className="team-task-main">
                    <div>
                      <strong>{item.title}</strong>
                      <small>
                        {item.dueDate || "未设日期"} ·{" "}
                        {item.status === "done"
                          ? "已完成"
                          : item.status === "in_progress"
                            ? "进行中"
                            : "待开始"}
                      </small>
                    </div>
                  </div>
                  <form
                    action={updateTeamMilestoneStatusAction}
                    className="inline-form"
                  >
                    <input
                      type="hidden"
                      name="teamWorkspaceId"
                      value={state.workspaceId}
                    />
                    <input type="hidden" name="milestoneId" value={item.id} />
                    <select name="status" defaultValue={item.status}>
                      <option value="pending">待开始</option>
                      <option value="in_progress">进行中</option>
                      <option value="done">已完成</option>
                    </select>
                    <button className="button ghost" type="submit">
                      更新
                    </button>
                  </form>
                </article>
              ))
            ) : (
              <p className="empty-state">还没有里程碑。</p>
            )}
          </div>
        </details>
        <details className="team-task-details">
          <summary>
            <span>风险</span>
            <span className="task-count">{openRisks.length} 开放</span>
          </summary>
          <FormDialog
            label="＋ 风险"
            title={`新建风险：${project.name}`}
            secondary
          >
            <form action={createTeamRiskAction} className="stack-form">
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="projectId" value={project.id} />
              <label className="field-label">
                风险描述
                <input name="title" required />
              </label>
              <label className="field-label">
                严重度
                <select name="severity">
                  <option value="low">低</option>
                  <option value="medium" defaultValue>
                    中
                  </option>
                  <option value="high">高</option>
                </select>
              </label>
              <label className="field-label">
                负责人
                <select name="ownerId">
                  <option value="">暂不指派</option>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="button" type="submit">
                创建
              </button>
            </form>
          </FormDialog>
          <div className="team-result-list">
            {risks.length ? (
              risks.map((item) => (
                <article className="team-task-row" key={item.id}>
                  <div className="team-task-main">
                    <div>
                      <strong>{item.title}</strong>
                      <small>
                        {item.severity === "high"
                          ? "高风险"
                          : item.severity === "low"
                            ? "低风险"
                            : "中风险"}{" "}
                        ·{" "}
                        {item.status === "open"
                          ? "开放"
                          : item.status === "mitigated"
                            ? "已缓解"
                            : "已关闭"}
                      </small>
                    </div>
                  </div>
                  <form
                    action={updateTeamRiskStatusAction}
                    className="inline-form"
                  >
                    <input
                      type="hidden"
                      name="teamWorkspaceId"
                      value={state.workspaceId}
                    />
                    <input type="hidden" name="riskId" value={item.id} />
                    <select name="status" defaultValue={item.status}>
                      <option value="open">开放</option>
                      <option value="mitigated">已缓解</option>
                      <option value="closed">已关闭</option>
                    </select>
                    <button className="button ghost" type="submit">
                      更新
                    </button>
                  </form>
                </article>
              ))
            ) : (
              <p className="empty-state">还没有风险记录。</p>
            )}
          </div>
        </details>
        <details className="team-task-details">
          <summary>
            <span>决策记录</span>
            <span className="task-count">{decisions.length} 条</span>
          </summary>
          <FormDialog
            label="＋ 决策"
            title={`记录决策：${project.name}`}
            secondary
          >
            <form action={createTeamDecisionAction} className="stack-form">
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="projectId" value={project.id} />
              <label className="field-label">
                决策主题
                <input name="title" required />
              </label>
              <label className="field-label">
                决策结论
                <textarea name="decision" rows={3} required />
              </label>
              <label className="field-label">
                决策人
                <select name="decidedBy">
                  <option value="">暂不指定</option>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="button" type="submit">
                记录
              </button>
            </form>
          </FormDialog>
          <div className="team-result-list">
            {decisions.length ? (
              decisions.map((item) => (
                <article className="team-task-row" key={item.id}>
                  <div className="team-task-main">
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.decision}</p>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <p className="empty-state">还没有决策记录。</p>
            )}
          </div>
        </details>
      </article>
    );
  };
  return (
    <section className="workspace-section">
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">02 · Projects</div>
          <h2>团队项目推进</h2>
          <p className="section-note">
            成员都可推进授权 Workspace 内的项目与任务，成员管理仍按角色限制
          </p>
        </div>
        <FormDialog label="＋ 新建项目" title="新建团队项目">
          <form action={createTeamProjectAction} className="stack-form">
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <label className="field-label">
              项目名称
              <input name="name" required />
            </label>
            <label className="field-label">
              目标结果
              <textarea name="goal" rows={3} required />
            </label>
            <label className="field-label">
              项目负责人
              <select name="ownerId" defaultValue={state.userId}>
                <option value="">暂不指派</option>
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              主线范围
              <select name="departmentId" defaultValue="">
                <option value="">公司主线</option>
                {state.departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}主线
                  </option>
                ))}
              </select>
            </label>
            <div className="grid-2 compact-grid">
              <label className="field-label">
                开始日期
                <input name="startDate" type="date" />
              </label>
              <label className="field-label">
                截止日期
                <input name="deadline" type="date" />
              </label>
            </div>
            <button className="button" type="submit">
              创建项目
            </button>
          </form>
        </FormDialog>
      </div>
      <div className="team-project-list">
        {active.length ? (
          active.map(projectCard)
        ) : (
          <section className="card empty-state">
            当前没有进行中的团队项目。
          </section>
        )}
      </div>
      {done.length ? (
        <details className="team-projects-done">
          <summary>
            <span>已完成项目</span>
            <span className="task-count">{done.length} 个</span>
          </summary>
          <div className="team-project-list">{done.map(projectCard)}</div>
        </details>
      ) : null}
      <MemberPanel state={state} />
    </section>
  );
}

function ProjectsView({ state }) {
  const enabled = new Set(
    (state.projectModules || [])
      .filter((item) => item.moduleKey === "delivery")
      .map((item) => item.projectId),
  );
  const activeProjects = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  return (
    <>
      <ProjectWorkspaceView state={state} />
      <section className="workspace-section project-modules-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">项目子系统</div>
            <h2>按项目启用交付能力</h2>
            <p className="section-note">
              普通项目不会出现营期、学员和异常数据。
            </p>
          </div>
        </div>
        {activeProjects.map((project) =>
          enabled.has(project.id) ? (
            <DeliveryModule state={state} project={project} key={project.id} />
          ) : ["owner", "admin"].includes(state.role) ? (
            <article className="card enable-module-card" key={project.id}>
              <div>
                <strong>{project.name}</strong>
                <p>当前是普通项目。</p>
              </div>
              <form action={enableTeamDeliveryAction}>
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="projectId" value={project.id} />
                <button className="button ghost" type="submit">
                  启用交付模块
                </button>
              </form>
            </article>
          ) : null,
        )}
      </section>
    </>
  );
}

function TodayView({ state }) {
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
  const companyMainline = projectTasks.filter(
    (task) =>
      !state.projects.find((project) => project.id === task.projectId)
        ?.departmentId,
  );
  const departmentMainline = projectTasks.filter(
    (task) =>
      state.projects.find((project) => project.id === task.projectId)
        ?.departmentId,
  );
  const adhocTasks = todayItems.filter((task) => task.workType === "adhoc");
  const dailyReport = (state.workReports || []).find(
    (report) =>
      report.userId === state.userId &&
      report.reportType === "daily_plan" &&
      report.periodEnd === today,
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
  const me = state.members.find((member) => member.id === state.userId);
  const department = state.departments?.find(
    (item) => item.id === me?.departmentId,
  );
  const manager = state.members.find((member) => member.id === me?.managerId);
  const TaskList = ({ tasks, empty }) => (
    <div className="team-task-list">
      {tasks.length ? (
        tasks.map((task) => (
          <TaskRow state={state} task={task} returnView="today" key={task.id} />
        ))
      ) : (
        <p className="empty-state">{empty}</p>
      )}
    </div>
  );
  return (
    <section className="workspace-section">
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">今日工作</div>
          <h1>今天先做什么</h1>
          <p className="section-note">
            只显示今天计划、协作请求、等待关系和临期工作。
          </p>
        </div>
      </div>
      <section className="today-command-surface" aria-label="今日任务地图">
        <div className="today-command-copy">
          <span className="quest-kicker">今日任务地图 · {today}</span>
          <h2>
            {dailyReport?.status === "submitted" ||
            dailyReport?.status === "late"
              ? "计划已经确定，现在按结果推进"
              : "先确认计划，再进入执行"}
          </h2>
          <p>
            日报状态：{reportPhaseLabel}
            。项目是主线，持续职责每天结算结果，临时事项作为支线处理。
          </p>
          <Link className="button" href={href(state.workspaceId, "reports")}>
            打开每日结算
          </Link>
        </div>
        <div className="quest-stat-strip">
          <span>
            <small>公司主线</small>
            <strong>{companyMainline.length}</strong>
          </span>
          <span>
            <small>部门主线</small>
            <strong>{departmentMainline.length}</strong>
          </span>
          <span>
            <small>日常职责</small>
            <strong>{routineTasks.length}</strong>
          </span>
          <span>
            <small>临时支线</small>
            <strong>{adhocTasks.length}</strong>
          </span>
        </div>
      </section>
      <section className="card ai-today-tip">
        <div className="dashboard-panel-heading">
          <div>
            <span className="panel-index">AI</span>
            <h2>今日建议</h2>
          </div>
          <span>观察 → 解释 → 建议</span>
        </div>
        <div className="insight-list">
          {insights.length ? (
            insights.map((insight) => (
              <article key={`${insight.type}-${insight.content}`}>
                <strong>{insight.content}</strong>
                <small>{insight.why}</small>
                <em>建议：{insight.action}</em>
              </article>
            ))
          ) : (
            <p className="empty-state">今天暂无新的建议。</p>
          )}
        </div>
      </section>
      <div className="team-today-grid">
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">01</span>
              <h2>今日最重要的 3 件事</h2>
            </div>
            <span>{focus.length}/3</span>
          </div>
          <TaskList tasks={focus} empty="今天没有待推进任务。" />
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">02</span>
              <h2>添加今天要做的事</h2>
            </div>
            <span>计划日期 = 今天</span>
          </div>
          <form action={createTeamTaskAction} className="stack-form">
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <input type="hidden" name="returnView" value="today" />
            <input type="hidden" name="workType" value="adhoc" />
            <input type="hidden" name="projectId" value="" />
            <input type="hidden" name="plannedDate" value={today} />
            <input type="hidden" name="assigneeId" value={state.userId} />
            <label className="field-label">
              标题
              <input name="title" required />
            </label>
            <label className="field-label">
              补充说明（可选）
              <textarea name="summary" rows={2} />
            </label>
            <label className="field-label">
              协作人
              <select name="collaboratorIds" multiple size={2}>
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              当前等待谁
              <select name="waitingOnUserId">
                <option value="">无</option>
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="button" type="submit">
              加入今日工作
            </button>
          </form>
          <details className="routine-duty-entry">
            <summary>这是每天都会做的固定职责？</summary>
            <form action={saveRoutineDutyAction} className="stack-form">
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="returnView" value="today" />
              <input type="hidden" name="userId" value={state.userId} />
              <label className="field-label">
                日常职责
                <input
                  name="title"
                  placeholder="例如：承接私域用户聊天"
                  required
                />
              </label>
              <label className="field-label">
                结果标准
                <textarea
                  name="summary"
                  rows={2}
                  placeholder="每天需要做到什么程度"
                />
              </label>
              <button className="button ghost" type="submit">
                保存为持续职责
              </button>
            </form>
          </details>
        </section>
        <section className="card dashboard-focus-panel quest-lane">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">主</span>
              <h2>公司 / 部门主线</h2>
            </div>
            <span>{projectTasks.length} 项</span>
          </div>
          <TaskList tasks={projectTasks} empty="今天没有安排主线项目任务。" />
        </section>
        <section className="card dashboard-focus-panel quest-lane">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">常</span>
              <h2>持续日常职责</h2>
            </div>
            <span>{routineTasks.length} 项</span>
          </div>
          <TaskList tasks={routineTasks} empty="还没有持续日常职责。" />
        </section>
        <section className="card dashboard-focus-panel quest-lane">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">支</span>
              <h2>临时支线</h2>
            </div>
            <span>{adhocTasks.length} 项</span>
          </div>
          <TaskList tasks={adhocTasks} empty="今天没有临时支线。" />
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">03</span>
              <h2>我主责 · 今日事项</h2>
            </div>
            <span>{todayItems.length} 项</span>
          </div>
          <TaskList
            tasks={todayItems}
            empty="今天没有计划事项，用「添加今天要做的事」补充。"
          />
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">04</span>
              <h2>等我处理</h2>
            </div>
            <span>{waitingOnMe.length} 项</span>
          </div>
          <TaskList
            tasks={waitingOnMe}
            empty="没有正在等待你处理的协作事项。"
          />
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">05</span>
              <h2>我协作</h2>
            </div>
            <span>{collaborating.length} 项</span>
          </div>
          <TaskList
            tasks={collaborating}
            empty="今天没有需要你参与的协作任务。"
          />
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">06</span>
              <h2>我等待别人 / 卡点</h2>
            </div>
            <span>{blocked.length} 项</span>
          </div>
          <TaskList tasks={blocked} empty="当前没有等待别人或卡住的事项。" />
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">07</span>
              <h2>临期 / 逾期</h2>
            </div>
            <span>{overdue.length + dueToday.length} 项</span>
          </div>
          <TaskList
            tasks={uniqueTasks([...overdue, ...dueToday])}
            empty="没有临期或逾期事项。"
          />
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">08</span>
              <h2>今日已完成 / 工作结果</h2>
            </div>
            <span>{todayResults.length} 条</span>
          </div>
          {todayResults.length ? (
            <div className="team-result-list">
              {todayResults.map((result) => (
                <article className="team-task-row" key={result.id}>
                  <div className="team-task-main">
                    <div>
                      <strong>
                        {state.tasks.find(
                          (task) => task.id === result.workItemId,
                        )?.title || "日常事项"}
                      </strong>
                      <p>{result.summary}</p>
                    </div>
                  </div>
                  <time>
                    {(result.submittedAt || "").slice(0, 16).replace("T", " ")}
                  </time>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">今天还没有提交工作结果。</p>
          )}
        </section>
        <section className="card dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-index">09</span>
              <h2>我的协作关系</h2>
            </div>
            <span>岗位 / 部门 / 上级</span>
          </div>
          <div className="team-collaboration-summary">
            <span>
              <small>岗位</small>
              <strong>{me?.positionTitle || "未设置岗位"}</strong>
            </span>
            <span>
              <small>部门</small>
              <strong>{department?.name || "未设置"}</strong>
            </span>
            <span>
              <small>直属上级</small>
              <strong>{manager?.name || "未设置"}</strong>
            </span>
            <span>
              <small>等我处理</small>
              <strong>{waitingOnMe.length}</strong>
            </span>
            <span>
              <small>我协作</small>
              <strong>{collaborating.length}</strong>
            </span>
            <span>
              <small>我等待别人</small>
              <strong>{waitingForOthers.length}</strong>
            </span>
          </div>
        </section>
      </div>
    </section>
  );
}

function ReportsView({ state }) {
  const mine = (state.workReports || []).filter(
    (item) => item.userId === state.userId,
  );
  const assigned = new Set(
    (state.reportPolicyMembers || [])
      .filter((item) => item.userId === state.userId)
      .map((item) => item.policyId),
  );
  const policies = (state.reportPolicies || []).filter(
    (item) => assigned.has(item.id) && item.enabled,
  );
  const systemManager = ["owner", "admin"].includes(state.role);
  const boss = state.managementScope?.businessRole === "boss";
  const directReportIds = new Set(state.managementScope?.directReportIds || []);
  const canManage = systemManager || boss || directReportIds.size > 0;
  const managedMembers =
    systemManager || boss
      ? state.members
      : state.members.filter((member) => directReportIds.has(member.id));
  const providers = configuredAIProviders();
  const typeLabel = {
    daily_plan: "今日计划",
    weekly: "周报",
    biweekly: "双周报",
  };
  return (
    <section className="workspace-section">
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">每日结算</div>
          <h1>今天的任务地图与工作复盘</h1>
          <p className="section-note">
            先回顾上一次计划，再确认进度和今天的主线、日常、临时任务。AI
            只解释和建议。
          </p>
        </div>
      </div>
      <div className="report-action-grid">
        {["daily_plan", "weekly", "biweekly"].map((type) => {
          const policy = policies.find((item) => item.reportType === type);
          return (
            <section className="card report-action-card" key={type}>
              <span>{typeLabel[type]}</span>
              <h2>{policy ? policy.name : "尚未分配规则"}</h2>
              <p>
                {policy
                  ? `${policy.promptTime?.slice(0, 5) || "10:20"} 回顾 · ${policy.followupTime?.slice(0, 5) || "10:40"} 提醒 · ${policy.dueTime?.slice(0, 5)} 截止`
                  : "请联系管理员分配报告规则。"}
              </p>
              {policy ? (
                <form action={generateTeamReportAction}>
                  <input
                    type="hidden"
                    name="teamWorkspaceId"
                    value={state.workspaceId}
                  />
                  <input type="hidden" name="reportType" value={type} />
                  <button className="button" type="submit">
                    生成草稿
                  </button>
                </form>
              ) : null}
            </section>
          );
        })}
      </div>
      <section className="report-feed">
        <div className="dashboard-panel-heading">
          <div>
            <span className="panel-index">报</span>
            <h2>当前可见报告</h2>
          </div>
          <span>{state.workReports?.length || 0} 份</span>
        </div>
        {(state.workReports || []).length ? (
          (state.workReports || []).map((report) => (
            <article className="card report-card" key={report.id}>
              <header>
                <div>
                  <span className={`status-pill status-${report.status}`}>
                    {report.status === "draft"
                      ? "草稿"
                      : report.status === "late"
                        ? "迟交"
                        : "已提交"}
                  </span>
                  <h3>
                    {typeLabel[report.reportType]} ·{" "}
                    {memberName(state.members, report.userId)}
                  </h3>
                </div>
                <time>
                  {report.periodStart} 至 {report.periodEnd}
                </time>
              </header>
              {report.userId === state.userId && report.status === "draft" ? (
                <form action={submitTeamReportAction} className="stack-form">
                  <input
                    type="hidden"
                    name="teamWorkspaceId"
                    value={state.workspaceId}
                  />
                  <input type="hidden" name="reportId" value={report.id} />
                  <textarea
                    name="content"
                    rows={10}
                    defaultValue={report.content}
                    required
                  />
                  <button className="button" type="submit">
                    确认并正式提交
                  </button>
                  <small>生成方式：{report.generatedBy}</small>
                </form>
              ) : (
                <div className="report-content">
                  <pre>{report.content}</pre>
                  <small>
                    {report.submittedAt
                      ? `提交于 ${report.submittedAt.slice(0, 16).replace("T", " ")}`
                      : "尚未提交"}
                  </small>
                </div>
              )}
            </article>
          ))
        ) : (
          <p className="empty-state">还没有报告。先生成一份今日计划草稿。</p>
        )}
      </section>
      {canManage ? (
        <section className="settings-grid report-settings">
          <section className="card">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">规</span>
                <h2>新建报告规则</h2>
              </div>
            </div>
            <form action={saveTeamReportPolicyAction} className="stack-form">
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <label className="field-label">
                规则名称
                <input name="name" placeholder="例如：管理层周报" required />
              </label>
              <label className="field-label">
                类型
                <select name="reportType">
                  <option value="daily_plan">今日计划</option>
                  <option value="weekly">周报</option>
                  <option value="biweekly">双周报</option>
                </select>
              </label>
              <fieldset className="weekday-picker">
                <legend>工作日</legend>
                {["一", "二", "三", "四", "五", "六", "日"].map(
                  (label, index) => (
                    <label key={label}>
                      <input
                        name="activeWeekdays"
                        type="checkbox"
                        value={index + 1}
                        defaultChecked
                      />
                      <span>周{label}</span>
                    </label>
                  ),
                )}
              </fieldset>
              <div className="grid-3 compact-grid report-time-grid">
                <label className="field-label">
                  首次回顾
                  <input name="promptTime" type="time" defaultValue="10:20" />
                </label>
                <label className="field-label">
                  再次提醒
                  <input name="followupTime" type="time" defaultValue="10:40" />
                </label>
                <label className="field-label">
                  截止时间
                  <input name="dueTime" type="time" defaultValue="11:00" />
                </label>
              </div>
              <label className="field-label">
                周报截止星期（今日计划可不选）
                <select name="dueWeekday" defaultValue="">
                  <option value="">不指定</option>
                  <option value="1">周一</option>
                  <option value="2">周二</option>
                  <option value="3">周三</option>
                  <option value="4">周四</option>
                  <option value="5">周五</option>
                  <option value="6">周六</option>
                  <option value="7">周日</option>
                </select>
              </label>
              <label className="field-label">
                可见范围
                <select name="visibility">
                  <option value="workspace">团队全员</option>
                  <option value="restricted">仅指定查看人</option>
                </select>
              </label>
              <label className="field-label">
                适用成员
                <select
                  name="memberIds"
                  multiple
                  size={Math.min(7, managedMembers.length)}
                  required
                >
                  {managedMembers.map((member) => (
                    <option value={member.id} key={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                指定查看人
                <select
                  name="viewerIds"
                  multiple
                  size={Math.min(5, state.members.length)}
                >
                  {state.members.map((member) => (
                    <option value={member.id} key={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="button" type="submit">
                保存规则
              </button>
            </form>
          </section>
          {systemManager ? (
            <section className="card">
              <div className="dashboard-panel-heading">
                <div>
                  <span className="panel-index">AI</span>
                  <h2>报告模型</h2>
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
                        state.workspaceAiSettings?.provider_id ||
                        providers[0].id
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
                  <small>
                    密钥只从服务器环境变量读取，不写入数据库或页面。
                  </small>
                </form>
              ) : (
                <p className="empty-state">
                  服务器还没有配置可用模型，报告会使用规则草稿。
                </p>
              )}
            </section>
          ) : (
            <section className="card report-permission-note">
              <div className="dashboard-panel-heading">
                <div>
                  <span className="panel-index">权</span>
                  <h2>你的管理范围</h2>
                </div>
              </div>
              <p>
                你只能为自己的直接下属设置日报节奏。模型与系统密钥仍由系统管理员维护。
              </p>
            </section>
          )}
        </section>
      ) : null}
    </section>
  );
}

function ToolsView({ state }) {
  const configured = Boolean(
    process.env.SALES_ASSISTANT_URL &&
      process.env.SALES_ASSISTANT_SIGNING_SECRET,
  );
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

function SecondaryView({ state, view }) {
  const growthRuns = (state.runs || []).filter(
    (run) => run.runType === "growth",
  );
  const executionRuns = (state.runs || []).filter(
    (run) => run.runType !== "growth",
  );
  if (view === "review") {
    const daily = buildDailyReview(state);
    const weekly = buildWeeklyReview(state);
    return (
      <section className="workspace-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">06 · Review</div>
            <h2>复盘</h2>
            <p className="section-note">
              由工作事件与结果自动生成草稿；不修改任务与项目状态
            </p>
          </div>
        </div>
        <div className="team-today-grid">
          <section className="card dashboard-focus-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">日</span>
                <h2>今日复盘 · {daily.date}</h2>
              </div>
              <span>{daily.evidence.length} 条依据</span>
            </div>
            <div className="review-body">
              <p>{daily.summary}</p>
              {daily.blockers.length ? (
                <p>
                  <strong>阻塞：</strong>
                  {daily.blockers.join("；")}
                </p>
              ) : null}
              {daily.nextActions.length ? (
                <p>
                  <strong>下一步：</strong>
                  {daily.nextActions.join("；")}
                </p>
              ) : null}
              {daily.evidence.length ? (
                <ul>
                  {daily.evidence.slice(0, 12).map((item) => (
                    <li key={item.ref}>{item.text}</li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state">今天还没有可复盘的工作记录。</p>
              )}
            </div>
          </section>
          <section className="card dashboard-focus-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">周</span>
                <h2>本周复盘 · {weekly.range}</h2>
              </div>
              <span>{weekly.evidenceCount} 条事件</span>
            </div>
            <div className="review-body">
              <p>{weekly.summary}</p>
              {weekly.completed.length ? (
                <p>
                  <strong>完成：</strong>
                  {weekly.completed.join("、")}
                </p>
              ) : null}
              {weekly.recurringBlockers.length ? (
                <p>
                  <strong>反复阻塞：</strong>
                  {weekly.recurringBlockers.join("、")}
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </section>
    );
  }
  if (view === "ai")
    return (
      <section className="workspace-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">AI 教练</div>
            <h2>角色成长轨迹</h2>
            <p className="section-note">
              团队知识和执行记录只用于观察、解释和建议；AI
              输出仍需人工确认，不会自动修改工作状态。
            </p>
          </div>
        </div>
        <div className="team-today-grid">
          <section className="card dashboard-focus-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">↗</span>
                <h2>证据式成长回顾</h2>
              </div>
              <span>{growthRuns.length} 次</span>
            </div>
            <div className="growth-track-list">
              {growthRuns.length ? (
                growthRuns.map((run) => (
                  <article className="growth-track-item" key={run.id}>
                    <div>
                      <span>{run.completedAt?.slice(0, 10) || "本期"}</span>
                      <h3>{memberName(state.members, run.subjectUserId)}</h3>
                    </div>
                    <p>{run.summary || "暂无建议"}</p>
                    {run.artifact?.progress?.length ? (
                      <small>
                        最近推进：{run.artifact.progress.join("、")}
                      </small>
                    ) : null}
                    {run.artifact?.recurringBlockers?.length ? (
                      <small>
                        反复阻塞：{run.artifact.recurringBlockers.join("、")}
                      </small>
                    ) : null}
                  </article>
                ))
              ) : (
                <p className="empty-state">
                  正式提交日报后，这里会出现第一条成长轨迹。
                </p>
              )}
            </div>
          </section>
          <section className="card dashboard-focus-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">◎</span>
                <h2>团队执行记录</h2>
              </div>
              <span>{executionRuns.length} 条</span>
            </div>
            <div className="run-list">
              {executionRuns.length ? (
                executionRuns.map((run) => (
                  <article
                    className="run-card"
                    id={`team-run-${run.id}`}
                    key={run.id}
                  >
                    <span className={`status-pill status-${run.status}`}>
                      {run.status}
                    </span>
                    <h3>
                      {state.tasks.find((task) => task.id === run.taskId)
                        ?.title || "团队任务"}
                    </h3>
                    <p>{run.summary || "暂无摘要"}</p>
                  </article>
                ))
              ) : (
                <p className="empty-state">还没有团队执行记录。</p>
              )}
            </div>
          </section>
        </div>
      </section>
    );
  if (view === "content")
    return (
      <section className="workspace-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">03 · Content Loop</div>
            <h2>内容运营仍属于个人流程</h2>
            <p className="section-note">
              团队 Workspace 不会自动读取或共享个人内容素材。
            </p>
          </div>
          <Link className="button ghost" href="/?view=content">
            回到本地个人工作台
          </Link>
        </div>
      </section>
    );
  if (view === "knowledge")
    return (
      <section className="workspace-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">04 · Knowledge & AI</div>
            <h2>当前可见知识</h2>
            <p className="section-note">
              团队知识对成员可见；私人知识只返回给知识本人。
            </p>
          </div>
        </div>
        <div className="knowledge-grid">
          {state.knowledge.length ? (
            state.knowledge.map((item) => (
              <article className="knowledge-card" key={item.id}>
                <span>{item.visibility === "team" ? "团队" : "私人"}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.status}</p>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">当前范围没有可见知识。</p>
          )}
        </div>
      </section>
    );
  return (
    <section className="workspace-section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">05 · Runs & Review</div>
          <h2>团队执行记录</h2>
          <p className="section-note">
            这里只读取任务 01 返回的团队候选记录，不在本任务建设 Runner。
          </p>
        </div>
      </div>
      <div className="run-list">
        {state.runs.length ? (
          state.runs.map((run) => (
            <article
              className="card run-card"
              id={`team-run-${run.id}`}
              key={run.id}
            >
              <span className={`status-pill status-${run.status}`}>
                {run.status}
              </span>
              <h3>
                {state.tasks.find((task) => task.id === run.taskId)?.title ||
                  "团队任务"}
              </h3>
              <p>{run.summary || "暂无摘要"}</p>
            </article>
          ))
        ) : (
          <p className="empty-state">还没有团队执行记录。</p>
        )}
      </div>
    </section>
  );
}

export function TeamWorkspace({ state, currentView, notice, teamWorkspaces }) {
  const unread = state.notifications.filter((item) => !item.readAt);
  const items = [
    ...state.projects.map((project) => ({
      id: project.id,
      type: "项目",
      title: project.name,
      subtitle: memberName(state.members, project.ownerId),
      href: href(state.workspaceId, "projects", { project: project.id }),
    })),
    ...state.tasks.map((task) => ({
      id: task.id,
      type: "任务",
      title: task.title,
      subtitle: memberName(state.members, task.assigneeId),
      href: `${href(state.workspaceId, "projects", { task: task.id })}#team-task-${task.id}`,
    })),
  ];
  const notifications = unread.map((item) => ({
    ...item,
    href:
      item.targetType === "project"
        ? href(state.workspaceId, "projects", { project: item.targetId })
        : item.targetType === "task"
          ? `${href(state.workspaceId, "projects", { task: item.targetId })}#team-task-${item.targetId}`
          : href(state.workspaceId, "runs"),
  }));
  return (
    <main className="page-shell workspace-app">
      <TopNav
        currentPath="/"
        currentView={currentView}
        teamWorkspaceId={state.workspaceId}
        teamWorkspace={state.workspace}
        teamWorkspaces={teamWorkspaces}
        sidebar
      />
      <div className="shell workspace-shell">
        {notice ? (
          <p
            className={`action-feedback${["permission-denied", "login-required", "team-action-failed"].includes(notice) ? " notice-warning" : ""}`}
            role="status"
          >
            {NOTICES[notice] || "操作已完成。"}
          </p>
        ) : null}
        <div className="team-heading-tools">
          <ScopeBanner state={state} />
          <WorkspaceTools
            items={items}
            notifications={notifications}
            teamWorkspaceId={state.workspaceId}
            view={currentView}
            markReadAction={markTeamNotificationsReadAction}
            showNewMenu={false}
          />
        </div>
        {currentView === "today" ? (
          <TodayView state={state} />
        ) : currentView === "projects" ? (
          <ProjectsView state={state} />
        ) : currentView === "reports" ? (
          <ReportsView state={state} />
        ) : currentView === "tools" ? (
          <ToolsView state={state} />
        ) : (
          <SecondaryView state={state} view={currentView} />
        )}
      </div>
    </main>
  );
}

export function TeamWorkspaceUnavailable({ message }) {
  return (
    <main className="page-shell">
      <div className="shell shell-narrow auth-shell">
        <Link className="brand-link" href="/">
          <span className="brand-mark">AI</span>
          <span className="brand-copy">
            <strong>珠峰 AI Work OS</strong>
            <small>团队模式未加载</small>
          </span>
        </Link>
        <section className="card auth-card">
          <div className="eyebrow">团队 Workspace</div>
          <h1>当前没有连接团队后端</h1>
          <p className="notice notice-warning">{message}</p>
          <p className="muted">
            本地 JSON 个人工作台仍保持可用；这里不会用演示数据伪装在线协作。
          </p>
          <div className="dialog-actions">
            <Link className="button" href="/">
              返回个人工作台
            </Link>
            <Link className="button ghost" href="/login">
              查看团队登录
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

import Link from "next/link";
import {
  addTeamCommentAction,
  createTeamDecisionAction,
  createTeamMilestoneAction,
  createTeamProjectAction,
  createTeamProjectMemberAction,
  createTeamRiskAction,
  createTeamTaskAction,
  confirmTeamReportPlanAction,
  markTeamNotificationsReadAction,
  submitTeamWorkResultAction,
  updateTeamProjectOwnerAction,
  updateTeamMilestoneStatusAction,
  updateTeamRiskStatusAction,
  updateTeamTaskAction,
  generateTeamReportAction,
  saveRoutineDutyAction,
  saveTeamReportDraftAction,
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
  "report-draft-created": "今日计划草稿已生成，网页与飞书会读取同一份内容。",
  "report-draft-saved": "今日计划草稿已保存。",
  "report-submitted": "报告已正式提交。",
  "report-confirmation-required": "已完成语义整理，请确认新任务和项目归属后再写入工作台。",
  "report-ai-unavailable": "原始计划已保存，AI 暂不可用；任务没有变化，可使用明确分类格式后重试。",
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
  const canManageWorkflows =
    ["owner", "admin"].includes(state.role) ||
    state.managementScope?.businessRole === "boss";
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
          <input type="hidden" name="title" value={task.title} />
          <input type="hidden" name="summary" value={task.summary || ""} />
          <input type="hidden" name="workType" value={task.workType || "adhoc"} />
          <input type="hidden" name="projectId" value={task.projectId || ""} />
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
          <MemberCheckboxPicker
            members={state.members}
            selectedIds={collaboratorIds}
          />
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

function canEditTask(state, task) {
  const member = state.members.find((item) => item.id === task.assigneeId);
  const project = state.projects.find((item) => item.id === task.projectId);
  return Boolean(
    task.assigneeId === state.userId ||
      task.createdBy === state.userId ||
      state.managementScope?.businessRole === "boss" ||
      member?.managerId === state.userId ||
      project?.ownerId === state.userId,
  );
}

function MemberCheckboxPicker({
  members,
  name = "collaboratorIds",
  selectedIds = [],
  label = "协作人",
}) {
  const selected = new Set(selectedIds);
  return (
    <details className="member-picker">
      <summary>{label} {selected.size ? selected.size : "0"}</summary>
      <div className="member-picker-options">
        {members.map((member) => (
          <label key={member.id}>
            <input
              type="checkbox"
              name={name}
              value={member.id}
              defaultChecked={selected.has(member.id)}
            />
            <span>{member.name}</span>
          </label>
        ))}
      </div>
    </details>
  );
}

function TodayTaskRow({ state, task, compact = false }) {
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

function TaskEditDrawer({ state, task }) {
  if (!task) return null;
  const editable = canEditTask(state, task);
  const collaborators = collaboratorIdsForTask(state, task.id);
  const activeProjects = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  return (
    <aside className="task-edit-drawer" aria-labelledby="task-drawer-title">
      <Link
        className="task-drawer-backdrop"
        href={href(state.workspaceId, "today")}
        aria-label="关闭任务编辑"
        scroll={false}
      />
      <div className="task-edit-drawer-panel">
        <header>
          <div>
            <span>任务详情</span>
            <h2 id="task-drawer-title">{task.title}</h2>
          </div>
          <Link className="drawer-close" href={href(state.workspaceId, "today")} scroll={false} aria-label="关闭">×</Link>
        </header>
        {editable ? (
          <form action={updateTeamTaskAction} className="task-edit-form">
            <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
            <input type="hidden" name="taskId" value={task.id} />
            <input type="hidden" name="returnView" value="today" />
            <label className="field-label">
              任务标题
              <input name="title" defaultValue={task.title} required minLength={2} />
            </label>
            <label className="field-label">
              任务说明
              <textarea name="summary" rows={3} defaultValue={task.summary || ""} />
            </label>
            <div className="grid-2 compact-grid">
              <label className="field-label">
                工作类型
                <select name="workType" defaultValue={task.workType || "adhoc"}>
                  <option value="project">主线任务</option>
                  <option value="routine">持续日常</option>
                  <option value="adhoc">临时事项</option>
                </select>
              </label>
              <label className="field-label">
                所属项目
                <select name="projectId" defaultValue={task.projectId || ""}>
                  <option value="">不关联项目</option>
                  {activeProjects.map((project) => (
                    <option value={project.id} key={project.id}>{project.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid-2 compact-grid">
              <label className="field-label">
                负责人
                <select name="assigneeId" defaultValue={task.assigneeId || ""}>
                  <option value="">暂不指派</option>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>{member.name}</option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                当前等待谁
                <select name="waitingOnUserId" defaultValue={task.waitingOnUserId || ""}>
                  <option value="">无</option>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>{member.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <MemberCheckboxPicker members={state.members} selectedIds={collaborators} />
            <div className="grid-2 compact-grid">
              <label className="field-label">
                优先级
                <select name="priority" defaultValue={task.priority || "normal"}>
                  <option value="high">高</option>
                  <option value="normal">普通</option>
                  <option value="low">低</option>
                </select>
              </label>
              <label className="field-label">
                状态
                <select name="status" defaultValue={task.status}>
                  {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => (
                    <option value={value} key={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field-label">
              阻塞原因
              <input name="blocker" defaultValue={task.blocker || ""} placeholder="无阻塞可留空" />
            </label>
            <p className="drawer-history-note">修改当天计划任务时，日报会同步更新；修改前版本仍保留在修订记录中。</p>
            <button className="button" type="submit">保存任务</button>
          </form>
        ) : (
          <p className="empty-state">你可以查看这项任务，但当前不在你的业务编辑范围内。</p>
        )}
        <div className="drawer-secondary-actions">
          <FormDialog label="提交工作结果" title={`提交结果：${task.title}`} secondary>
            <form action={submitTeamWorkResultAction} className="stack-form">
              <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
              <input type="hidden" name="taskId" value={task.id} />
              <input type="hidden" name="returnView" value="today" />
              <textarea name="summary" rows={3} placeholder="这次做出了什么结果" required />
              <textarea name="issues" rows={2} placeholder="遇到的问题" />
              <textarea name="nextAction" rows={2} placeholder="下一步" />
              <button className="button" type="submit">提交结果</button>
            </form>
          </FormDialog>
          <CommentThread
            state={state}
            targetType="task"
            targetId={task.id}
            title={task.title}
          />
        </div>
      </div>
    </aside>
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

function TodayView({ state, focusTaskId = "" }) {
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
          <TodayTaskRow state={state} task={task} compact key={task.id} />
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
              <TodayTaskRow state={state} task={task} key={task.id} />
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
      <TaskEditDrawer state={state} task={selectedTask} />
    </section>
  );
}

function ToolsView({ state }) {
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

function SecondaryView({ state, view }) {
  const growthRuns = (state.runs || []).filter(
    (run) => run.runType === "growth",
  );
  if (view === "review") {
    const daily = buildDailyReview(state);
    const weekly = buildWeeklyReview(state);
    const typeLabel = {
      daily_plan: "今日计划",
      weekly: "周报",
      biweekly: "双周报",
    };
    const reports = [...(state.workReports || [])].sort((a, b) =>
      String(b.periodEnd).localeCompare(String(a.periodEnd)),
    );
    return (
      <section className="workspace-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">工作证据</div>
            <h2>复盘与成长轨迹</h2>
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
          <section className="card dashboard-focus-panel review-history-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">档</span>
                <h2>正式提交记录</h2>
              </div>
              <span>{reports.length} 份</span>
            </div>
            <div className="report-history-list">
              {reports.length ? reports.map((report) => (
                <article key={report.id}>
                  <div>
                    <span className={`status-pill status-${report.status}`}>
                      {report.status === "draft" ? "草稿" : report.status === "late" ? "迟交" : "已提交"}
                    </span>
                    <strong>{typeLabel[report.reportType]} · {memberName(state.members, report.userId)}</strong>
                  </div>
                  <time>{report.periodStart} 至 {report.periodEnd}</time>
                  <pre>{report.content}</pre>
                  {report.workflowState?.revisions?.length ? (
                    <small>已保留 {report.workflowState.revisions.length} 次修订记录</small>
                  ) : null}
                </article>
              )) : <p className="empty-state">还没有正式日报或周报。</p>}
            </div>
          </section>
          <section className="card dashboard-focus-panel review-growth-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">AI</span>
                <h2>证据式成长建议</h2>
              </div>
              <span>{growthRuns.length} 次</span>
            </div>
            <div className="growth-track-list">
              {growthRuns.length ? growthRuns.map((run) => (
                <article className="growth-track-item" key={run.id}>
                  <div>
                    <span>{run.completedAt?.slice(0, 10) || "本期"}</span>
                    <h3>{memberName(state.members, run.subjectUserId)}</h3>
                  </div>
                  <p>{run.summary || "暂无建议"}</p>
                  {run.artifact?.evidenceRefs?.length ? <small>{run.artifact.evidenceRefs.length} 条可追溯证据</small> : null}
                </article>
              )) : <p className="empty-state">正式提交日报后，这里会出现成长建议。</p>}
            </div>
          </section>
        </div>
      </section>
    );
  }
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

export function TeamWorkspace({
  state,
  currentView,
  notice,
  teamWorkspaces,
  focusTaskId = "",
}) {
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
  const canViewManagement =
    ["owner", "admin"].includes(state.role) ||
    state.managementScope?.businessRole === "boss" ||
    (state.managementScope?.directReportIds || []).length > 0;
  return (
    <main className="page-shell workspace-app">
      <TopNav
        currentPath="/"
        currentView={currentView}
        teamWorkspaceId={state.workspaceId}
        teamWorkspace={state.workspace}
        teamWorkspaces={teamWorkspaces}
        canViewManagement={canViewManagement}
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
          <TodayView state={state} focusTaskId={focusTaskId} />
        ) : currentView === "projects" ? (
          <ProjectsView state={state} />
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

import Link from "next/link";
import {
  addTeamCommentAction,
  markTeamNotificationsReadAction,
} from "@/app/actions";
import { FormDialog } from "@/components/FormDialog";
import { TopNav } from "@/components/TopNav";
import { ProjectsView } from "@/components/team-workspace/ProjectsView";
import { ReviewView } from "@/components/team-workspace/ReviewView";
import { TodayView } from "@/components/team-workspace/TodayView";
import { ToolsView } from "@/components/team-workspace/ToolsView";
import { WorkspaceTools } from "@/components/WorkspaceTools";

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

function SecondaryView({ state, view }) {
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
          <TodayView
            state={state}
            focusTaskId={focusTaskId}
            href={href}
            MemberCheckboxPicker={MemberCheckboxPicker}
            CommentThread={CommentThread}
            taskStatusLabels={TASK_STATUS_LABELS}
          />
        ) : currentView === "projects" ? (
          <ProjectsView
            state={state}
            memberName={memberName}
            roleLabels={ROLE_LABELS}
            MemberCheckboxPicker={MemberCheckboxPicker}
            CommentThread={CommentThread}
            taskStatusLabels={TASK_STATUS_LABELS}
          />
        ) : currentView === "review" ? (
          <ReviewView state={state} memberName={memberName} />
        ) : currentView === "tools" ? (
          <ToolsView state={state} href={href} />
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

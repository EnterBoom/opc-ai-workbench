import Link from "next/link";
import { markTeamNotificationsReadAction } from "@/app/actions";
import { TopNav } from "@/components/TopNav";
import { ContentView } from "@/components/team-workspace/ContentView";
import { KnowledgeView } from "@/components/team-workspace/KnowledgeView";
import { ProjectsView } from "@/components/team-workspace/ProjectsView";
import { ReviewView } from "@/components/team-workspace/ReviewView";
import { RunsView } from "@/components/team-workspace/RunsView";
import { TodayView } from "@/components/team-workspace/TodayView";
import { ToolsView } from "@/components/team-workspace/ToolsView";
import {
  href,
  memberName,
  ROLE_LABELS,
} from "@/components/team-workspace/shared";
import { WorkspaceTools } from "@/components/WorkspaceTools";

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
    <main className="page-shell workspace-app team-workspace-app">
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
          <ProjectsView state={state} focusTaskId={focusTaskId} />
        ) : currentView === "review" ? (
          <ReviewView state={state} />
        ) : currentView === "tools" ? (
          <ToolsView state={state} />
        ) : currentView === "content" ? (
          <ContentView />
        ) : currentView === "knowledge" ? (
          <KnowledgeView state={state} />
        ) : (
          <RunsView state={state} />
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

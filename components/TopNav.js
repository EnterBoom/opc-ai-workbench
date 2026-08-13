import Link from "next/link";
import { cookies } from "next/headers";
import { listWorkspaces } from "@/lib/storage";
import { backendStatus, listTeamWorkspaces } from "@/lib/backend/supabase.mjs";
import { normalizeTeamWorkspace } from "@/lib/team-collaboration.mjs";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";
import { SidebarToggle } from "@/components/SidebarToggle";
import { CORE_WORKBENCH_VIEWS, PERSONAL_TOOL_VIEWS, canViewTeamPerspective } from "@/lib/workbench-view.mjs";

function buildNavItems(workspaceId, teamWorkspaceId, perspective) {
  const suffix = teamWorkspaceId ? `team=${teamWorkspaceId}&` : workspaceId ? `workspace=${workspaceId}&` : "";
  const core = CORE_WORKBENCH_VIEWS.map((item) => ({
    ...item,
    href: `/?${suffix}view=${item.view}&perspective=${perspective}`
  }));
  if (teamWorkspaceId) return core;
  return [...core, ...PERSONAL_TOOL_VIEWS.map((item) => ({
    ...item,
    group: "tools",
    href: `/?${suffix}view=${item.view}&perspective=mine`
  }))];
}

function onboardingItems(id) {
  return [
    { href: `/start?workspace=${id}`, label: "01 基础资料" },
    { href: `/onboarding/${id}`, label: "02 起始项目" },
    { href: `/chat/${id}`, label: "03 知识底座" },
    { href: `/workspace/${id}`, label: "04 初始化预览" }
  ];
}

function workspaceEntryHref(workspace) {
  if (workspace.onboarding?.status === "ready") {
    return `/?workspace=${workspace.id}&view=today`;
  }
  return workspace.targetTask ? `/chat/${workspace.id}` : `/onboarding/${workspace.id}`;
}

export async function TopNav({
  currentPath = "/",
  workspaceId,
  teamWorkspaceId = "",
  teamWorkspace = null,
  teamWorkspaces = null,
  currentView = "today",
  knowledgeReviewCount = 0,
  setupMissingCount = 0,
  setupMode = false,
  sidebar = false,
  perspective = "mine",
  role = ""
}) {
  const isStart = currentPath === "/start";
  const isOnboarding = Boolean(workspaceId && setupMode);
  const allWorkspaces = await listWorkspaces({ accountType: null });
  const currentWorkspace = allWorkspaces.find((item) => item.id === workspaceId);
  const isDemo = currentWorkspace?.accountType === "demo";
  const workspaces = await listWorkspaces({ accountType: isDemo ? "demo" : "personal" });
  let accessibleTeamWorkspaces = teamWorkspaces;
  if (!Array.isArray(accessibleTeamWorkspaces)) {
    accessibleTeamWorkspaces = [];
    if (backendStatus().enabled) {
      const token = (await cookies()).get("opc_access_token")?.value || "";
      if (token) {
        try {
          accessibleTeamWorkspaces = (await listTeamWorkspaces(token)).map(normalizeTeamWorkspace).filter(Boolean);
        } catch {}
      }
    }
  }
  const currentTeamWorkspace = teamWorkspace || accessibleTeamWorkspaces.find((item) => item.id === teamWorkspaceId);
  const canManage = Boolean(teamWorkspaceId && canViewTeamPerspective(role || currentTeamWorkspace?.role));
  const activePerspective = perspective === "team" && canManage ? "team" : "mine";
  const navItems = isStart && !workspaceId
    ? [{ href: "/start", label: "01 基础资料" }]
    : isOnboarding
      ? onboardingItems(workspaceId)
      : buildNavItems(workspaceId, teamWorkspaceId, activePerspective);

  return (
    <div className={`top-nav-wrap${sidebar ? " workspace-nav" : ""}`}>
      <nav className="top-nav">
        <div className="sidebar-brand-row">
          <Link className="brand-link" href={teamWorkspaceId ? `/?team=${teamWorkspaceId}&view=today` : workspaceId ? `/?workspace=${workspaceId}&view=today` : "/"}>
            <span className="brand-mark">OPC</span>
            <span className="brand-copy">
              <strong>OPC 工作台</strong>
              <small>{teamWorkspaceId ? "团队协作与每日推进" : "个人工作与知识协作"}</small>
            </span>
          </Link>
          {sidebar ? <SidebarToggle /> : null}
        </div>

        <div className="nav-links">
          {!isOnboarding && !isStart ? <span className="nav-section-label">核心工作</span> : null}
          {navItems.map((item) => {
            const labelParts = item.label.match(/^(\d{2})\s+(.+)$/);
            const itemPath = item.href.split("?")[0];
            const isHome = itemPath === "/";
            const isActive = item.view
              ? item.view === currentView
              : isHome
                ? currentPath === itemPath
                : currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
            return (
              <span className={item.group === "tools" ? "nav-tool-item" : "nav-core-item"} key={item.href}>
                {item.group === "tools" && navItems.findIndex((entry) => entry.href === item.href) === navItems.findIndex((entry) => entry.group === "tools") ? <span className="nav-section-label">工作流与工具</span> : null}
              <Link
                className={`nav-link${isActive ? " active" : ""}`}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                aria-label={labelParts ? `${labelParts[1]} ${labelParts[2]}` : item.label}
              >
                {labelParts ? <span className="nav-index">{labelParts[1]}</span> : null}
                {item.icon ? <span className="nav-icon" aria-hidden="true">{item.icon}</span> : null}
                <span className="nav-title">{labelParts ? labelParts[2] : item.label}</span>
                {item.view === "knowledge" && knowledgeReviewCount > 0 ? (
                  <span
                    className="nav-count"
                    aria-label={`${knowledgeReviewCount} 条知识待确认`}
                  >
                    {knowledgeReviewCount > 99 ? "99+" : knowledgeReviewCount}
                  </span>
                ) : null}
              </Link>
              </span>
            );
          })}
          {!isOnboarding && workspaceId && setupMissingCount > 0 ? (
            <Link className="nav-link setup-reminder" href={`/chat/${workspaceId}`}>
              设置待补 {setupMissingCount}
            </Link>
          ) : null}
          <WorkspaceSwitcher summary={currentTeamWorkspace?.name || currentWorkspace?.name || "Vanya 工作台"}>
            <span className="workspace-menu-label">切换工作台</span>
            {!isDemo ? <Link className={!workspaceId && !teamWorkspaceId ? "current" : ""} href="/">Vanya 工作台<small>本地个人</small></Link> : null}
            {workspaces.map((workspace) => (
              <Link
                className={workspace.id === workspaceId ? "current" : ""}
                href={workspaceEntryHref(workspace)}
                key={workspace.id}
              >
                <span>{workspace.name}</span>
                <small>{workspace.onboarding?.status === "ready" ? "已初始化" : "设置中"}</small>
              </Link>
            ))}
            {accessibleTeamWorkspaces.length ? <span className="workspace-menu-label">账号工作台</span> : null}
            {accessibleTeamWorkspaces.map((workspace) => (
              <Link className={workspace.id === teamWorkspaceId ? "current" : ""} href={`/?team=${workspace.id}&view=today`} key={workspace.id}>
                <span>{workspace.name}</span><small>{workspace.kind === "team" ? `团队 · ${workspace.role}` : "云端个人"}</small>
              </Link>
            ))}
            <div className="workspace-menu-divider" />
            {workspaceId ? <Link href={`/start?workspace=${workspaceId}`}>编辑基础资料</Link> : null}
            {workspaceId ? <Link href={`/onboarding/${workspaceId}`}>编辑起始项目</Link> : null}
            {!isDemo ? <Link href="/settings/workspaces">管理工作台</Link> : null}
            {!isDemo ? <Link href={teamWorkspaceId ? `/settings/integrations?team=${teamWorkspaceId}` : "/settings/integrations"}>账号与集成</Link> : null}
            {!isDemo ? <Link href="/login">团队账号登录</Link> : null}
            {!isDemo ? <Link href="/start">+ 初始化新工作台</Link> : null}
          </WorkspaceSwitcher>
          {!isOnboarding && !isStart && teamWorkspaceId ? <div className="perspective-switch" aria-label="工作视角">
            <Link className={activePerspective === "mine" ? "active" : ""} href={`/?team=${teamWorkspaceId}&view=${currentView}&perspective=mine`}>我的工作</Link>
            {canManage ? <Link className={activePerspective === "team" ? "active" : ""} href={`/?team=${teamWorkspaceId}&view=${currentView}&perspective=team`}>团队态势</Link> : null}
          </div> : null}
        </div>
      </nav>
    </div>
  );
}

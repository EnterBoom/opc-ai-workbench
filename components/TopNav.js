import Link from "next/link";
import { listWorkspaces } from "@/lib/storage";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";
import { SidebarToggle } from "@/components/SidebarToggle";

function buildNavItems(workspaceId) {
  const suffix = workspaceId ? `workspace=${workspaceId}&` : "";
  return [
    { href: `/?${suffix}view=today`, view: "today", label: "01 Today", icon: "⌂" },
    { href: `/?${suffix}view=projects`, view: "projects", label: "02 项目", icon: "▦" },
    { href: `/?${suffix}view=content`, view: "content", label: "03 内容运营", icon: "✎" },
    { href: `/?${suffix}view=knowledge`, view: "knowledge", label: "04 知识与 AI", icon: "◇" },
    { href: `/?${suffix}view=runs`, view: "runs", label: "05 执行记录", icon: "▷" }
  ];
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
  currentView = "today",
  knowledgeReviewCount = 0,
  setupMissingCount = 0,
  setupMode = false,
  sidebar = false
}) {
  const isStart = currentPath === "/start";
  const isOnboarding = Boolean(workspaceId && setupMode);
  const allWorkspaces = await listWorkspaces({ accountType: null });
  const currentWorkspace = allWorkspaces.find((item) => item.id === workspaceId);
  const isDemo = currentWorkspace?.accountType === "demo";
  const workspaces = await listWorkspaces({ accountType: isDemo ? "demo" : "personal" });
  const navItems = isStart && !workspaceId
    ? [{ href: "/start", label: "01 基础资料" }]
    : isOnboarding
      ? onboardingItems(workspaceId)
      : buildNavItems(workspaceId);

  return (
    <div className={`top-nav-wrap${sidebar ? " workspace-nav" : ""}`}>
      <nav className="top-nav">
        <div className="sidebar-brand-row">
          <Link className="brand-link" href={workspaceId ? `/?workspace=${workspaceId}&view=today` : "/"}>
            <span className="brand-mark">OPC</span>
            <span className="brand-copy">
              <strong>OPC 个人工作台</strong>
              <small>Knowledge-driven operating console</small>
            </span>
          </Link>
          {sidebar ? <SidebarToggle /> : null}
        </div>

        <div className="nav-links">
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
              <Link
                key={item.href}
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
            );
          })}
          {!isOnboarding && workspaceId && setupMissingCount > 0 ? (
            <Link className="nav-link setup-reminder" href={`/chat/${workspaceId}`}>
              设置待补 {setupMissingCount}
            </Link>
          ) : null}
          <WorkspaceSwitcher summary={currentWorkspace?.name || "Vanya 工作台"}>
            <span className="workspace-menu-label">切换工作台</span>
            {!isDemo ? <Link className={!workspaceId ? "current" : ""} href="/">Vanya 工作台</Link> : null}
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
            <div className="workspace-menu-divider" />
            {workspaceId ? <Link href={`/start?workspace=${workspaceId}`}>编辑基础资料</Link> : null}
            {workspaceId ? <Link href={`/onboarding/${workspaceId}`}>编辑起始项目</Link> : null}
            {!isDemo ? <Link href="/settings/workspaces">管理工作台</Link> : null}
            {!isDemo ? <Link href="/settings/integrations">账号与集成</Link> : null}
            {!isDemo ? <Link href="/start">+ 初始化新工作台</Link> : null}
          </WorkspaceSwitcher>
        </div>
      </nav>
    </div>
  );
}

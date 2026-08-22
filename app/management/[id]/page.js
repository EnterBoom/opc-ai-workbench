import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ManagementDashboard, ManagementDashboardUnavailable } from "@/components/ManagementDashboard";
import { backendStatus, listTeamWorkspaces, readManagementWorkspaceSnapshot } from "@/lib/backend/supabase.mjs";
import { buildManagementDashboard } from "@/lib/management-dashboard.mjs";
import { buildManagerInsights } from "@/lib/insights.mjs";
import { assertTeamIds, normalizeTeamSnapshot, normalizeTeamWorkspace } from "@/lib/team-collaboration.mjs";

export const dynamic = "force-dynamic";

export default async function ManagementPage({ params }) {
  const workspaceId = String((await params).id || "");
  try { assertTeamIds(workspaceId); } catch { notFound(); }
  const status = backendStatus();
  if (!status.enabled) return <ManagementDashboardUnavailable message={status.message} />;
  const accessToken = (await cookies()).get("opc_access_token")?.value || "";
  try {
    const [snapshot, rows] = await Promise.all([
      readManagementWorkspaceSnapshot(accessToken, workspaceId),
      listTeamWorkspaces(accessToken)
    ]);
    const state = normalizeTeamSnapshot(snapshot);
    const dashboard = buildManagementDashboard(state);
    const managerInsights = buildManagerInsights(state);
    const canManageWorkflows = ["owner", "admin"].includes(state.role) || state.managementScope?.businessRole === "boss";
    return <ManagementDashboard dashboard={dashboard} managerInsights={managerInsights} teamWorkspaces={rows.map(normalizeTeamWorkspace).filter(Boolean)} canManageWorkflows={canManageWorkflows} />;
  } catch (error) {
    if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
    if (error?.status === 401) redirect("/login");
    return <ManagementDashboardUnavailable message={error?.message || "管理驾驶舱暂时不可用"} />;
  }
}

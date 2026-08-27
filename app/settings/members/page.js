import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FormDialog } from "@/components/FormDialog";
import { MemberRow } from "@/components/MemberRow";
import { ProvisionMemberForm } from "@/components/ProvisionMemberForm";
import { TopNav } from "@/components/TopNav";
import {
  backendStatus,
  listTeamWorkspaces,
  readWorkspaceSnapshot,
  serviceRoleStatus
} from "@/lib/backend/supabase.mjs";
import { normalizeTeamSnapshot, normalizeTeamWorkspace } from "@/lib/team-collaboration.mjs";

export const dynamic = "force-dynamic";

const NOTICES = {
  "member-updated": "成员设置已更新。",
  "member-removed": "成员已移出当前团队；账号和个人工作台保持不变。",
  "permission-denied": "当前角色无权执行这项操作。",
  "team-action-failed": "操作失败，团队数据未被伪装成已更新。"
};

export default async function MembersPage({ searchParams }) {
  const params = await searchParams;
  if (!backendStatus().enabled) redirect("/login");
  const accessToken = (await cookies()).get("opc_access_token")?.value || "";
  let workspaces;
  let state;
  try {
    workspaces = (await listTeamWorkspaces(accessToken)).map(normalizeTeamWorkspace).filter((item) => item?.kind === "team");
    const selected = workspaces.find((item) => item.id === String(params?.team || "")) || workspaces[0];
    if (!selected) redirect("/account/workspaces?empty=1");
    state = normalizeTeamSnapshot(await readWorkspaceSnapshot(accessToken, selected.id));
  } catch (error) {
    if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
    if (error?.status === 401) redirect("/login");
    throw error;
  }
  const canManage = ["owner", "admin"].includes(state.role);
  const visibleMembers = canManage ? state.members : state.members.filter((member) => member.id === state.userId);
  const serviceRole = serviceRoleStatus();
  return <main className="page-shell settings-page">
    <TopNav currentPath="/settings/members" teamWorkspaceId={state.workspaceId} teamWorkspace={workspaces.find((item) => item.id === state.workspaceId)} teamWorkspaces={workspaces} />
    <div className="shell account-settings-shell members-settings-shell">
      {NOTICES[params?.notice] ? <p className="action-feedback" role="status">{NOTICES[params.notice]}</p> : null}
      <div className="section-heading"><div><div className="eyebrow">设置 · 团队成员</div><h1>{canManage ? "团队成员" : "我的组织信息"}</h1><p className="section-note">当前团队：{state.workspace.name} · 共 {state.members.length} 名成员</p></div><div className="dialog-actions"><Link className="button ghost" href={`/?team=${state.workspaceId}&view=today`}>返回工作台</Link>{canManage ? <FormDialog label="＋ 添加成员" title="添加员工"><ProvisionMemberForm workspaceId={state.workspaceId} departments={state.departments} members={state.members} enabled={serviceRole.enabled} /></FormDialog> : null}</div></div>
      {workspaces.length > 1 ? <nav className="account-workspace-list" aria-label="切换团队">{workspaces.map((workspace) => <Link className={workspace.id === state.workspaceId ? "current" : ""} href={`/settings/members?team=${workspace.id}`} key={workspace.id}><strong>{workspace.name}</strong><small>{workspace.role === "owner" ? "负责人" : workspace.role === "admin" ? "管理员" : "普通成员"}</small></Link>)}</nav> : null}
      {!canManage ? <p className="notice">普通成员只能查看自己的组织信息；成员管理操作由服务端拒绝。</p> : !serviceRole.enabled ? <p className="notice notice-warning">未配置服务端账号创建能力。请在服务器配置 SUPABASE_SERVICE_ROLE_KEY。</p> : null}
      <section className="account-member-list" aria-label={canManage ? "团队成员列表" : "我的组织信息"}>{visibleMembers.map((member) => <MemberRow state={state} member={member} canManage={canManage} returnTo="members" key={member.id} />)}</section>
    </div>
  </main>;
}

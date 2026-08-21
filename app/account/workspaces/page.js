import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { listTeamWorkspaces } from "@/lib/backend/supabase.mjs";
import { normalizeTeamWorkspace } from "@/lib/team-collaboration.mjs";

export const dynamic = "force-dynamic";

export default async function AccountWorkspacesPage() {
  const accessToken = (await cookies()).get("opc_access_token")?.value || "";
  let teams;
  try {
    teams = (await listTeamWorkspaces(accessToken)).map(normalizeTeamWorkspace).filter((item) => item?.kind === "team");
  } catch (error) {
    if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
    redirect("/login");
  }
  if (teams.length === 1) redirect(`/?team=${teams[0].id}&view=today`);
  return <main className="page-shell"><div className="shell shell-narrow auth-shell"><Link className="brand-link" href="/"><span className="brand-mark">AI</span><span className="brand-copy"><strong>珠峰 AI Work OS</strong><small>选择团队</small></span></Link><section className="card auth-card"><div className="eyebrow">我的团队</div><h1>{teams.length ? "选择要进入的工作台" : "尚未加入团队"}</h1>{teams.length ? <div className="account-workspace-list">{teams.map((workspace) => <Link href={`/?team=${workspace.id}&view=today`} key={workspace.id}><strong>{workspace.name}</strong><small>进入团队工作台</small></Link>)}</div> : <p className="notice">你的账号尚未加入团队，请联系管理员。</p>}</section></div></main>;
}

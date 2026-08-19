import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PasswordChangeForm } from "@/components/PasswordChangeForm";
import { backendStatus, getAuthenticatedUser, mustChangePassword } from "@/lib/backend/supabase.mjs";

export const dynamic = "force-dynamic";

export default async function PasswordPage() {
  const status = backendStatus();
  if (!status.enabled) redirect("/login");
  const token = (await cookies()).get("opc_access_token")?.value || "";
  let user;
  try {
    user = await getAuthenticatedUser(token, { allowPasswordChangeRequired: true });
  } catch {
    redirect("/login");
  }
  if (!mustChangePassword(user)) redirect("/");
  return <main className="page-shell"><div className="shell shell-narrow auth-shell"><Link className="brand-link" href="/"><span className="brand-mark">AI</span><span className="brand-copy"><strong>珠峰 AI Work OS</strong><small>首次登录安全设置</small></span></Link><section className="card auth-card"><div className="eyebrow">首次登录</div><h1>请先修改临时密码</h1><p className="muted">当前账号：{user.email}。完成改密前，团队页面和接口都不会开放。</p><PasswordChangeForm /></section></div></main>;
}

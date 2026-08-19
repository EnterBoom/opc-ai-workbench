import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { backendStatus, selfSignupAllowed } from "@/lib/backend/supabase.mjs";

export default async function LoginPage({ searchParams }) {
  const status = backendStatus();
  const params = await searchParams;
  const allowSignup = selfSignupAllowed();
  return <main className="page-shell"><div className="shell shell-narrow auth-shell"><Link className="brand-link" href="/"><span className="brand-mark">AI</span><span className="brand-copy"><strong>珠峰 AI Work OS</strong><small>团队账号</small></span></Link><section className="card auth-card"><div className="eyebrow">账号</div><h1>{allowSignup ? "登录或创建账号" : "进入工作台"}</h1><p className="muted">公司同事直接使用飞书身份进入；邮箱验证码作为备用方式。</p>{params?.verified ? <p className="notice">邮箱已验证，请登录。</p> : null}{params?.passwordChanged ? <p className="notice">密码已更新，请使用新密码重新登录。</p> : null}<AuthForm enabled={status.enabled} disabledReason={status.message} allowSignup={allowSignup} /></section></div></main>;
}

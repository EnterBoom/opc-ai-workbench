import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  const enabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return <main className="page-shell"><div className="shell shell-narrow auth-shell"><Link className="brand-link" href="/"><span className="brand-mark">OPC</span><span className="brand-copy"><strong>OPC 协作型工作台</strong><small>邮箱账号框架</small></span></Link><section className="card auth-card"><div className="eyebrow">账号</div><h1>登录或创建个人工作台</h1><p className="muted">每位用户拥有个人工作台，也可以加入团队工作台。</p><AuthForm enabled={enabled} /></section></div></main>;
}

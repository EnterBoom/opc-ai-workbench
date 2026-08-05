import { NextResponse } from "next/server";

export async function POST(request, { params }) {
  const { mode } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: "Supabase 未启用" }, { status: 503 });
  if (!['login', 'signup'].includes(mode)) return NextResponse.json({ error: "无效操作" }, { status: 404 });
  const { email = "", password = "" } = await request.json();
  if (!/^\S+@\S+\.\S+$/.test(email) || String(password).length < 8) return NextResponse.json({ error: "请输入有效邮箱，密码至少 8 位" }, { status: 400 });
  const endpoint = mode === "login" ? "/auth/v1/token?grant_type=password" : "/auth/v1/signup";
  const upstream = await fetch(`${url.replace(/\/$/, "")}${endpoint}`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  const result = await upstream.json();
  if (!upstream.ok) return NextResponse.json({ error: result.msg || result.error_description || "账号操作失败" }, { status: upstream.status });
  const response = NextResponse.json({ ok: true, emailVerificationRequired: mode === "signup" && !result.access_token });
  if (result.access_token) response.cookies.set("opc_access_token", result.access_token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: result.expires_in || 3600 });
  return response;
}

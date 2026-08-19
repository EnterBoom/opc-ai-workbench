import { NextResponse } from "next/server";
import {
  BackendError,
  assertSelfSignupAllowed,
  backendStatus,
  changePasswordWithServiceRole,
  getAuthenticatedUser,
  mustChangePassword,
  refreshAuthSession,
  requestEmailOtp,
  signInWithPassword,
  signOut,
  signUpWithEmail,
  verifyEmailOtp,
  verifyEmailToken
} from "@/lib/backend/supabase.mjs";
import { isSameRequestOrigin } from "@/lib/request-origin.mjs";
import { createFeishuClient, createSupabaseSessionForFeishu, ensureFeishuMember, findDirectoryWorkspace } from "@/lib/feishu-directory.mjs";

function setSession(response, session) {
  if (!session?.access_token) return;
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set("opc_access_token", session.access_token, {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: session.expires_in || 3600
  });
  if (session.refresh_token) {
    response.cookies.set("opc_refresh_token", session.refresh_token, {
      httpOnly: true, sameSite: "strict", secure, path: "/api/auth", maxAge: 60 * 60 * 24 * 30
    });
  }
}

function clearSession(response) {
  response.cookies.set("opc_access_token", "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  response.cookies.set("opc_refresh_token", "", { httpOnly: true, sameSite: "strict", path: "/api/auth", maxAge: 0 });
}

function failure(error) {
  const status = error instanceof BackendError ? error.status : 500;
  return NextResponse.json({ error: error.message || "账号操作失败", code: error.code || "AUTH_OPERATION_FAILED" }, { status });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new BackendError("请求 JSON 无效", 400);
  }
}

export async function POST(request, { params }) {
  try {
    const { mode } = await params;
    if (mode === "signup") assertSelfSignupAllowed();
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    if (!isSameRequestOrigin(request)) throw new BackendError("请求来源无效", 403);

    if (mode === "logout") {
      const token = request.cookies.get("opc_access_token")?.value || "";
      if (token) {
        try { await signOut({ accessToken: token }); } catch {}
      }
      const response = NextResponse.json({ ok: true });
      clearSession(response);
      return response;
    }
    if (mode === "refresh") {
      const refreshToken = request.cookies.get("opc_refresh_token")?.value || "";
      if (!refreshToken) throw new BackendError("登录已过期，请重新登录", 401);
      const session = await refreshAuthSession({ refreshToken });
      const response = NextResponse.json({ ok: true });
      setSession(response, session);
      return response;
    }
    if (mode === "verify") {
      const { tokenHash = "", type = "signup" } = await readJson(request);
      if (!/^[A-Za-z0-9_-]{20,512}$/.test(String(tokenHash)) || !["signup", "email_change", "invite"].includes(type)) {
        throw new BackendError("邮箱验证令牌无效", 400);
      }
      const session = await verifyEmailToken({ tokenHash, type });
      const response = NextResponse.json({ ok: true });
      setSession(response, session);
      return response;
    }
    if (mode === "change-password") {
      const { password = "" } = await readJson(request);
      const accessToken = request.cookies.get("opc_access_token")?.value || "";
      const user = await changePasswordWithServiceRole(accessToken, password);
      try {
        const session = await signInWithPassword({ email: user.email, password });
        const response = NextResponse.json({ ok: true, reloginRequired: false, redirectTo: "/account/workspaces" });
        setSession(response, session);
        return response;
      } catch {
        const response = NextResponse.json({ ok: true, reloginRequired: true, redirectTo: "/login?passwordChanged=1" });
        clearSession(response);
        return response;
      }
    }
    if (mode === "email-otp") {
      const { email = "" } = await readJson(request);
      const cleanEmail = String(email).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) throw new BackendError("请输入有效邮箱", 400);
      await requestEmailOtp({ email: cleanEmail, redirectTo: `${new URL(request.url).origin}/account/workspaces` });
      return NextResponse.json({ ok: true });
    }
    if (mode === "email-otp-verify") {
      const { email = "", token = "" } = await readJson(request);
      const cleanEmail = String(email).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(cleanEmail) || !/^\d{6,8}$/.test(String(token))) throw new BackendError("邮箱或验证码无效", 400);
      const session = await verifyEmailOtp({ email: cleanEmail, token: String(token) });
      const response = NextResponse.json({ ok: true, redirectTo: "/account/workspaces" });
      setSession(response, session);
      return response;
    }
    if (!["login", "signup"].includes(mode)) throw new BackendError("无效操作", 404);

    const { email = "", password = "" } = await readJson(request);
    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail) || String(password).length < 8) {
      throw new BackendError("请输入有效邮箱，密码至少 8 位", 400);
    }
    const result = mode === "login"
      ? await signInWithPassword({ email: cleanEmail, password })
      : await signUpWithEmail({
          email: cleanEmail,
          password,
          redirectTo: `${new URL(request.url).origin}/login?verified=1`
        });
    const response = NextResponse.json({
      ok: true,
      emailVerificationRequired: mode === "signup" && !result?.access_token,
      mustChangePassword: mustChangePassword(result?.user),
      redirectTo: mustChangePassword(result?.user) ? "/account/password" : "/account/workspaces"
    });
    setSession(response, result);
    return response;
  } catch (error) {
    return failure(error);
  }
}

export async function GET(request, { params }) {
  try {
    const { mode } = await params;
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    if (mode === "feishu-start") {
      if (!process.env.FEISHU_APP_ID || !process.env.FEISHU_APP_SECRET) throw new BackendError("飞书登录未配置", 503);
      const state = crypto.randomUUID();
      const origin = String(process.env.OPC_PUBLIC_URL || new URL(request.url).origin).replace(/\/$/, "");
      const redirectUri = `${origin}/api/auth/feishu-callback`;
      const target = new URL("https://accounts.feishu.cn/open-apis/authen/v1/authorize");
      target.searchParams.set("app_id", process.env.FEISHU_APP_ID);
      target.searchParams.set("redirect_uri", redirectUri);
      target.searchParams.set("state", state);
      const response = NextResponse.redirect(target);
      response.cookies.set("opc_feishu_oauth_state", state, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth/feishu-callback", maxAge: 600 });
      return response;
    }
    if (mode === "feishu-callback") {
      const url = new URL(request.url);
      const code = url.searchParams.get("code") || "";
      const state = url.searchParams.get("state") || "";
      if (!code || !state || state !== request.cookies.get("opc_feishu_oauth_state")?.value) throw new BackendError("飞书登录状态无效或已过期", 400);
      const result = await createFeishuClient().authen.v1.accessToken.create({ data: { grant_type: "authorization_code", code } });
      if (result.code || !result.data?.open_id) throw new BackendError(result.msg || "飞书身份验证失败", 401);
      const workspaceId = await findDirectoryWorkspace(result.data.open_id);
      await ensureFeishuMember({ workspaceId, openId: result.data.open_id });
      const session = await createSupabaseSessionForFeishu({ openId: result.data.open_id, mobile: result.data.mobile || "", email: result.data.enterprise_email || result.data.email || "" });
      const response = NextResponse.redirect(new URL("/account/workspaces", request.url));
      response.cookies.delete("opc_feishu_oauth_state");
      setSession(response, session);
      return response;
    }
    if (mode !== "session") throw new BackendError("无效操作", 404);
    const user = await getAuthenticatedUser(request.cookies.get("opc_access_token")?.value || "", { allowPasswordChangeRequired: true });
    return NextResponse.json({ user: { id: user.id, email: user.email, displayName: user.user_metadata?.display_name || "", mustChangePassword: mustChangePassword(user) } });
  } catch (error) {
    return failure(error);
  }
}

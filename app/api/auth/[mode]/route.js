import { NextResponse } from "next/server";
import {
  BackendError,
  assertSelfSignupAllowed,
  backendStatus,
  changePasswordWithServiceRole,
  getAuthenticatedUser,
  mustChangePassword,
  refreshAuthSession,
  signInWithPassword,
  signOut,
  signUpWithEmail,
  verifyEmailToken
} from "@/lib/backend/supabase.mjs";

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

function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = (value) => new URL(value).hostname.replace(/^(localhost|0\.0\.0\.0)$/, "127.0.0.1");
  return host(origin) === host(request.url);
}

export async function POST(request, { params }) {
  try {
    const { mode } = await params;
    if (mode === "signup") assertSelfSignupAllowed();
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    if (!isSameOrigin(request)) throw new BackendError("请求来源无效", 403);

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
    if (mode !== "session") throw new BackendError("无效操作", 404);
    const user = await getAuthenticatedUser(request.cookies.get("opc_access_token")?.value || "", { allowPasswordChangeRequired: true });
    return NextResponse.json({ user: { id: user.id, email: user.email, displayName: user.user_metadata?.display_name || "", mustChangePassword: mustChangePassword(user) } });
  } catch (error) {
    return failure(error);
  }
}

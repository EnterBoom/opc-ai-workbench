import { NextResponse } from "next/server";
import {
  BackendError,
  acceptWorkspaceInvitation,
  backendStatus,
  createTeamWorkspace,
  createWorkspaceInvitation,
  listTeamWorkspaces,
  readWorkspaceSnapshot,
  removeWorkspaceMember,
  setWorkspaceMemberRole
} from "@/lib/backend/supabase.mjs";

function accessToken(request) {
  return request.cookies.get("opc_access_token")?.value || "";
}

function assertSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) throw new BackendError("请求来源无效", 403);
}

function failure(error) {
  const status = error instanceof BackendError ? error.status : 500;
  return NextResponse.json({ error: error.message || "团队后端操作失败" }, { status });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new BackendError("请求 JSON 无效", 400);
  }
}

async function parts(context) {
  return (await context.params).path || [];
}

export async function GET(request, context) {
  try {
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    const path = await parts(context);
    if (path.length === 1 && path[0] === "workspaces") {
      return NextResponse.json({ workspaces: await listTeamWorkspaces(accessToken(request)) });
    }
    if (path.length === 2 && path[0] === "workspaces") {
      return NextResponse.json(await readWorkspaceSnapshot(accessToken(request), path[1]));
    }
    throw new BackendError("团队接口不存在", 404);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request, context) {
  try {
    assertSameOrigin(request);
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    const path = await parts(context);
    const body = await readJson(request);
    if (path.length === 1 && path[0] === "workspaces") {
      return NextResponse.json({ workspaceId: await createTeamWorkspace(accessToken(request), body.name) }, { status: 201 });
    }
    if (path.length === 3 && path[0] === "workspaces" && path[2] === "invitations") {
      const invitation = await createWorkspaceInvitation(accessToken(request), path[1], body.email, body.role);
      return NextResponse.json({ invitation }, { status: 201 });
    }
    if (path.length === 2 && path[0] === "invitations" && path[1] === "accept") {
      return NextResponse.json({ workspaceId: await acceptWorkspaceInvitation(accessToken(request), body.token) });
    }
    throw new BackendError("团队接口不存在", 404);
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request, context) {
  try {
    assertSameOrigin(request);
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    const path = await parts(context);
    if (path.length !== 4 || path[0] !== "workspaces" || path[2] !== "members") {
      throw new BackendError("团队接口不存在", 404);
    }
    const body = await readJson(request);
    await setWorkspaceMemberRole(accessToken(request), path[1], path[3], body.role);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(request, context) {
  try {
    assertSameOrigin(request);
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    const path = await parts(context);
    if (path.length !== 4 || path[0] !== "workspaces" || path[2] !== "members") {
      throw new BackendError("团队接口不存在", 404);
    }
    await removeWorkspaceMember(accessToken(request), path[1], path[3]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

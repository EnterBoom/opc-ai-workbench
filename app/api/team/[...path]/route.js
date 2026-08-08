import { NextResponse } from "next/server";
import {
  BackendError,
  acceptWorkspaceInvitation,
  backendStatus,
  createWorkspaceComment,
  createFeishuBindingCode,
  createTeamWorkspace,
  createWorkspaceInvitation,
  listTeamWorkspaces,
  insertWorkspaceRow,
  markWorkspaceNotificationsRead,
  readWorkspaceSnapshot,
  removeWorkspaceMember,
  setWorkspaceMemberRole,
  provisionWorkspaceMember,
  updateWorkspaceMemberOrg,
  updateWorkspaceRow
} from "@/lib/backend/supabase.mjs";
import {
  acceptAssistantRun,
  enqueueRunnerJob,
  registerWorkspaceRunner,
  revokeWorkspaceRunner
} from "@/lib/backend/runner.mjs";

function accessToken(request) {
  return request.cookies.get("opc_access_token")?.value || "";
}

function assertSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = (value) => new URL(value).hostname.replace(/^(localhost|0\.0\.0\.0)$/, "127.0.0.1");
  if (host(origin) !== host(request.url)) throw new BackendError("请求来源无效", 403);
}

function failure(error) {
  const status = error instanceof BackendError ? error.status : 500;
  return NextResponse.json({ error: error.message || "团队后端操作失败", code: error.code || "TEAM_OPERATION_FAILED" }, { status });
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

function createRow(table, body) {
  if (table === "projects") {
    const name = String(body.name || "").trim().slice(0, 120);
    const goal = String(body.goal || "").trim().slice(0, 600);
    if (!name || !goal) throw new BackendError("项目名称和目标不能为空", 400);
    return { id: crypto.randomUUID(), name, goal, workflow: "operations", status: "active", owner_id: body.owner_id || null, current_stage: "准备中", next_action: "", start_date: body.start_date || null, deadline: body.deadline || null };
  }
  const title = String(body.title || "").trim().slice(0, 180);
  const summary = String(body.summary || "").trim().slice(0, 1200);
  if (!title || !summary) throw new BackendError("任务标题和说明不能为空", 400);
  return { id: crypto.randomUUID(), project_id: body.project_id, title, summary, kind: "general", status: "planned", priority: "normal", assignee_id: body.assignee_id || null, start_date: body.start_date || null, end_date: body.end_date || null };
}

function updatePatch(table, body) {
  if (table === "projects") return { owner_id: body.owner_id || null };
  if (!["inbox", "planned", "in_progress", "waiting", "review", "done"].includes(body.status)) {
    throw new BackendError("任务状态无效", 400);
  }
  return { status: body.status, assignee_id: body.assignee_id || null };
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
    if (path.length === 4 && path[0] === "workspaces" && path[2] === "members" && path[3] === "provision") {
      return NextResponse.json(await provisionWorkspaceMember(accessToken(request), path[1], body), { status: 201 });
    }
    if (path.length === 3 && path[0] === "workspaces" && ["projects", "tasks"].includes(path[2])) {
      const rows = await insertWorkspaceRow(accessToken(request), path[2], path[1], createRow(path[2], body));
      return NextResponse.json({ row: rows?.[0] || rows }, { status: 201 });
    }
    if (path.length === 3 && path[0] === "workspaces" && path[2] === "comments") {
      const comment = await createWorkspaceComment(accessToken(request), path[1], body);
      return NextResponse.json({ comment }, { status: 201 });
    }
    if (path.length === 3 && path[0] === "workspaces" && path[2] === "feishu-binding-code") {
      return NextResponse.json({ binding: await createFeishuBindingCode(accessToken(request), path[1]) }, { status: 201 });
    }
    if (path.length === 2 && path[0] === "invitations" && path[1] === "accept") {
      return NextResponse.json({ workspaceId: await acceptWorkspaceInvitation(accessToken(request), body.token) });
    }
    if (path.length === 3 && path[0] === "workspaces" && path[2] === "runners") {
      return NextResponse.json({ runner: await registerWorkspaceRunner(accessToken(request), path[1], body.name) }, { status: 201 });
    }
    if (path.length === 3 && path[0] === "workspaces" && path[2] === "runner-jobs") {
      return NextResponse.json({ job: await enqueueRunnerJob(accessToken(request), path[1], body) }, { status: 201 });
    }
    if (path.length === 5 && path[0] === "workspaces" && path[2] === "assistant-runs" && path[4] === "accept") {
      return NextResponse.json({ run: await acceptAssistantRun(accessToken(request), path[1], path[3]) });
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
    if (path.length === 3 && path[0] === "workspaces" && path[2] === "notifications") {
      const body = await readJson(request);
      await markWorkspaceNotificationsRead(accessToken(request), path[1], Array.isArray(body.ids) ? body.ids : []);
      return NextResponse.json({ ok: true });
    }
    const body = await readJson(request);
    if (path.length === 4 && path[0] === "workspaces" && path[2] === "members") {
      await setWorkspaceMemberRole(accessToken(request), path[1], path[3], body.role);
      return NextResponse.json({ ok: true });
    }
    if (path.length === 5 && path[0] === "workspaces" && path[2] === "members" && path[4] === "org") {
      await updateWorkspaceMemberOrg(accessToken(request), path[1], path[3], {
        department_id: body.departmentId || null,
        manager_id: body.managerId || null,
        position_title: body.positionTitle || ""
      });
      return NextResponse.json({ ok: true });
    }
    if (path.length === 4 && path[0] === "workspaces" && ["projects", "tasks"].includes(path[2])) {
      const rows = await updateWorkspaceRow(accessToken(request), path[2], path[1], path[3], updatePatch(path[2], body));
      return NextResponse.json({ row: rows?.[0] || rows });
    }
    throw new BackendError("团队接口不存在", 404);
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
    if (path.length === 4 && path[0] === "workspaces" && path[2] === "runners") {
      await revokeWorkspaceRunner(accessToken(request), path[1], path[3]);
      return NextResponse.json({ ok: true });
    }
    if (path.length === 4 && path[0] === "workspaces" && path[2] === "members") {
      await removeWorkspaceMember(accessToken(request), path[1], path[3]);
      return NextResponse.json({ ok: true });
    }
    throw new BackendError("团队接口不存在", 404);
  } catch (error) {
    return failure(error);
  }
}

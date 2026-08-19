import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { BackendError, assertWorkspaceAccess, supabaseRequest } from "@/lib/backend/supabase.mjs";

function failure(error) {
  return NextResponse.json({ error: error.message || "销售助手暂时不可用" }, { status: error instanceof BackendError ? error.status : 500 });
}

export async function GET(request) {
  try {
    const baseUrl = process.env.SALES_ASSISTANT_URL;
    const secret = process.env.SALES_ASSISTANT_SIGNING_SECRET;
    if (!baseUrl || !secret) throw new BackendError("销售助手尚未配置", 503);
    const workspaceId = request.nextUrl.searchParams.get("team") || "";
    const projectId = request.nextUrl.searchParams.get("project") || "";
    const accessToken = request.cookies.get("opc_access_token")?.value || "";
    const access = await assertWorkspaceAccess(accessToken, workspaceId);
    const projects = await supabaseRequest(`/rest/v1/projects?${new URLSearchParams({ select: "id,name", id: `eq.${projectId}`, workspace_id: `eq.${workspaceId}`, limit: "1" })}`, { token: accessToken });
    if (!projects?.length) throw new BackendError("项目不存在或不属于当前 Workspace", 404);
    const payload = Buffer.from(JSON.stringify({ workspaceId, projectId, projectName: projects[0].name, userId: access.user.id, userName: access.user.user_metadata?.display_name || "Work OS 成员", exp: Math.floor(Date.now() / 1000) + 300 })).toString("base64url");
    const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    const target = new URL(baseUrl);
    target.searchParams.set("workos_context", payload);
    target.searchParams.set("workos_sig", signature);
    return NextResponse.redirect(target);
  } catch (error) {
    return failure(error);
  }
}

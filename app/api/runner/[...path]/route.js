import { NextResponse } from "next/server";
import { BackendError, backendStatus } from "@/lib/backend/supabase.mjs";
import { claimRunnerJob, completeRunnerJob, renewRunnerJob } from "@/lib/backend/runner.mjs";

function failure(error) {
  const status = error instanceof BackendError ? error.status : 500;
  return NextResponse.json({ error: error.message || "Runner 操作失败" }, { status });
}

function bearerToken(request) {
  const match = request.headers.get("authorization")?.match(/^Bearer ([0-9a-f]{64})$/i);
  if (!match) throw new BackendError("Runner token 无效", 401);
  return match[1];
}

async function readJson(request) {
  const raw = await request.text();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new BackendError("请求 JSON 无效", 400);
  }
}

export async function POST(request, context) {
  try {
    const status = backendStatus();
    if (!status.enabled) throw new BackendError(status.message, 503);
    const path = (await context.params).path || [];
    const body = await readJson(request);
    const token = bearerToken(request);
    if (path.length === 1 && path[0] === "claim") {
      return NextResponse.json(await claimRunnerJob(token, body.leaseSeconds));
    }
    if (path.length === 2 && path[1] === "renew") {
      return NextResponse.json(await renewRunnerJob(token, path[0], body.leaseToken, body.leaseSeconds));
    }
    if (path.length === 2 && path[1] === "complete") {
      return NextResponse.json(await completeRunnerJob(token, path[0], body));
    }
    throw new BackendError("Runner 接口不存在", 404);
  } catch (error) {
    return failure(error);
  }
}

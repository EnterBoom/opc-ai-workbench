import { executeRunnerJob } from "../lib/runner.mjs";

const endpoint = String(process.env.OPC_RUNNER_ENDPOINT || "").replace(/\/$/, "");
const token = process.env.OPC_RUNNER_TOKEN || "";
const leaseSeconds = Math.max(30, Math.min(900, Number(process.env.OPC_RUNNER_LEASE_SECONDS || 120)));
const pollMs = Math.max(1000, Number(process.env.OPC_RUNNER_POLL_MS || 5000));

if (!/^https?:\/\//.test(endpoint) || !/^[0-9a-f]{64}$/i.test(token)) {
  console.error("Runner 未启用：需要合法的 OPC_RUNNER_ENDPOINT 和可撤销 OPC_RUNNER_TOKEN。");
  process.exit(2);
}

const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
let stopping = false;
process.once("SIGINT", () => { stopping = true; });
process.once("SIGTERM", () => { stopping = true; });

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloudSafeError(error) {
  return String(error?.message || error || "Runner 执行失败")
    .replace(/(['"])(?:\/[\s\S]*?|[A-Za-z]:\\[\s\S]*?)\1/g, "$1[本机路径]$1")
    .slice(0, 1000);
}

async function post(path, body) {
  const response = await fetch(`${endpoint}${path}`, { method: "POST", headers, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.error || `Runner API ${response.status}`);
  return result;
}

while (!stopping) {
  let job;
  try {
    job = await post("/claim", { leaseSeconds });
  } catch (error) {
    console.error(`[runner] 领取失败：${error.message}`);
    await wait(pollMs);
    continue;
  }
  if (!job?.id) {
    await wait(pollMs);
    continue;
  }

  let renewing = false;
  const heartbeat = setInterval(async () => {
    if (renewing) return;
    renewing = true;
    try {
      await post(`/${job.id}/renew`, { leaseToken: job.leaseToken, leaseSeconds });
    } catch (error) {
      console.error(`[runner] ${job.id} 续租失败：${error.message}`);
    } finally {
      renewing = false;
    }
  }, Math.max(5000, Math.floor(leaseSeconds * 1000 / 3)));

  const completionKey = `${job.idempotencyKey}:${job.attempt}`;
  try {
    const result = await executeRunnerJob(job, {
      knowledgeRoot: process.env.OPC_RUNNER_KNOWLEDGE_ROOT,
      knowledgeMapPath: process.env.OPC_RUNNER_KNOWLEDGE_MAP
    });
    await post(`/${job.id}/complete`, {
      leaseToken: job.leaseToken,
      completionKey,
      status: "proposed",
      result
    });
    console.log(`[runner] ${job.id} 候选产物已回传，等待人工采用。`);
  } catch (error) {
    try {
      const response = await post(`/${job.id}/complete`, {
        leaseToken: job.leaseToken,
        completionKey,
        status: "failed",
        error: cloudSafeError(error)
      });
      console.error(`[runner] ${job.id} 执行失败，状态：${response.status || "unknown"}`);
    } catch (reportError) {
      console.error(`[runner] ${job.id} 失败回传未被接受：${reportError.message}`);
    }
  } finally {
    clearInterval(heartbeat);
  }
}

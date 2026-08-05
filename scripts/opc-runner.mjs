const endpoint = process.env.OPC_RUNNER_ENDPOINT;
const token = process.env.OPC_RUNNER_TOKEN;
if (!endpoint || !token) {
  console.error("Runner 未启用：需要 OPC_RUNNER_ENDPOINT 和可撤销的 OPC_RUNNER_TOKEN。");
  process.exit(2);
}
const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
for (;;) {
  const response = await fetch(`${endpoint.replace(/\/$/, "")}/claim`, { method: "POST", headers });
  if (!response.ok) throw new Error(`领取任务失败：${response.status}`);
  const job = await response.json();
  if (!job?.id) { await new Promise((resolve) => setTimeout(resolve, 5000)); continue; }
  // ponytail: runner only proves lease/idempotent polling; plug in local Codex after the cloud claim API is configured.
  await fetch(`${endpoint.replace(/\/$/, "")}/${job.id}/complete`, { method: "POST", headers, body: JSON.stringify({ idempotencyKey: job.idempotencyKey, status: "failed", error: "本地 Codex 执行器尚未配置" }) });
}

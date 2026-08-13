import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const port = 3002;
const localUrl = `http://127.0.0.1:${port}`;
let server;
let tunnel;
let stopping = false;

function commandExists(command, args) {
  return spawnSync(command, args, { stdio: "ignore" }).status === 0;
}

async function waitFor(url, timeoutMs, isAlive = () => true) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!isAlive()) throw new Error(`进程已退出：${url}`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2_000) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`服务未在 ${Math.round(timeoutMs / 1000)} 秒内就绪：${url}`);
}

async function waitForPublic(url, timeoutMs, isAlive) {
  const host = new URL(url).hostname;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!isAlive()) throw new Error(`进程已退出：${url}`);
    const lookup = spawnSync("dig", ["+short", host, "@1.1.1.1"], { encoding: "utf8" });
    const ip = lookup.stdout?.split("\n").find((value) => /^\d{1,3}(\.\d{1,3}){3}$/.test(value));
    const check = ip && spawnSync("curl", ["--noproxy", "*", "--resolve", `${host}:443:${ip}`, "--fail", "--silent", "--max-time", "3", url], { stdio: "ignore" });
    if (check?.status === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`服务未在 ${Math.round(timeoutMs / 1000)} 秒内就绪：${url}`);
}

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  tunnel?.kill("SIGTERM");
  server?.kill("SIGTERM");
  setTimeout(() => process.exit(code), 500).unref();
}

process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));

async function startTunnel(serverAlive) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const logPath = path.join(os.tmpdir(), `opc-company-test-${process.pid}-${attempt}.log`);
    let alive = true;
    tunnel = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--logfile", logPath, "--url", localUrl], { stdio: "ignore" });
    tunnel.once("exit", () => { alive = false; });
    try {
      let publicUrl = "";
      const deadline = Date.now() + 45_000;
      while (!publicUrl && Date.now() < deadline) {
        if (!alive) throw new Error("Cloudflare Tunnel 提前退出。");
        const log = fs.existsSync(logPath) ? fs.readFileSync(logPath, "utf8") : "";
        publicUrl = log.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0] || "";
        if (!publicUrl) await new Promise((resolve) => setTimeout(resolve, 500));
      }
      if (!publicUrl) throw new Error("Cloudflare Tunnel 启动超时。");
      await waitForPublic(`${publicUrl}/api/health`, 30_000, () => serverAlive() && alive);
      fs.rmSync(logPath, { force: true });
      return publicUrl;
    } catch (error) {
      const log = fs.existsSync(logPath) ? fs.readFileSync(logPath, "utf8").slice(-8_000) : "";
      fs.rmSync(logPath, { force: true });
      lastError = new Error(`第 ${attempt} 次 Quick Tunnel 未就绪：${error.message}\n${log}`);
      tunnel.kill("SIGTERM");
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
  }
  throw lastError;
}

try {
  if (!commandExists("cloudflared", ["--version"])) {
    throw new Error("未找到 cloudflared，请先执行：brew install cloudflared");
  }

  try {
    const response = await fetch(`${localUrl}/api/health`, { signal: AbortSignal.timeout(1_000) });
    if (response.ok) throw new Error(`端口 ${port} 已有 OPC 在运行，请先停止后重试。`);
  } catch (error) {
    if (error.message.includes("已有 OPC")) throw error;
  }

  const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
  if (build.status !== 0) throw new Error("OPC 生产构建失败。");

  const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
  let serverLog = "";
  let serverAlive = true;
  server = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)], {
    stdio: ["ignore", "pipe", "pipe"]
  });
  server.once("exit", () => { serverAlive = false; });
  server.stdout.on("data", (chunk) => { serverLog = `${serverLog}${chunk}`.slice(-4_000); });
  server.stderr.on("data", (chunk) => { serverLog = `${serverLog}${chunk}`.slice(-4_000); });
  await waitFor(`${localUrl}/api/health`, 30_000, () => serverAlive);

  const publicUrl = await startTunnel(() => serverAlive).catch((error) => {
    throw new Error(`${error.message}\nOPC:\n${serverLog}`);
  });

  console.log(`
========================================
OPC Company Test Environment

Local:
${localUrl}

Company Access:
${publicUrl}

Status:
OPC       RUNNING
Tunnel    RUNNING

Press Ctrl+C to stop.
========================================`);

  await new Promise((resolve) => {
    server.once("exit", (code) => {
      if (!stopping) process.exitCode = code || 1;
      resolve();
    });
    tunnel.once("exit", (code) => {
      if (!stopping) process.exitCode = code || 1;
      resolve();
    });
  });
  stop(process.exitCode || 0);
} catch (error) {
  console.error(`\nCOMPANY TEST FAILED\n${error.message}`);
  stop(1);
}

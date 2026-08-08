import { readFile, unlink } from "node:fs/promises";
import path from "node:path";

const supabaseUrl = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "");
const ack = String(process.env.OPC_DEMO_ACK || "");
const stateFileArg = process.argv[2];

if (!supabaseUrl) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
if (!serviceRoleKey) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY. Keep this secret local; never commit it.");
if (ack !== "I_UNDERSTAND_THIS_DELETES_CLOUD_DEMO_DATA") {
  throw new Error("Set OPC_DEMO_ACK=I_UNDERSTAND_THIS_DELETES_CLOUD_DEMO_DATA before cleanup.");
}
if (!stateFileArg) throw new Error("Usage: node scripts/cloud-demo-cleanup.mjs tmp/opc-cloud-demo-<runId>.json");

const stateFile = path.resolve(process.cwd(), stateFileArg);
const state = JSON.parse(await readFile(stateFile, "utf8"));
if (!state.runId || !Array.isArray(state.accounts)) throw new Error("Invalid demo state file");

function headers(extra = {}) {
  return {
    apikey: serviceRoleKey,
    authorization: `Bearer ${serviceRoleKey}`,
    "content-type": "application/json",
    ...extra
  };
}

async function request(endpoint, { method = "GET", body } = {}) {
  const response = await fetch(`${supabaseUrl}${endpoint}`, {
    method,
    headers: headers(),
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${endpoint} failed (${response.status}): ${text}`);
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

const userIds = state.accounts.map((account) => account.id).filter(Boolean);

if (state.workspaceId) {
  await request(`/rest/v1/workspaces?id=eq.${encodeURIComponent(state.workspaceId)}`, { method: "DELETE" });
}

if (userIds.length) {
  const inList = userIds.join(",");
  await request(`/rest/v1/workspaces?owner_id=in.(${inList})`, { method: "DELETE" });
}

for (const account of state.accounts) {
  if (!account.id) continue;
  await request(`/auth/v1/admin/users/${encodeURIComponent(account.id)}`, { method: "DELETE" });
}

await unlink(stateFile).catch(() => {});
console.log(`Cloud demo ${state.runId} cleaned successfully.`);

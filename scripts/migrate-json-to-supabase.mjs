import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = process.cwd();
const apply = process.argv.includes("--apply");
const files = [path.join(root, "data", "opc", "workspace.json")];
const workspaceRoot = path.join(root, "data", "workspaces");
try {
  for (const name of await fs.readdir(workspaceRoot)) files.push(path.join(workspaceRoot, name, "opc.json"));
} catch {}
const rows = [];
const bundles = [];
for (const file of files) {
  try {
    const state = JSON.parse(await fs.readFile(file, "utf8"));
    if (state.workspace?.accountType === "demo") continue;
    bundles.push({ file, state });
    rows.push({ workspace: state.workspace?.id || path.basename(path.dirname(file)), projects: state.projects?.length || 0, tasks: state.tasks?.length || 0, runs: state.runs?.length || 0, knowledgeBodies: 0, absolutePaths: 0 });
  } catch {}
}
const report = { mode: apply ? "apply" : "dry-run", backupRequired: true, uploadsPrivateKnowledge: false, uploadsAbsolutePaths: false, uploadsDemoData: false, workspaces: rows };
if (!apply) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ownerId = process.env.OPC_MIGRATION_OWNER_ID;
if (!url || !key || !/^[0-9a-f-]{36}$/i.test(ownerId || "")) throw new Error("迁移未执行：需要 Supabase URL、service role key 和 OPC_MIGRATION_OWNER_ID。 ");
const uuid = (namespace, value) => {
  const hex = crypto.createHash("sha256").update(`${namespace}:${value}`).digest("hex").slice(0, 32).split("");
  hex[12] = "4"; hex[16] = ((parseInt(hex[16], 16) & 3) | 8).toString(16);
  return `${hex.slice(0, 8).join("")}-${hex.slice(8, 12).join("")}-${hex.slice(12, 16).join("")}-${hex.slice(16, 20).join("")}-${hex.slice(20).join("")}`;
};
const upsert = async (table, body, conflict = "id") => {
  if (!body.length) return;
  const response = await fetch(`${url}/rest/v1/${table}?on_conflict=${conflict}`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${table} 迁移失败：${response.status} ${await response.text()}`);
};
const backupDir = path.join(root, "data", "migration-backups", new Date().toISOString().replace(/[:.]/g, "-"));
await fs.mkdir(backupDir, { recursive: true });
for (const bundle of bundles) await fs.copyFile(bundle.file, path.join(backupDir, `${bundle.state.workspace?.id || path.basename(path.dirname(bundle.file))}.json`));
for (const { state } of bundles) {
  const sourceWorkspaceId = state.workspace?.id || "vanya";
  const workspaceId = uuid("workspace", sourceWorkspaceId);
  const projectId = (id) => uuid(`${workspaceId}:project`, id);
  const taskId = (id) => uuid(`${workspaceId}:task`, id);
  await upsert("workspaces", [{ id: workspaceId, name: state.workspace?.name || sourceWorkspaceId, owner_id: ownerId }]);
  await upsert("workspace_members", [{ workspace_id: workspaceId, user_id: ownerId, role: "owner" }], "workspace_id,user_id");
  await upsert("projects", (state.projects || []).map((item) => ({ id: projectId(item.id), workspace_id: workspaceId, name: item.name, goal: item.goal, workflow: item.workflow || "operations", status: item.status, owner_id: ownerId, current_stage: item.currentStage || "", next_action: item.nextAction || "", start_date: item.startDate || null, deadline: item.deadline || null, closeout_summary: item.closeoutSummary || "", closeout_snapshot: item.closeoutSnapshot || null, completed_at: item.completedAt || null })));
  await upsert("tasks", (state.tasks || []).map((item) => ({ id: taskId(item.id), workspace_id: workspaceId, project_id: projectId(item.projectId), title: item.title, summary: item.summary || "", kind: item.kind || "general", status: item.status, priority: item.priority || "normal", start_date: item.startDate || null, end_date: item.endDate || item.dueAt || null, assignee_id: item.assigneeId ? ownerId : null })));
  await upsert("task_metrics", (state.tasks || []).flatMap((task) => (task.metrics || []).map((item) => ({ id: uuid(`${workspaceId}:metric`, item.id), workspace_id: workspaceId, task_id: taskId(task.id), name: item.name, operator: item.operator || "gte", target_value: item.targetValue, actual_value: item.actualValue, unit: item.unit || "" }))));
  await upsert("task_checklist", (state.tasks || []).flatMap((task) => (task.checklist || []).map((item) => ({ id: uuid(`${workspaceId}:check`, item.id), workspace_id: workspaceId, task_id: taskId(task.id), title: item.title, done: Boolean(item.done), completed_at: item.completedAt || null }))));
  await upsert("task_dependencies", (state.taskDependencies || []).map((item) => ({ id: uuid(`${workspaceId}:dependency`, item.id), workspace_id: workspaceId, predecessor_task_id: taskId(item.predecessorTaskId), successor_task_id: taskId(item.successorTaskId), type: item.type || "FS", lag_days: item.lagDays || 0 })));
}
console.log(JSON.stringify({ ...report, backupDir, completed: true }, null, 2));

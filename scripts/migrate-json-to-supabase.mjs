import { promises as fs } from "node:fs";
import path from "node:path";
import { buildMigrationRows, inspectMigrationState, stableUuid } from "../lib/backend/migration.mjs";

const root = process.cwd();
const apply = process.argv.includes("--apply");
const sources = [{
  opcFile: path.join(root, "data", "opc", "workspace.json"),
  metadataFile: ""
}];
const workspaceRoot = path.join(root, "data", "workspaces");
try {
  for (const name of await fs.readdir(workspaceRoot)) {
    sources.push({
      opcFile: path.join(workspaceRoot, name, "opc.json"),
      metadataFile: path.join(workspaceRoot, name, "workspace.json")
    });
  }
} catch {}

const bundles = [];
const inspections = [];
for (const source of sources) {
  try {
    const state = JSON.parse(await fs.readFile(source.opcFile, "utf8"));
    let metadata = {};
    try { metadata = JSON.parse(await fs.readFile(source.metadataFile, "utf8")); } catch {}
    const sourceWorkspaceId = state.workspace?.id || path.basename(path.dirname(source.opcFile));
    const accountType = metadata.workspace?.accountType || state.workspace?.accountType || "personal";
    const inspection = inspectMigrationState(state, sourceWorkspaceId, accountType);
    inspections.push(inspection);
    if (inspection.eligible) bundles.push({ ...source, state, sourceWorkspaceId, inspection });
  } catch {}
}

const report = {
  mode: apply ? "apply" : "dry-run",
  backupRequiredBeforeUpload: true,
  idempotency: "deterministic UUID + upsert",
  privacy: {
    uploadsPrivateKnowledge: false,
    uploadsRuns: false,
    uploadsComments: false,
    uploadsNotifications: false,
    uploadsAbsolutePaths: false,
    uploadsDemoData: false
  },
  skippedDemoWorkspaces: inspections.filter((inspection) => !inspection.eligible).length,
  workspaces: inspections
};
if (!apply) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ownerId = process.env.OPC_MIGRATION_OWNER_ID;
if (!url || !key || !/^[0-9a-f-]{36}$/i.test(ownerId || "")) {
  throw new Error("迁移未执行：需要 Supabase URL、service role key 和 OPC_MIGRATION_OWNER_ID。");
}

const backupDir = path.join(root, "data", "migration-backups", new Date().toISOString().replace(/[:.]/g, "-"));
await fs.mkdir(backupDir, { recursive: true });
for (const bundle of bundles) {
  const target = path.join(backupDir, stableUuid("backup", bundle.sourceWorkspaceId));
  await fs.mkdir(target, { recursive: true });
  await fs.copyFile(bundle.opcFile, path.join(target, "opc.json"));
  if (bundle.metadataFile) {
    try { await fs.copyFile(bundle.metadataFile, path.join(target, "workspace.json")); } catch {}
  }
}

const upsert = async (table, body, conflict = "id") => {
  if (!body.length) return;
  const response = await fetch(`${url}/rest/v1/${table}?on_conflict=${conflict}`, {
    method: "POST",
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      prefer: "resolution=merge-duplicates,return=minimal"
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`${table} 迁移失败：${response.status} ${await response.text()}`);
};

for (const bundle of bundles) {
  const rows = buildMigrationRows(bundle.state, bundle.sourceWorkspaceId, ownerId);
  await upsert("workspaces", rows.workspaces);
  await upsert("workspace_members", rows.workspace_members, "workspace_id,user_id");
  for (const table of ["projects", "tasks", "task_metrics", "task_checklist", "task_dependencies"]) {
    await upsert(table, rows[table]);
  }
}
console.log(JSON.stringify({ ...report, backupDir: path.relative(root, backupDir), completed: true }, null, 2));

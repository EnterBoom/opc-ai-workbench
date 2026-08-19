import { createFeishuClient, syncFeishuDirectory } from "../lib/feishu-directory.mjs";

const workspaceId = process.argv.find((arg) => arg.startsWith("--workspace="))?.split("=")[1] || process.env.FEISHU_TEAM_WORKSPACE_ID || "";
if (!workspaceId) {
  console.error("缺少 --workspace=<team workspace id> 或 FEISHU_TEAM_WORKSPACE_ID");
  process.exit(2);
}
const result = await syncFeishuDirectory({ workspaceId, client: createFeishuClient() });
console.log(`飞书通讯录同步完成：部门 ${result.departments}，员工 ${result.users}，已映射账号 ${result.mapped}。`);

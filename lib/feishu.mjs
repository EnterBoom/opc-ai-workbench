import {
  completeTaskByReference,
  createIntakeDraft,
  getOpcDashboard,
  waitTaskByReference
} from "./opc.mjs";

export function parseFeishuCommand(rawText) {
  const text = String(rawText || "").replace(/^@_user_\d+\s*/, "").trim();
  if (!text) return { type: "help" };
  if (/^(帮助|help|怎么用)$/i.test(text)) return { type: "help" };
  if (/^(绑定工作台|绑定)$/i.test(text)) return { type: "bind" };
  let match = /^绑定工作台[：:\s]+([A-Fa-f0-9]{12})$/i.exec(text);
  if (match) return { type: "bind", code: match[1] };
  if (/^(今日任务|今天做什么|今天的任务|日报)$/i.test(text)) return { type: "today" };
  match = /^(?:完成|已完成)[：:\s]+(.+)$/i.exec(text);
  if (match) return { type: "complete", reference: match[1].trim() };
  match = /^(?:等待|阻塞)[：:\s]+([^|｜]+?)\s*[|｜]\s*(.+)$/i.exec(text);
  if (match) return { type: "wait", reference: match[1].trim(), blocker: match[2].trim() };
  match = /^(?:记录|记一下)[：:\s]+([\s\S]+)$/i.exec(text);
  if (match) return { type: "record", content: match[1].trim() };
  // 未识别的自由文本默认进入待提交草稿，不猜改任务、不进正式知识库
  return { type: "record", content: text };
}

function taskLine(task, project, index) {
  const date = task.dueAt ? ` · ${task.dueAt}` : "";
  return `${index + 1}. [${task.id.slice(0, 6)}] ${task.title}\n   ${project?.name || "未归属项目"}${date}`;
}

export async function formatFeishuDailyBrief(workspaceId = "") {
  const { state, today } = await getOpcDashboard(workspaceId);
  const due = [...today.overdue, ...today.dueToday];
  const recommended = today.recommended.filter((task) => !due.some((item) => item.id === task.id));
  const tasks = [...due, ...recommended, ...today.waiting].filter((task, index, all) => all.findIndex((item) => item.id === task.id) === index).slice(0, 8);
  const lines = tasks.length
    ? tasks.map((task, index) => taskLine(task, state.projects.find((project) => project.id === task.projectId), index))
    : ["今天没有待推进任务。"];
  const closing = state.projects.filter((project) => project.status === "closing");
  return [
    `今日工作 · ${new Date().toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}`,
    "",
    ...lines,
    ...(closing.length ? ["", `另有 ${closing.length} 个项目待收尾复盘。`] : []),
    "",
    "回复：完成 任务名｜等待 任务名 | 原因｜记录：一段原始想法"
  ].join("\n");
}

export async function executeFeishuCommand(command, workspaceId = "") {
  if (["help", "bind"].includes(command.type)) {
    return "已连接 OPC 工作台。\n\n可用命令：\n今日任务\n完成 任务名或编号\n等待 任务名 | 原因\n记录：一段原始想法\n直接发一段话也会自动保存为待提交记录。";
  }
  if (command.type === "today") return formatFeishuDailyBrief(workspaceId);
  if (command.type === "complete") {
    const { task, project } = await completeTaskByReference(command.reference, workspaceId);
    return `已完成：${task.title}${project?.status === "closing" ? `\n项目“${project.name}”的任务已全部完成，已进入待收尾。` : ""}`;
  }
  if (command.type === "wait") {
    const task = await waitTaskByReference(command.reference, command.blocker, workspaceId);
    return `已设为等待：${task.title}\n原因：${task.blocker}`;
  }
  if (command.type === "record") {
    const title = `飞书记录：${command.content.replace(/\s+/g, " ").slice(0, 32)}`;
    await createIntakeDraft({ title, content: command.content, sourcePath: "飞书机器人", kind: "feishu_capture" }, workspaceId);
    return "已保存为知识待提交草稿；正式知识库尚未修改。";
  }
  return "我还不能可靠判断这句话要改哪个任务。请使用：\n今日任务\n完成 任务名\n等待 任务名 | 原因\n记录：一段原始想法";
}

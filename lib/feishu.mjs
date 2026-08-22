import {
  completeTaskByReference,
  createIntakeDraft,
  getOpcDashboard,
  waitTaskByReference,
} from "./opc.mjs";
import {
  isDailyPlanCorrection,
  looksLikeDailyPlan,
} from "./role-work-loop.mjs";

export function parseFeishuCommand(rawText) {
  const text = String(rawText || "")
    .replace(/^@_user_\d+\s*/, "")
    .trim();
  if (!text) return { type: "help" };
  if (/^(帮助|help|怎么用|你能做什么)$/i.test(text)) return { type: "help" };
  if (/^(绑定工作台|绑定)$/i.test(text)) return { type: "bind" };
  let match = /^绑定工作台[：:\s]+([A-Fa-f0-9]{12})$/i.exec(text);
  if (match) return { type: "bind", code: match[1] };
  if (/^(今日任务|今天做什么|今天的任务|今天工作|今日工作)$/i.test(text))
    return { type: "today" };
  if (/^(今日计划|日报)$/i.test(text))
    return { type: "report_draft", reportType: "daily_plan" };
  if (/^(周报|本周周报|这周周报)$/i.test(text))
    return { type: "report_draft", reportType: "weekly" };
  if (/^(双周报|本双周报)$/i.test(text))
    return { type: "report_draft", reportType: "biweekly" };
  if (/^(确认今日计划|确认日报)$/i.test(text))
    return { type: "confirm_daily_plan" };
  if (
    /^(?:(?:嗯+|对|是的)[，,\s]*)?(?:确认(?:无误|吧)?|没问题(?:[，,\s]*可以)?|可以(?:确认)?|好的?|行|就这样)[。！!~～]*$/i.test(
      text,
    )
  )
    return { type: "confirm_context" };
  match = /^提交(?:今日计划|日报)[：:\s]+([\s\S]+)$/i.exec(text);
  if (match)
    return {
      type: "report_submit",
      reportType: "daily_plan",
      content: match[1].trim(),
    };
  match = /^修改(?:今日计划|日报)[：:\s]+([\s\S]+)$/i.exec(text);
  if (match)
    return {
      type: "report_revise",
      reportType: "daily_plan",
      content: match[1].trim(),
    };
  match = /^提交周报[：:\s]+([\s\S]+)$/i.exec(text);
  if (match)
    return {
      type: "report_submit",
      reportType: "weekly",
      content: match[1].trim(),
    };
  match = /^提交双周报[：:\s]+([\s\S]+)$/i.exec(text);
  if (match)
    return {
      type: "report_submit",
      reportType: "biweekly",
      content: match[1].trim(),
    };
  if (/^(确认进度|进度确认)$/i.test(text)) return { type: "confirm_progress" };
  match = /^修改进度[：:\s]+([\s\S]+)$/i.exec(text);
  if (match) return { type: "revise_progress", content: match[1].trim() };
  if (isDailyPlanCorrection(text)) return { type: "daily_plan_correction" };
  if (looksLikeDailyPlan(text))
    return { type: "daily_plan_text", content: text };
  if (/^(复盘|本周复盘|工作复盘)$/i.test(text)) return { type: "review" };
  match = /^(?:完成|已完成)[：:\s]+(.+)$/i.exec(text);
  if (match) return { type: "complete", reference: match[1].trim() };
  match = /^(?:等待|阻塞)[：:\s]+([^|｜]+?)\s*[|｜]\s*(.+)$/i.exec(text);
  if (match)
    return {
      type: "wait",
      reference: match[1].trim(),
      blocker: match[2].trim(),
    };
  match = /^(?:记录|记一下|工作记录)[：:\s]+([\s\S]+)$/i.exec(text);
  if (match) return { type: "record", content: match[1].trim() };
  // 自由文本默认沉淀为个人工作记录；不猜测任务状态、不自动修改正式知识。
  return { type: "record", content: text };
}

function taskLine(task, project, index) {
  const date = task.dueAt ? ` · ${task.dueAt}` : "";
  return `${index + 1}. [${task.id.slice(0, 6)}] ${task.title}\n   ${project?.name || "未归属项目"}${date}`;
}

function helpText() {
  return [
    "我是珠峰 AI 工作助理。",
    "",
    "你可以直接把今天的工作、进展、问题和想法发给我，我会先保存为个人工作记录。",
    "",
    "当前可用：",
    "今日工作 / 日报",
    "修改日报：修订后的完整内容",
    "确认今日计划（确认系统整理出的新任务）",
    "完成 任务名或编号",
    "等待 任务名 | 原因",
    "记录：一段工作进展",
    "",
    "周报和 AI 复盘入口已预留，当前版本还未正式启用。",
  ].join("\n");
}

export async function formatFeishuDailyBrief(workspaceId = "") {
  const { state, today } = await getOpcDashboard(workspaceId);
  const due = [...today.overdue, ...today.dueToday];
  const recommended = today.recommended.filter(
    (task) => !due.some((item) => item.id === task.id),
  );
  const tasks = [...due, ...recommended, ...today.waiting]
    .filter(
      (task, index, all) =>
        all.findIndex((item) => item.id === task.id) === index,
    )
    .slice(0, 8);
  const lines = tasks.length
    ? tasks.map((task, index) =>
        taskLine(
          task,
          state.projects.find((project) => project.id === task.projectId),
          index,
        ),
      )
    : [
        "今天没有待推进任务。你也可以直接把今天做过的事发给我，我会帮你留下一条工作记录。",
      ];
  const closing = state.projects.filter(
    (project) => project.status === "closing",
  );
  return [
    `今日工作 · ${new Date().toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}`,
    "",
    ...lines,
    ...(closing.length
      ? ["", `另有 ${closing.length} 个项目待收尾复盘。`]
      : []),
    "",
    "直接发工作进展即可记录；也可回复：完成 任务名｜等待 任务名 | 原因",
  ].join("\n");
}

export async function executeFeishuCommand(command, workspaceId = "") {
  if (["help", "bind"].includes(command.type)) return helpText();
  if (command.type === "today") return formatFeishuDailyBrief(workspaceId);
  if (command.type === "weekly") {
    return "周报入口已经预留。当前 V0.1 先持续沉淀你的每日工作记录；下一阶段会自动汇总本周记录和任务，生成可确认的周报。";
  }
  if (command.type === "review") {
    return "AI 工作复盘入口已经预留。当前 V0.1 先积累真实工作数据；下一阶段会基于日报、周报、任务完成与阻塞记录给出复盘建议。";
  }
  if (command.type === "complete") {
    const { task, project } = await completeTaskByReference(
      command.reference,
      workspaceId,
    );
    return `已完成：${task.title}${project?.status === "closing" ? `\n项目“${project.name}”的任务已全部完成，已进入待收尾。` : ""}`;
  }
  if (command.type === "wait") {
    const task = await waitTaskByReference(
      command.reference,
      command.blocker,
      workspaceId,
    );
    return `已记录阻塞：${task.title}\n原因：${task.blocker}`;
  }
  if (command.type === "record") {
    const title = `工作记录：${command.content.replace(/\s+/g, " ").slice(0, 32)}`;
    await createIntakeDraft(
      {
        title,
        content: command.content,
        sourcePath: "珠峰 AI 工作助理",
        kind: "feishu_work_record",
      },
      workspaceId,
    );
    return "已保存为个人工作记录。后续日报、周报和复盘会优先基于这些真实记录生成。";
  }
  return helpText();
}

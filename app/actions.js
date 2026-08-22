"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  createWorkspaceBundle,
  ensureDemoWorkspace,
  getWorkspaceBundle,
  saveWorkspaceBundle,
  deleteWorkspace,
  renameWorkspace,
  setWorkspaceArchived,
  updateWorkspace,
  writeExportFile,
  writeSourceFile,
  createId,
  assertWorkspaceId,
  updateKnowledgeItem,
} from "@/lib/storage";
import {
  createSourceMaterialItem,
  extractKnowledgeItems,
} from "@/lib/extraction";
import { detectGaps } from "@/lib/gapDetection";
import { calculateLevel } from "@/lib/level";
import { generatePackageContent, getExportMeta } from "@/lib/exportMarkdown";
import {
  acceptRun,
  confirmKnowledgeDocument,
  confirmKnowledgeDocuments,
  createProjectRetrospectiveDraft,
  createIntakeDraft,
  createProject,
  createTask,
  promoteIntakeDraft,
  promoteIntakeDrafts,
  reviseKnowledgeDocument,
  startDistillationBatch,
  applyDistillationBatch,
  runTaskWithCodex,
  closeProject,
  reopenProject,
  structureTask,
  suggestTaskStructure,
  toggleTaskChecklist,
  updateTaskMetric,
  updateProject,
  updateTask,
  updateTaskSchedule,
  upsertTaskDependency,
  applyDependencySuggestions,
  addComment,
  markNotificationsRead,
  generateInitialTaskProposals,
  finalizeWorkspaceOpc,
} from "@/lib/opc.mjs";
import {
  BackendError,
  createTeamWorkspace,
  createWorkspaceComment,
  insertWorkspaceRow,
  markWorkspaceNotificationsRead,
  replaceTaskCollaborators,
  removeWorkspaceMember,
  saveRoutineDuty,
  setWorkspaceBusinessRole,
  setWorkspaceMemberRole,
  signOut,
  updateWorkspaceMemberOrg,
  updateWorkspaceRow,
  updateTaskDetails,
} from "@/lib/backend/supabase.mjs";
import { assertTeamIds } from "@/lib/team-collaboration.mjs";
import { workspaceDateKey } from "@/lib/workspace-time.mjs";
import {
  confirmWorkReportPlan,
  createWorkReportDraft,
  saveReportPolicy,
  saveWorkReportDraft,
  saveWorkspaceAISettings,
  submitWorkReport,
} from "@/lib/backend/reports.mjs";
import {
  createDeliveryCohort,
  createDeliveryDayPlan,
  createDeliveryException,
  createDeliveryGroup,
  createDeliveryLearner,
  enableDeliveryModule,
  updateDeliveryProgress,
} from "@/lib/backend/delivery.mjs";

function taskMetricsFrom(formData) {
  const names = formData.getAll("metricName");
  const operators = formData.getAll("metricOperator");
  const targets = formData.getAll("metricTarget");
  const units = formData.getAll("metricUnit");
  return names.map((name, index) => ({
    name,
    operator: operators[index],
    targetValue: targets[index],
    unit: units[index],
  }));
}

function taskChecklistFrom(formData) {
  return formData.getAll("checklistTitle").map((title) => ({ title }));
}

async function refreshBundle(bundle) {
  bundle.gaps = detectGaps(bundle);
  bundle.workspace.level = calculateLevel(bundle);
  return bundle;
}

function isTextLikeFile(fileName, fileType) {
  const lower = fileName.toLowerCase();
  return (
    fileType.startsWith("text/") ||
    [".txt", ".md", ".markdown", ".json", ".csv", ".tsv", ".html", ".htm"].some(
      (ext) => lower.endsWith(ext),
    )
  );
}

function truncateText(text, maxLength = 6000) {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}\n\n[已截断，原文更长]`;
}

function workspaceFrom(formData) {
  const value = String(formData.get("workspaceId") || "");
  return value ? assertWorkspaceId(value) : "";
}

function opcUrl(workspaceId, view, tail = "") {
  const query = new URLSearchParams({ view });
  if (workspaceId) query.set("workspace", workspaceId);
  return `/?${query.toString()}${tail}`;
}

export async function createWorkspaceAction(formData) {
  const name = String(formData.get("name") || "").trim();
  const role = String(formData.get("role") || "").trim();
  const industry = String(formData.get("industry") || "").trim();
  const primaryGoal = String(formData.get("primaryGoal") || "").trim();

  const bundle = await createWorkspaceBundle({
    name: name || "未命名分身",
    role: role || "待补充身份",
    industry: industry || "待补充行业",
    primaryGoal: primaryGoal || "训练一个更懂我的 AI 分身",
  });

  await saveWorkspaceBundle(bundle.workspace.id, await refreshBundle(bundle));
  redirect(`/onboarding/${bundle.workspace.id}`);
}

export async function saveWorkspaceProfileAction(formData) {
  const id = assertWorkspaceId(String(formData.get("id") || ""));
  const bundle = await getWorkspaceBundle(id);
  const profile = {
    name: String(formData.get("name") || "").trim(),
    role: String(formData.get("role") || "").trim(),
    industry: String(formData.get("industry") || "").trim(),
    primaryGoal: String(formData.get("primaryGoal") || "").trim(),
  };
  if (
    !profile.name ||
    !profile.role ||
    !profile.industry ||
    !profile.primaryGoal
  ) {
    throw new Error("基础资料不能为空");
  }
  Object.assign(bundle.workspace, profile);
  const syncedContent = {
    当前身份: profile.role,
    所属行业: profile.industry,
    "AI 当前目标": profile.primaryGoal,
  };
  bundle.knowledgeItems = bundle.knowledgeItems.map((item) =>
    item.source === "create_form" && syncedContent[item.title]
      ? {
          ...item,
          content: syncedContent[item.title],
          updatedAt: new Date().toISOString(),
        }
      : item,
  );
  await saveWorkspaceBundle(id, await refreshBundle(bundle));
  redirect(`/start?workspace=${id}&saved=1`);
}

export async function seedDemoWorkspaceAction() {
  const id = await ensureDemoWorkspace(async (workspaceId) => {
    const bundle = await getWorkspaceBundle(workspaceId);
    const now = new Date().toISOString();
    const items = [
      {
        id: createId(),
        module: "user_profile",
        title: "服务对象",
        content: "我主要服务知识型 IP、老师、专家和想做个人品牌的人。",
        source: "demo_seed",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId(),
        module: "user_profile",
        title: "不希望被误解",
        content: "我不想被理解成只会教几个 AI 工具的培训老师。",
        source: "demo_seed",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId(),
        module: "cases",
        title: "知识付费增长案例",
        content:
          "我曾帮助一个知识付费 IP 从月 5 万做到月 50 万，核心动作是重做直播转化课和私域成交路径。",
        source: "demo_seed",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId(),
        module: "products",
        title: "AI 知识资产搭建系统",
        content:
          "我现在主要卖 AI 知识资产搭建系统，帮助知识型个人把经验、案例和表达整理成可被 AI 调用的业务大脑。",
        source: "demo_seed",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId(),
        module: "style",
        title: "喜欢的表达",
        content: "我喜欢真实、口语、有判断的表达。",
        source: "demo_seed",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId(),
        module: "style",
        title: "不喜欢的表达",
        content: "我不喜欢官话、空话和 AI 味太重的表达。",
        source: "demo_seed",
        evidenceLevel: "high",
        status: "confirmed",
        followUpQuestion: "",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId(),
        module: "style",
        title: "常用句式",
        content:
          "真正的问题不是你会不会用 AI，而是你有没有能被 AI 调用的业务判断。",
        source: "demo_seed",
        evidenceLevel: "medium",
        status: "confirmed",
        followUpQuestion: "",
        createdAt: now,
        updatedAt: now,
      },
    ];

    bundle.workspace.targetTask = "writing";
    bundle.knowledgeItems.push(...items);
    await saveWorkspaceBundle(workspaceId, await refreshBundle(bundle));
    return bundle;
  });

  redirect(`/chat/${id}`);
}

export async function chooseTargetAction(formData) {
  const id = String(formData.get("id"));
  assertWorkspaceId(id);
  const targetTask = String(formData.get("targetTask") || "diagnosis");
  const bundle = await updateWorkspace(id, { targetTask });
  const wasReady = bundle.workspace.onboarding?.status === "ready";
  bundle.startProject = {
    name: String(formData.get("name") || "").trim(),
    goal: String(formData.get("goal") || "").trim(),
    currentStage: String(formData.get("currentStage") || "").trim(),
    expectedOutput: String(formData.get("expectedOutput") || "").trim(),
    blocker: String(formData.get("blocker") || "").trim(),
    deadline: String(formData.get("deadline") || "").trim(),
  };
  bundle.workspace.onboarding = {
    ...bundle.workspace.onboarding,
    status: wasReady ? "ready" : "in_progress",
  };
  await saveWorkspaceBundle(id, await refreshBundle(bundle));
  redirect(
    wasReady
      ? `/?workspace=${id}&view=today&notice=start-project-saved`
      : `/chat/${id}`,
  );
}

export async function submitAnswerAction(formData) {
  const id = String(formData.get("id"));
  const answer = String(formData.get("answer") || "").trim();
  if (!answer) redirect(`/chat/${id}`);

  const bundle = await getWorkspaceBundle(id);
  const now = new Date().toISOString();
  const extractedItems = await extractKnowledgeItems(answer, "chat");

  bundle.conversations.push({
    id: createId(),
    role: "user",
    content: answer,
    extractedItems,
    createdAt: now,
  });

  bundle.knowledgeItems.push(...extractedItems);
  bundle.pendingDraftItemIds = [
    ...new Set([
      ...bundle.pendingDraftItemIds,
      ...extractedItems
        .filter((item) => item.status === "draft")
        .map((item) => item.id),
    ]),
  ];
  bundle.workspace.onboarding = {
    ...bundle.workspace.onboarding,
    status:
      bundle.workspace.onboarding?.status === "ready" ? "ready" : "in_progress",
    distilledOnce: true,
  };

  await saveWorkspaceBundle(id, await refreshBundle(bundle));
  revalidatePath(`/chat/${id}`);
}

export async function uploadMaterialAction(formData) {
  const id = String(formData.get("id"));
  const note = String(formData.get("note") || "").trim();
  const file = formData.get("material");

  if (!(file instanceof File) || file.size === 0) {
    redirect(`/chat/${id}`);
  }

  const bundle = await getWorkspaceBundle(id);
  const now = new Date().toISOString();
  const source = `upload:${file.name}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeSourceFile(id, file.name, buffer);

  const newItems = [];
  const materialIntro = note
    ? `上传文件：${file.name}。备注：${note}`
    : `上传文件：${file.name}`;

  if (isTextLikeFile(file.name, file.type)) {
    const text = truncateText(buffer.toString("utf8"));
    newItems.push(
      createSourceMaterialItem({
        title: `已解析素材：${file.name}`,
        content: `${materialIntro}\n\n${text}`,
        source,
      }),
    );
    newItems.push(...(await extractKnowledgeItems(text, source)));
  } else {
    newItems.push(
      createSourceMaterialItem({
        title: `已保存素材：${file.name}`,
        content: `${materialIntro}\n\n当前 MVP 已保存原文件，但暂不自动解析这种类型。建议先上传 txt、md、csv、json 或把关键内容粘贴到对话框里。`,
        source,
      }),
    );
  }

  bundle.conversations.push({
    id: createId(),
    role: "user",
    content: materialIntro,
    extractedItems: newItems,
    createdAt: now,
  });

  bundle.knowledgeItems.push(...newItems);
  bundle.pendingDraftItemIds = [
    ...new Set([
      ...bundle.pendingDraftItemIds,
      ...newItems
        .filter((item) => item.status === "draft")
        .map((item) => item.id),
    ]),
  ];
  bundle.workspace.onboarding = {
    ...bundle.workspace.onboarding,
    status:
      bundle.workspace.onboarding?.status === "ready" ? "ready" : "in_progress",
    distilledOnce: true,
  };

  await saveWorkspaceBundle(id, await refreshBundle(bundle));
  revalidatePath(`/chat/${id}`);
  revalidatePath(`/workspace/${id}`);
}

export async function confirmDraftsAction(formData) {
  const id = String(formData.get("id"));
  const bundle = await getWorkspaceBundle(id);

  bundle.knowledgeItems = bundle.knowledgeItems.map((item) =>
    bundle.pendingDraftItemIds.includes(item.id)
      ? { ...item, status: "confirmed", updatedAt: new Date().toISOString() }
      : item,
  );
  bundle.pendingDraftItemIds = [];

  await saveWorkspaceBundle(id, await refreshBundle(bundle));
  revalidatePath(`/chat/${id}`);
  revalidatePath(`/workspace/${id}`);
  revalidatePath(`/exports/${id}`);
}

export async function prepareOnboardingPreviewAction(formData) {
  const id = assertWorkspaceId(String(formData.get("id") || ""));
  const bundle = await getWorkspaceBundle(id);
  if (!bundle.workspace.onboarding?.distilledOnce) redirect(`/chat/${id}`);
  if (bundle.taskProposals?.length !== 3) {
    bundle.taskProposals = await generateInitialTaskProposals(bundle);
    await saveWorkspaceBundle(id, bundle);
  }
  redirect(`/workspace/${id}`);
}

export async function finalizeOnboardingAction(formData) {
  const id = assertWorkspaceId(String(formData.get("id") || ""));
  const bundle = await getWorkspaceBundle(id);
  bundle.startProject = {
    ...bundle.startProject,
    name: String(formData.get("projectName") || "").trim(),
    goal: String(formData.get("projectGoal") || "").trim(),
    currentStage: String(formData.get("projectStage") || "").trim(),
    expectedOutput: String(formData.get("projectOutput") || "").trim(),
    blocker: String(formData.get("projectBlocker") || "").trim(),
    deadline: String(formData.get("projectDeadline") || "").trim(),
  };
  const proposals = [0, 1, 2].map((index) => ({
    title: String(formData.get(`taskTitle${index}`) || "").trim(),
    summary: String(formData.get(`taskSummary${index}`) || "").trim(),
    expectedOutput: String(formData.get(`taskOutput${index}`) || "").trim(),
    acceptanceCriteria: String(
      formData.get(`taskAcceptance${index}`) || "",
    ).trim(),
    priority: String(formData.get(`taskPriority${index}`) || "normal"),
  }));
  bundle.taskProposals = proposals;
  await finalizeWorkspaceOpc(id, bundle, proposals);
  bundle.workspace.onboarding = {
    ...bundle.workspace.onboarding,
    status: "ready",
    readyAt: new Date().toISOString(),
  };
  await saveWorkspaceBundle(id, await refreshBundle(bundle));
  redirect(`/?workspace=${id}&view=today&notice=workspace-ready`);
}

export async function updateWorkspaceKnowledgeAction(formData) {
  const id = assertWorkspaceId(String(formData.get("workspaceId") || ""));
  await updateKnowledgeItem(
    id,
    String(formData.get("itemId") || ""),
    String(formData.get("decision") || "confirm"),
    String(formData.get("content") || ""),
  );
  revalidatePath("/");
  redirect(`/?workspace=${id}&view=knowledge&review=intakes`);
}

export async function generateExportAction(formData) {
  const id = String(formData.get("id"));
  const packageType = String(formData.get("packageType"));
  const bundle = await getWorkspaceBundle(id);
  const meta = getExportMeta(packageType);
  const content = generatePackageContent(bundle, packageType);
  const now = new Date().toISOString();

  bundle.exportPackages = bundle.exportPackages.filter(
    (item) => item.packageType !== packageType,
  );
  bundle.exportPackages.push({
    id: createId(),
    packageType,
    content,
    version: `v${bundle.exportPackages.length + 1}`,
    createdAt: now,
  });

  await writeExportFile(id, meta.fileName, content);
  await saveWorkspaceBundle(id, await refreshBundle(bundle));
  revalidatePath(`/exports/${id}`);
  revalidatePath(`/workspace/${id}`);
}

export async function createOpcProjectAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const project = await createProject(
    {
      name: formData.get("name"),
      goal: formData.get("goal"),
      workflow: formData.get("workflow"),
      currentStage: formData.get("currentStage"),
      nextAction: formData.get("nextAction"),
      startDate: formData.get("startDate"),
      deadline: formData.get("deadline"),
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=project-created&project=${project.id}`,
  );
}

export async function createOpcTaskAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const task = await createTask(
    {
      projectId: String(formData.get("projectId") || ""),
      title: formData.get("title"),
      summary: formData.get("summary"),
      kind: formData.get("kind"),
      priority: formData.get("priority"),
      dueAt: formData.get("dueAt"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      assigneeId: formData.get("assigneeId"),
      metrics: taskMetricsFrom(formData),
      checklist: taskChecklistFrom(formData),
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=task-created&task=${task.id}#task-${task.id}`,
  );
}

export async function createDesktopQuickTaskAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const title = String(formData.get("title") || "").trim();
  const projectId = String(formData.get("projectId") || "");
  if (!title) throw new Error("快速记录不能为空");
  await createTask(
    {
      projectId,
      title,
      summary: title,
      kind: "general",
      priority: "normal",
      metrics: [{ name: "完成", operator: "gte", targetValue: 1, unit: "项" }],
      checklist: [{ title }],
    },
    workspaceId,
  );
  revalidatePath("/");
  revalidatePath("/desktop");
  const query = new URLSearchParams({ notice: "captured" });
  if (workspaceId) query.set("workspace", workspaceId);
  redirect(`/desktop?${query.toString()}`);
}

export async function structureOpcTaskAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const task = await structureTask(
    {
      taskId: String(formData.get("taskId") || ""),
      title: formData.get("title"),
      summary: formData.get("summary"),
      kind: formData.get("kind"),
      priority: formData.get("priority"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      assigneeId: formData.get("assigneeId"),
      metrics: taskMetricsFrom(formData),
      checklist: taskChecklistFrom(formData),
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=task-structured&task=${task.id}#task-${task.id}`,
  );
}

export async function suggestOpcTaskStructureAction(input) {
  return suggestTaskStructure({
    title: input?.title,
    summary: input?.summary,
  });
}

export async function toggleOpcTaskChecklistAction(formData) {
  const workspaceId = workspaceFrom(formData);
  await toggleTaskChecklist(
    String(formData.get("taskId") || ""),
    String(formData.get("checklistId") || ""),
    String(formData.get("done") || "") === "true",
    workspaceId,
  );
  revalidatePath("/");
}

export async function updateOpcTaskMetricAction(formData) {
  const workspaceId = workspaceFrom(formData);
  await updateTaskMetric(
    String(formData.get("taskId") || ""),
    String(formData.get("metricId") || ""),
    formData.get("actualValue"),
    workspaceId,
  );
  revalidatePath("/");
}

export async function updateOpcTaskAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const task = await updateTask(
    {
      taskId: String(formData.get("taskId") || ""),
      status: String(formData.get("status") || ""),
      blocker: formData.get("blocker"),
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=task-updated&task=${task.id}#task-${task.id}`,
  );
}

export async function updateOpcProjectAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const project = await updateProject(
    {
      projectId: String(formData.get("projectId") || ""),
      status: String(formData.get("status") || ""),
      name: formData.has("name") ? formData.get("name") : undefined,
      goal: formData.has("goal") ? formData.get("goal") : undefined,
      workflow: formData.has("workflow") ? formData.get("workflow") : undefined,
      ownerId: formData.has("ownerId") ? formData.get("ownerId") : undefined,
      currentStage: formData.has("currentStage")
        ? formData.get("currentStage")
        : undefined,
      nextAction: formData.has("nextAction")
        ? formData.get("nextAction")
        : undefined,
      startDate: formData.has("startDate")
        ? formData.get("startDate")
        : undefined,
      deadline: formData.has("deadline") ? formData.get("deadline") : undefined,
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=project-updated&project=${project.id}`,
  );
}

export async function updateOpcTaskScheduleAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const result = await updateTaskSchedule(
    {
      taskId: String(formData.get("taskId") || ""),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      assigneeId: formData.get("assigneeId"),
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=task-scheduled&task=${result.task.id}#task-${result.task.id}`,
  );
}

export async function upsertOpcTaskDependencyAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const dependency = await upsertTaskDependency(
    {
      predecessorTaskId: formData.get("predecessorTaskId"),
      successorTaskId: formData.get("successorTaskId"),
      type: formData.get("type"),
      lagDays: formData.get("lagDays"),
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=dependency-created&task=${dependency.successorTaskId}#task-${dependency.successorTaskId}`,
  );
}

export async function applyOpcDependencySuggestionsAction(formData) {
  const workspaceId = workspaceFrom(formData);
  await applyDependencySuggestions(formData.getAll("taskId"), workspaceId);
  revalidatePath("/");
  redirect(`${opcUrl(workspaceId, "projects")}&notice=schedule-applied`);
}

export async function addOpcCommentAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const comment = await addComment(
    {
      targetType: formData.get("targetType"),
      targetId: formData.get("targetId"),
      authorId: formData.get("authorId"),
      body: formData.get("body"),
    },
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=comment-created&${comment.targetType}=${comment.targetId}`,
  );
}

export async function markOpcNotificationsReadAction(formData) {
  const workspaceId = workspaceFrom(formData);
  await markNotificationsRead(formData.getAll("notificationId"), workspaceId);
  revalidatePath("/");
  redirect(opcUrl(workspaceId, String(formData.get("view") || "today")));
}

export async function closeOpcProjectAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const project = await closeProject(
    String(formData.get("projectId") || ""),
    formData.get("closeoutSummary"),
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&scope=done&notice=project-closed&project=${project.id}`,
  );
}

export async function reopenOpcProjectAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const project = await reopenProject(
    String(formData.get("projectId") || ""),
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "projects")}&notice=project-reopened&project=${project.id}`,
  );
}

export async function createOpcProjectRetrospectiveAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const projectId = String(formData.get("projectId") || "");
  try {
    await createProjectRetrospectiveDraft(projectId, workspaceId);
  } catch {
    revalidatePath("/");
    redirect(
      `${opcUrl(workspaceId, "projects")}&scope=done&project=${projectId}&notice=project-retro-failed`,
    );
  }
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "knowledge")}&review=intakes&notice=project-retro-ready`,
  );
}

export async function runOpcTaskAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const run = await runTaskWithCodex(
    String(formData.get("taskId") || ""),
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "runs")}&notice=${run?.status === "proposed" ? "run-ready" : "run-failed"}&run=${run?.id || ""}#run-${run?.id || ""}`,
  );
}

export async function acceptOpcRunAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const run = await acceptRun(String(formData.get("runId") || ""), workspaceId);
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "runs")}&notice=run-accepted&run=${run.id}#run-${run.id}`,
  );
}

export async function createOpcIntakeAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const content =
    String(formData.get("content") || "").trim() ||
    String(formData.get("emptyContentFallback") || "").trim();
  const source = String(formData.get("source") || "").trim();
  await createIntakeDraft(
    {
      title: formData.get("title"),
      content: source ? `${source}\n\n${content}` : content,
      projectId: formData.get("projectId"),
      sourcePath: formData.get("sourcePath"),
      kind: formData.get("kind"),
    },
    workspaceId,
  );
  revalidatePath("/");
  const review = String(formData.get("returnReview") || "");
  const reviewQuery = ["questions", "documents", "intakes"].includes(review)
    ? `&review=${review}`
    : "";
  redirect(
    `${opcUrl(workspaceId, "knowledge")}${reviewQuery}&notice=intake-created`,
  );
}

export async function confirmKnowledgeDocumentAction(formData) {
  const workspaceId = workspaceFrom(formData);
  if (workspaceId) throw new Error("新 workspace 不能修改 Vanya 本地知识库");
  const documentGroup = ["review", "draft", "gaps"].includes(
    String(formData.get("documentGroup") || ""),
  )
    ? String(formData.get("documentGroup"))
    : "review";
  try {
    await confirmKnowledgeDocument(String(formData.get("relativePath") || ""));
  } catch {
    revalidatePath("/");
    redirect(
      `${opcUrl("", "knowledge")}&review=documents&doc=${documentGroup}&notice=document-confirm-failed`,
    );
  }
  revalidatePath("/");
  redirect(
    `${opcUrl("", "knowledge")}&review=documents&doc=${documentGroup}&notice=document-confirmed`,
  );
}

export async function confirmKnowledgeDocumentsAction(formData) {
  const workspaceId = workspaceFrom(formData);
  if (workspaceId) throw new Error("新 workspace 不能修改 Vanya 本地知识库");
  try {
    await confirmKnowledgeDocuments(
      formData.getAll("relativePath").map(String),
    );
  } catch {
    revalidatePath("/");
    redirect(
      `${opcUrl("", "knowledge")}&review=documents&doc=draft&notice=documents-confirm-failed`,
    );
  }
  revalidatePath("/");
  redirect(
    `${opcUrl("", "knowledge")}&review=documents&doc=draft&notice=documents-confirmed`,
  );
}

export async function reviseKnowledgeDocumentAction(formData) {
  const workspaceId = workspaceFrom(formData);
  if (workspaceId) throw new Error("新 workspace 不能修改 Vanya 本地知识库");
  const documentGroup = ["review", "draft", "gaps"].includes(
    String(formData.get("documentGroup") || ""),
  )
    ? String(formData.get("documentGroup"))
    : "review";
  try {
    await reviseKnowledgeDocument(
      String(formData.get("relativePath") || ""),
      String(formData.get("instruction") || ""),
    );
  } catch {
    revalidatePath("/");
    redirect(
      `${opcUrl("", "knowledge")}&review=documents&doc=${documentGroup}&notice=document-revision-failed`,
    );
  }
  revalidatePath("/");
  redirect(
    `${opcUrl("", "knowledge")}&review=documents&doc=${documentGroup}&notice=document-revised`,
  );
}

export async function promoteOpcIntakeAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const draft = await promoteIntakeDraft(
    String(formData.get("intakeId") || ""),
    workspaceId,
  );
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "knowledge")}&review=intakes&notice=${draft?.status === "promoted" ? "intake-promoted" : "intake-failed"}`,
  );
}

export async function promoteAllOpcIntakesAction(formData) {
  const workspaceId = workspaceFrom(formData);
  const ids = formData.getAll("intakeId").map(String);
  const results = await promoteIntakeDrafts(ids, workspaceId);
  const failed = results.some((draft) => draft?.status !== "promoted");
  revalidatePath("/");
  redirect(
    `${opcUrl(workspaceId, "knowledge")}&review=intakes&notice=${failed ? "intakes-partial" : "intakes-promoted"}`,
  );
}

export async function startOpcDistillationBatchAction(formData) {
  const workspaceId = workspaceFrom(formData);
  if (workspaceId) throw new Error("独立 workspace 不能读取 Vanya 本地知识库");
  const batch = await startDistillationBatch(
    formData.getAll("sourcePath").map(String),
  );
  revalidatePath("/");
  redirect(
    `${opcUrl("", "knowledge")}&knowledge=organize&batch=${batch.id}&notice=${batch.status === "ready" ? "distillation-ready" : "distillation-failed"}`,
  );
}

export async function applyOpcDistillationBatchAction(formData) {
  const workspaceId = workspaceFrom(formData);
  if (workspaceId) throw new Error("独立 workspace 不能修改 Vanya 本地知识库");
  const batchId = String(formData.get("batchId") || "");
  const ids = formData.getAll("proposalId").map(String);
  const choices = formData.getAll("decision").map(String);
  const markdown = formData.getAll("markdown").map(String);
  const reasons = formData.getAll("reason").map(String);
  let batch;
  try {
    batch = await applyDistillationBatch(
      batchId,
      ids.map((proposalId, index) => ({
        proposalId,
        decision: choices[index] || "keep",
        markdown: markdown[index] || "",
        reason: reasons[index] || "",
      })),
    );
  } catch {
    revalidatePath("/");
    redirect(
      `${opcUrl("", "knowledge")}&knowledge=organize&batch=${batchId}&notice=distillation-apply-failed`,
    );
  }
  revalidatePath("/");
  const reconciled = batch.proposals.some(
    (proposal) => proposal.decision === "superseded",
  );
  redirect(
    `${opcUrl("", "knowledge")}&knowledge=organize&notice=${reconciled ? "distillation-reconciled" : "distillation-applied"}`,
  );
}

export async function renameWorkspaceAction(formData) {
  const id = assertWorkspaceId(String(formData.get("id") || ""));
  await renameWorkspace(id, formData.get("name"));
  revalidatePath("/");
  redirect("/settings/workspaces?notice=renamed");
}

export async function archiveWorkspaceAction(formData) {
  const id = assertWorkspaceId(String(formData.get("id") || ""));
  const archived = String(formData.get("archived") || "") === "true";
  await setWorkspaceArchived(id, archived);
  revalidatePath("/");
  redirect(`/settings/workspaces?notice=${archived ? "archived" : "restored"}`);
}

export async function deleteWorkspaceAction(formData) {
  const id = assertWorkspaceId(String(formData.get("id") || ""));
  await deleteWorkspace(id, formData.get("confirmation"));
  revalidatePath("/");
  redirect("/settings/workspaces?notice=deleted");
}

function teamUrl(workspaceId, view = "projects", extra = {}) {
  return `/?${new URLSearchParams({ team: workspaceId, view, ...extra }).toString()}`;
}

function teamFailureNotice(error) {
  if (error instanceof BackendError && error.status === 401)
    return "login-required";
  if (
    error instanceof BackendError &&
    error.code === "PASSWORD_CHANGE_REQUIRED"
  )
    return "password-change-required";
  if (error instanceof BackendError && error.status === 403)
    return "permission-denied";
  return "team-action-failed";
}

function teamSettingsUrl(workspaceId, notice = "") {
  const query = new URLSearchParams({
    ...(workspaceId ? { team: workspaceId } : {}),
    ...(notice ? { notice } : {}),
  });
  return `/settings/integrations${query.size ? `?${query}` : ""}`;
}

function teamMemberSettingsUrl(formData, workspaceId, notice = "") {
  const query = new URLSearchParams({
    team: workspaceId,
    ...(notice ? { notice } : {}),
  });
  return String(formData.get("returnTo") || "") === "members"
    ? `/settings/members?${query}`
    : teamSettingsUrl(workspaceId, notice);
}

export async function logoutTeamAccountAction() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("opc_access_token")?.value || "";
  if (accessToken) {
    try {
      await signOut({ accessToken });
    } catch {}
  }
  cookieStore.delete("opc_access_token");
  cookieStore.delete("opc_refresh_token");
  redirect("/login");
}

export async function createTeamWorkspaceSettingsAction(formData) {
  const accessToken = (await cookies()).get("opc_access_token")?.value || "";
  let workspaceId = "";
  try {
    workspaceId = await createTeamWorkspace(accessToken, formData.get("name"));
  } catch (error) {
    redirect(teamSettingsUrl("", teamFailureNotice(error)));
  }
  revalidatePath("/settings/integrations");
  redirect(teamSettingsUrl(workspaceId, "workspace-created"));
}

export async function updateTeamMemberRoleAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "member-updated";
  try {
    await setWorkspaceMemberRole(
      accessToken,
      workspaceId,
      String(formData.get("userId") || ""),
      String(formData.get("role") || "member"),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/settings/integrations");
  revalidatePath("/settings/members");
  redirect(teamMemberSettingsUrl(formData, workspaceId, notice));
}

export async function removeTeamMemberAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "member-removed";
  try {
    await removeWorkspaceMember(
      accessToken,
      workspaceId,
      String(formData.get("userId") || ""),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/settings/integrations");
  revalidatePath("/settings/members");
  redirect(teamMemberSettingsUrl(formData, workspaceId, notice));
}

function teamTodayDate() {
  return workspaceDateKey(new Date());
}

async function teamAccess(formData) {
  const workspaceId = String(formData.get("teamWorkspaceId") || "");
  assertTeamIds(workspaceId);
  const accessToken = (await cookies()).get("opc_access_token")?.value || "";
  return { accessToken, workspaceId };
}

function optionalUuid(value) {
  const id = String(value || "");
  if (id) assertTeamIds(id);
  return id || null;
}

function requiredTeamText(value, label, max) {
  const text = String(value || "")
    .trim()
    .slice(0, max);
  if (!text) throw new Error(`${label}不能为空`);
  return text;
}

export async function createTeamProjectAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "team-project-created";
  try {
    await insertWorkspaceRow(accessToken, "projects", workspaceId, {
      id: crypto.randomUUID(),
      name: requiredTeamText(formData.get("name"), "项目名称", 120),
      goal: requiredTeamText(formData.get("goal"), "项目目标", 600),
      workflow: "operations",
      status: "active",
      owner_id: optionalUuid(formData.get("ownerId")),
      department_id: optionalUuid(formData.get("departmentId")),
      current_stage: "准备中",
      next_action: "",
      start_date: formData.get("startDate") || null,
      deadline: formData.get("deadline") || null,
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice }));
}

export async function createTeamTaskAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const returnView = String(formData.get("returnView") || "projects");
  let notice = "team-task-created";
  try {
    const projectId = String(formData.get("projectId") || "");
    const workType = String(formData.get("workType") || "project");
    if (!["project", "routine", "adhoc"].includes(workType))
      throw new Error("任务类型无效");
    if (projectId) assertTeamIds(projectId);
    const title = requiredTeamText(formData.get("title"), "任务标题", 180);
    const summary =
      String(formData.get("summary") || "")
        .trim()
        .slice(0, 1200) || title;
    const plannedDateInput = String(formData.get("plannedDate") || "")
      .trim()
      .slice(0, 10);
    const plannedDate =
      plannedDateInput || (returnView === "today" ? teamTodayDate() : null);
    const waitingOnUserId = optionalUuid(formData.get("waitingOnUserId"));
    const collaboratorIds = formData
      .getAll("collaboratorIds")
      .map((id) => String(id))
      .filter(Boolean);
    const task = await insertWorkspaceRow(accessToken, "tasks", workspaceId, {
      id: crypto.randomUUID(),
      project_id: projectId || null,
      title,
      summary,
      kind: "general",
      work_type: workType,
      status: "planned",
      priority: "normal",
      assignee_id: optionalUuid(formData.get("assigneeId")),
      waiting_on_user_id: waitingOnUserId,
      start_date: formData.get("startDate") || null,
      end_date: formData.get("endDate") || null,
      planned_date: plannedDate,
    });
    const taskId = task?.[0]?.id || task?.id;
    if (taskId) {
      await replaceTaskCollaborators(
        accessToken,
        workspaceId,
        taskId,
        collaboratorIds,
      );
    }
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(
    returnView === "today"
      ? teamUrl(workspaceId, "today", { notice })
      : teamUrl(workspaceId, "projects", { notice }),
  );
}

export async function updateTeamProjectOwnerAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(projectId);
    await updateWorkspaceRow(accessToken, "projects", workspaceId, projectId, {
      owner_id: optionalUuid(formData.get("ownerId")),
      department_id: optionalUuid(formData.get("departmentId")),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function updateTeamTaskAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const taskId = String(formData.get("taskId") || "");
  let notice = "team-task-updated";
  try {
    assertTeamIds(taskId);
    const status = String(formData.get("status") || "planned");
    if (
      ![
        "inbox",
        "planned",
        "in_progress",
        "waiting",
        "review",
        "done",
      ].includes(status)
    )
      throw new Error("任务状态无效");
    const collaboratorIds = formData
      .getAll("collaboratorIds")
      .map((id) => String(id))
      .filter(Boolean);
    await updateTaskDetails(
      accessToken,
      workspaceId,
      taskId,
      {
        title: formData.get("title"),
        summary: formData.get("summary"),
        workType: formData.get("workType"),
        projectId: formData.get("projectId"),
        assigneeId: formData.get("assigneeId"),
        waitingOnUserId: formData.get("waitingOnUserId"),
        priority: formData.get("priority"),
        status,
        blocker: formData.get("blocker"),
        collaboratorIds,
      },
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  const returnView = String(formData.get("returnView") || "projects");
  redirect(
    returnView === "today"
      ? teamUrl(workspaceId, "today", { notice, task: taskId })
      : `${teamUrl(workspaceId, "projects", { notice, task: taskId })}#team-task-${taskId}`,
  );
}

export async function submitTeamWorkResultAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const taskId = String(formData.get("taskId") || "");
  let notice = "team-task-updated";
  try {
    assertTeamIds(taskId);
    const summary = requiredTeamText(
      formData.get("summary"),
      "工作结果说明",
      3000,
    );
    await insertWorkspaceRow(accessToken, "work_results", workspaceId, {
      id: crypto.randomUUID(),
      work_item_id: taskId,
      summary,
      result_status: "submitted",
      issues: String(formData.get("issues") || "")
        .trim()
        .slice(0, 2000),
      next_action: String(formData.get("nextAction") || "")
        .trim()
        .slice(0, 500),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  const returnView = String(formData.get("returnView") || "projects");
  redirect(
    returnView === "today"
      ? teamUrl(workspaceId, "today", { notice, task: taskId })
      : `${teamUrl(workspaceId, "projects", { notice, task: taskId })}#team-task-${taskId}`,
  );
}

export async function createTeamDepartmentAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "team-project-updated";
  try {
    await insertWorkspaceRow(accessToken, "departments", workspaceId, {
      id: crypto.randomUUID(),
      name: requiredTeamText(formData.get("name"), "部门名称", 120),
      leader_id: optionalUuid(formData.get("leaderId")),
      parent_id: optionalUuid(formData.get("parentId")),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(
    String(formData.get("returnTo") || "") === "settings"
      ? teamSettingsUrl(
          workspaceId,
          notice === "team-project-updated" ? "department-created" : notice,
        )
      : teamUrl(workspaceId, "projects", { notice }),
  );
}

export async function updateTeamMemberOrgAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const userId = String(formData.get("userId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(userId);
    await updateWorkspaceMemberOrg(accessToken, workspaceId, userId, {
      department_id: optionalUuid(formData.get("departmentId")),
      manager_id: optionalUuid(formData.get("managerId")),
      position_title: String(formData.get("positionTitle") || "")
        .trim()
        .slice(0, 120),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  revalidatePath("/settings/members");
  redirect(
    ["settings", "members"].includes(String(formData.get("returnTo") || ""))
      ? teamMemberSettingsUrl(
          formData,
          workspaceId,
          notice === "team-project-updated" ? "member-updated" : notice,
        )
      : teamUrl(workspaceId, "projects", { notice }),
  );
}

export async function updateTeamMemberBusinessRoleAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const userId = String(formData.get("userId") || "");
  let notice = "member-updated";
  try {
    assertTeamIds(userId);
    await setWorkspaceBusinessRole(
      accessToken,
      workspaceId,
      userId,
      String(formData.get("businessRole") || "employee"),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  revalidatePath("/settings/members");
  redirect(teamMemberSettingsUrl(formData, workspaceId, notice));
}

export async function saveRoutineDutyAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "routine-duty-saved";
  try {
    await saveRoutineDuty(accessToken, workspaceId, {
      taskId: String(formData.get("taskId") || "") || null,
      userId: String(formData.get("userId") || ""),
      title: formData.get("title"),
      summary: formData.get("summary"),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(
    teamUrl(workspaceId, String(formData.get("returnView") || "today"), {
      notice,
    }),
  );
}

export async function createTeamMilestoneAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(projectId);
    await insertWorkspaceRow(accessToken, "project_milestones", workspaceId, {
      id: crypto.randomUUID(),
      project_id: projectId,
      title: requiredTeamText(formData.get("title"), "里程碑名称", 180),
      due_date: formData.get("dueDate") || null,
      status: "pending",
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function updateTeamMilestoneStatusAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const milestoneId = String(formData.get("milestoneId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(milestoneId);
    const status = String(formData.get("status") || "pending");
    if (!["pending", "in_progress", "done"].includes(status))
      throw new Error("里程碑状态无效");
    await updateWorkspaceRow(
      accessToken,
      "project_milestones",
      workspaceId,
      milestoneId,
      { status },
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice }));
}

export async function createTeamRiskAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(projectId);
    await insertWorkspaceRow(accessToken, "project_risks", workspaceId, {
      id: crypto.randomUUID(),
      project_id: projectId,
      title: requiredTeamText(formData.get("title"), "风险描述", 180),
      severity: ["low", "medium", "high"].includes(
        String(formData.get("severity")),
      )
        ? formData.get("severity")
        : "medium",
      status: "open",
      owner_id: optionalUuid(formData.get("ownerId")),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function updateTeamRiskStatusAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const riskId = String(formData.get("riskId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(riskId);
    const status = String(formData.get("status") || "open");
    if (!["open", "mitigated", "closed"].includes(status))
      throw new Error("风险状态无效");
    await updateWorkspaceRow(
      accessToken,
      "project_risks",
      workspaceId,
      riskId,
      { status },
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice }));
}

export async function createTeamDecisionAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(projectId);
    await insertWorkspaceRow(accessToken, "project_decisions", workspaceId, {
      id: crypto.randomUUID(),
      project_id: projectId,
      title: requiredTeamText(formData.get("title"), "决策主题", 180),
      decision: requiredTeamText(formData.get("decision"), "决策结论", 2000),
      decided_by: optionalUuid(formData.get("decidedBy")),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function createTeamProjectMemberAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "team-project-updated";
  try {
    assertTeamIds(projectId);
    const userId = optionalUuid(formData.get("userId"));
    if (!userId) throw new Error("请选择项目成员");
    await insertWorkspaceRow(accessToken, "project_members", workspaceId, {
      project_id: projectId,
      user_id: userId,
      project_role:
        String(formData.get("projectRole") || "member")
          .trim()
          .slice(0, 30) || "member",
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function addTeamCommentAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const targetType = String(formData.get("targetType") || "task");
  const targetId = String(formData.get("targetId") || "");
  let notice = "team-comment-created";
  try {
    await createWorkspaceComment(accessToken, workspaceId, {
      targetType,
      targetId,
      body: formData.get("body"),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(
    `${teamUrl(workspaceId, "projects", { notice, [targetType]: targetId })}#${targetType === "task" ? "team-task" : "team-project"}-${targetId}`,
  );
}

export async function markTeamNotificationsReadAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const view = String(formData.get("view") || "today");
  let notice = "notifications-read";
  try {
    await markWorkspaceNotificationsRead(
      accessToken,
      workspaceId,
      formData.getAll("notificationId").map(String),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, view, { notice }));
}

export async function generateTeamReportAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "report-draft-created";
  try {
    await createWorkReportDraft(
      accessToken,
      workspaceId,
      String(formData.get("reportType") || "daily_plan"),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  const returnView = formData.get("returnView") === "today" ? "today" : "review";
  redirect(teamUrl(workspaceId, returnView, { notice }));
}

export async function saveTeamReportDraftAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "report-draft-saved";
  try {
    await saveWorkReportDraft(
      accessToken,
      workspaceId,
      String(formData.get("reportId") || ""),
      formData.get("content"),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "today", { notice }));
}

export async function submitTeamReportAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "report-submitted";
  try {
    const report = await submitWorkReport(
      accessToken,
      workspaceId,
      String(formData.get("reportId") || ""),
      formData.get("content"),
      {
        allowRevision: formData.get("mode") === "revision",
        source: "web",
      },
    );
    if (report?.ai_unavailable) notice = "report-ai-unavailable";
    else if (report?.confirmation_required)
      notice = "report-confirmation-required";
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, formData.get("returnView") === "today" ? "today" : "review", { notice }));
}

export async function confirmTeamReportPlanAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "report-submitted";
  try {
    const titles = formData.getAll("candidateTitle").map(String);
    const summaries = formData.getAll("candidateSummary").map(String);
    const kinds = formData.getAll("candidateKind").map(String);
    const projectIds = formData.getAll("candidateProjectId").map(String);
    const taskIds = formData.getAll("candidateTaskId").map(String);
    const evidence = formData.getAll("candidateEvidence").map(String);
    await confirmWorkReportPlan(
      accessToken,
      workspaceId,
      String(formData.get("reportId") || ""),
      titles.map((title, index) => ({
        title,
        summary: summaries[index] || "",
        kind: kinds[index] || "adhoc",
        projectId: projectIds[index] || "",
        existingTaskId: taskIds[index] || "",
        evidenceText: evidence[index] || title,
      })),
      { source: "web" },
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "today", { notice }));
}

export async function saveTeamReportPolicyAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "report-policy-saved";
  try {
    await saveReportPolicy(accessToken, workspaceId, {
      id: formData.get("policyId"),
      name: formData.get("name"),
      type: formData.get("reportType"),
      dueWeekday: formData.get("dueWeekday"),
      dueTime: formData.get("dueTime"),
      promptTime: formData.get("promptTime"),
      followupTime: formData.get("followupTime"),
      activeWeekdays: formData.getAll("activeWeekdays"),
      visibility: formData.get("visibility"),
      memberIds: formData.getAll("memberIds"),
      viewerIds: formData.getAll("viewerIds"),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(`/settings/workflows?${new URLSearchParams({ team: workspaceId, notice }).toString()}`);
}

export async function saveTeamAISettingsAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  let notice = "ai-settings-saved";
  try {
    await saveWorkspaceAISettings(
      accessToken,
      workspaceId,
      String(formData.get("providerId") || ""),
      String(formData.get("model") || ""),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(`/settings/integrations?${new URLSearchParams({ team: workspaceId, notice }).toString()}`);
}

export async function enableTeamDeliveryAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "delivery-enabled";
  try {
    await enableDeliveryModule(accessToken, workspaceId, projectId);
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function createDeliveryCohortAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "delivery-updated";
  try {
    await createDeliveryCohort(accessToken, workspaceId, projectId, {
      name: formData.get("name"),
      preStartDate: formData.get("preStartDate"),
      offlineStartDate: formData.get("offlineStartDate"),
      postStartDate: formData.get("postStartDate"),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function createDeliveryGroupAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "delivery-updated";
  try {
    await createDeliveryGroup(accessToken, workspaceId, projectId, {
      cohortId: formData.get("cohortId"),
      name: formData.get("name"),
      coachUserId: formData.get("coachUserId"),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function createDeliveryLearnerAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "delivery-updated";
  try {
    await createDeliveryLearner(accessToken, workspaceId, projectId, {
      groupId: formData.get("groupId"),
      name: formData.get("name"),
      note: formData.get("note"),
    });
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function createDeliveryDayPlanAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "delivery-updated";
  try {
    await createDeliveryDayPlan(
      accessToken,
      workspaceId,
      projectId,
      Object.fromEntries(formData),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function updateDeliveryProgressAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "delivery-updated";
  try {
    await updateDeliveryProgress(
      accessToken,
      workspaceId,
      projectId,
      Object.fromEntries(formData),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

export async function createDeliveryExceptionAction(formData) {
  const { accessToken, workspaceId } = await teamAccess(formData);
  const projectId = String(formData.get("projectId") || "");
  let notice = "delivery-updated";
  try {
    await createDeliveryException(
      accessToken,
      workspaceId,
      projectId,
      Object.fromEntries(formData),
    );
  } catch (error) {
    notice = teamFailureNotice(error);
  }
  revalidatePath("/");
  redirect(teamUrl(workspaceId, "projects", { notice, project: projectId }));
}

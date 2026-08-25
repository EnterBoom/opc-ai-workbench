import { markOpcNotificationsReadAction } from "@/app/actions";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { PersonalContentView } from "@/components/personal-workspace/PersonalContentView";
import { PersonalKnowledgeView } from "@/components/personal-workspace/PersonalKnowledgeView";
import { PersonalProjectsView } from "@/components/personal-workspace/PersonalProjectsView";
import { PersonalReviewView } from "@/components/personal-workspace/PersonalReviewView";
import { PersonalRunsView } from "@/components/personal-workspace/PersonalRunsView";
import { PersonalTodayView } from "@/components/personal-workspace/PersonalTodayView";
import { TeamWorkspace, TeamWorkspaceUnavailable } from "@/components/TeamWorkspace";
import { TopNav } from "@/components/TopNav";
import { analyzeTaskDependencies, getOpcDashboard, taskProgress } from "@/lib/opc.mjs";
import { buildMonthCalendar } from "@/lib/monthCalendar.mjs";
import { backendStatus, getAuthenticatedUser, listTeamWorkspaces, readWorkspaceSnapshot } from "@/lib/backend/supabase.mjs";
import { assertTeamIds, normalizeTeamSnapshot, normalizeTeamWorkspace } from "@/lib/team-collaboration.mjs";
import {
  calculateOnboardingCoverage,
  getWorkspaceBundle,
  isSafeWorkspaceId
} from "@/lib/storage";

export const dynamic = "force-dynamic";

const OPC_VIEWS = ["today", "projects", "content", "knowledge", "runs", "review"];
const NOTICE_MESSAGES = {
  "project-created": "项目已创建。下一步把当前动作拆成一条可验收任务。",
  "task-created": "任务已加入工作台，并已打开它的执行与验收信息。",
  "task-updated": "任务状态已更新。",
  "task-structured": "任务已切换为指标与完成项结构。",
  "project-updated": "项目状态已更新。",
  "task-scheduled": "任务排期和负责人已更新。",
  "dependency-created": "任务依赖已保存；冲突只提示，不会阻止现实推进。",
  "schedule-applied": "已应用你确认的下游顺延建议。",
  "comment-created": "评论已发布，@提醒已进入站内通知。",
  "project-closed": "项目复盘已保存，项目进入已完成历史。",
  "project-reopened": "项目已重新开启，可以继续增加任务。",
  "project-retro-ready": "AI 已整理项目复盘草稿；请确认内容后再送入待蒸馏区。",
  "project-retro-failed": "AI 未能生成可用复盘，项目、任务和知识库均未发生变化。",
  "run-ready": "Codex 已完成候选产物，等你在这里验收。",
  "run-failed": "本次 Codex 未完成，真实任务和知识库都没有被写入。",
  "run-accepted": "产物已采用，任务已进入待验收。",
  "intake-created": "内容已保存为待提交，原知识文档尚未修改。",
  "intake-promoted": "记录已进入知识库待蒸馏区，并已刷新知识库状态。",
  "intake-failed": "知识库暂未写入，请查看这条待蒸馏记录的错误信息。",
  "intakes-promoted": "所有记录已送入知识库待蒸馏区。",
  "intakes-partial": "部分记录未能写入，失败原因已保留在对应记录下。",
  "document-confirmed": "原知识文档已确认完成，并已刷新知识库状态。",
  "document-confirm-failed": "本次未能写入本地知识库，原文没有变化。请检查珠峰 AI Work OS 服务的知识库写入权限后重试。",
  "documents-confirmed": "已批量确认选中的草稿文档，并刷新知识库状态。",
  "documents-confirm-failed": "批量复核未能安全完成，所有文档均保持原状。",
  "document-revised": "修改已写入原知识文档，复核状态和知识库产物均已刷新。",
  "document-revision-failed": "系统无法安全完成这次修改，原文没有变化。请把要替换的原句和新句写得更明确后重试。",
  "start-project-saved": "起始项目资料已保存，当前项目和任务没有被重复创建。",
  "workspace-ready": "工作台已生成。一个真实项目和三个下一步已经进入 Today。"
  ,"distillation-ready": "本轮整理提案已生成，请逐条确认后一次应用。"
  ,"distillation-failed": "本轮整理未生成有效提案，知识库没有发生修改。"
  ,"distillation-applied": "已原子应用本轮决定，并刷新知识库看板、缺口和投喂包。"
  ,"distillation-reconciled": "已应用仍有效的提案；先前已整理的素材已自动跳过，没有重复入库。"
  ,"distillation-apply-failed": "本轮决定未能安全应用，知识库已保持原状。请检查提案状态后重试。"
};

function opcHref(workspaceId, view, extra = {}) {
  const query = new URLSearchParams({ view, ...extra });
  if (workspaceId) query.set("workspace", workspaceId);
  return `/?${query.toString()}`;
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(key) {
  return new Date(`${key}T12:00:00`);
}

function buildProjectTimeline(projects, tasks, dependencies = [], length = 30) {
  const todayDate = new Date();
  todayDate.setHours(12, 0, 0, 0);
  const startDate = new Date(todayDate);
  startDate.setDate(startDate.getDate() - 3);
  const days = Array.from({ length }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);
    return {
      key: dateKey(date),
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      isToday: dateKey(date) === dateKey(todayDate)
    };
  });
  const offset = (key) =>
    Math.round((dateFromKey(key).getTime() - startDate.getTime()) / 86400000);
  const clamp = (value) => Math.max(0, Math.min(days.length - 1, value));
  return {
    days,
    todayIndex: 3,
    rows: projects.map((project) => {
      const projectTasks = tasks.filter((task) => task.projectId === project.id);
      const done = projectTasks.filter((task) => task.status === "done").length;
      const start = clamp(offset(project.startDate || project.createdAt.slice(0, 10)));
      const end = project.deadline ? clamp(offset(project.deadline)) : days.length - 1;
      return {
        project,
        tasks: projectTasks,
        progress: projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0,
        start,
        end: Math.max(start, end),
        overdue: Boolean(
          project.deadline &&
            project.deadline < dateKey(todayDate) &&
            project.status !== "done"
        ),
        taskBars: projectTasks.flatMap((task) => {
          const taskStart = task.startDate || task.endDate || task.dueAt;
          const taskEnd = task.endDate || task.dueAt || task.startDate;
          if (!taskStart || !taskEnd) return [];
          return [{
            task,
            start: clamp(offset(taskStart)),
            end: clamp(offset(taskEnd)),
            progress: taskProgress(task).checklistTotal ? Math.round((taskProgress(task).checklistDone / taskProgress(task).checklistTotal) * 100) : task.status === "done" ? 100 : 0,
            conflicts: dependencies.filter((item) => item.conflict && (item.predecessorTaskId === task.id || item.successorTaskId === task.id))
          }];
        }),
        nodes: days.flatMap((day, column) => {
          const exactTasks = projectTasks.filter((task) => task.dueAt === day.key);
          const nodeTasks = day.isToday
            ? projectTasks.filter((task) => task.dueAt && task.dueAt <= day.key)
            : exactTasks;
          if (!day.isToday && !exactTasks.length) return [];
          return [{
            key: day.key,
            label: day.label,
            isToday: day.isToday,
            column,
            tasks: nodeTasks,
            overdue: nodeTasks.some((task) => task.dueAt < dateKey(todayDate) && task.status !== "done"),
            done: Boolean(nodeTasks.length && nodeTasks.every((task) => task.status === "done"))
          }];
        })
      };
    })
  };
}

export default async function HomePage({ searchParams }) {
  const params = await searchParams;
  const teamWorkspaceId = String(params?.team || "");
  const requestedView = String(params?.view || "today");
  if (teamWorkspaceId && ["reports", "ai"].includes(requestedView)) {
    redirect(`/?${new URLSearchParams({ team: teamWorkspaceId, view: "review" }).toString()}`);
  }
  const currentView = (teamWorkspaceId ? ["today", "projects", "tools", "review", "content", "knowledge", "runs"] : OPC_VIEWS).includes(requestedView) ? requestedView : "today";
  const backend = backendStatus();
  if (backend.enabled && !teamWorkspaceId) {
    const accessToken = (await cookies()).get("opc_access_token")?.value || "";
    if (!accessToken) redirect("/login");
    try { await getAuthenticatedUser(accessToken); } catch (error) {
      if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
      redirect("/login");
    }
    const rows = await listTeamWorkspaces(accessToken);
    const personal = rows.map(normalizeTeamWorkspace).find((item) => item?.kind === "personal");
    const target = personal || rows.map(normalizeTeamWorkspace)[0];
    if (target?.id) redirect(`/?team=${target.id}&view=${currentView}`);
    redirect("/settings/workspaces");
  }
  if (teamWorkspaceId) {
    try {
      assertTeamIds(teamWorkspaceId);
    } catch {
      notFound();
    }
    if (!backend.enabled) return <TeamWorkspaceUnavailable message={backend.message} />;
    const accessToken = (await cookies()).get("opc_access_token")?.value || "";
    try {
      const [snapshot, rows] = await Promise.all([
        readWorkspaceSnapshot(accessToken, teamWorkspaceId),
        listTeamWorkspaces(accessToken)
      ]);
      return <TeamWorkspace
        state={normalizeTeamSnapshot(snapshot)}
        currentView={currentView}
        notice={String(params?.notice || "")}
        focusTaskId={String(params?.task || "")}
        teamWorkspaces={rows.map(normalizeTeamWorkspace).filter(Boolean)}
      />;
    } catch (error) {
      if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
      if (error?.status === 401) redirect("/login");
      return <TeamWorkspaceUnavailable message={error?.message || "团队 Workspace 暂时不可用"} />;
    }
  }
  const requestedWorkspaceId = String(params?.workspace || "");
  if (requestedWorkspaceId && !isSafeWorkspaceId(requestedWorkspaceId)) notFound();
  const workspaceId = requestedWorkspaceId;
  const focusTaskId = String(params?.task || "");
  const focusRunId = String(params?.run || "");
  const selectedProjectId = String(params?.project || "");
  const selectedContentId = String(params?.content || "");
  const notice = NOTICE_MESSAGES[params?.notice] || "";
  let workspaceBundle = null;
  if (workspaceId) {
    try {
      workspaceBundle = await getWorkspaceBundle(workspaceId);
    } catch {
      notFound();
    }
  }
  const dashboard = await getOpcDashboard(workspaceId);
  const { state, today, knowledge, content } = dashboard;
  const activeProjects = state.projects.filter((project) => ["active", "waiting"].includes(project.status));
  const closingProjects = state.projects.filter((project) => project.status === "closing");
  const doneProjects = state.projects.filter((project) => project.status === "done");
  const archivedProjects = state.projects.filter((project) => project.status === "archived");
  const dependencyAnalysis = analyzeTaskDependencies(state);
  const timeline = buildProjectTimeline(activeProjects, state.tasks, dependencyAnalysis, currentView === "today" ? 30 : 30);
  const scheduleSuggestions = dependencyAnalysis.filter((item) => item.suggestion);
  const completedTasks = state.tasks.filter((task) => task.status === "done").length;
  const proposedRuns = state.runs.filter((run) => run.status === "proposed").length;
  const pendingIntakeItems = state.intakeDrafts.filter(
    (draft) => ["pending", "failed"].includes(draft.status)
  );
  const knowledgeReviewItems = knowledge.reviewItems || [];
  const knowledgeReviewCount = knowledgeReviewItems.length + pendingIntakeItems.length;
  const reviewQuestionCount = knowledgeReviewItems.filter(
    (item) => item.kind === "question"
  ).length;
  const reviewDocumentCount = knowledgeReviewItems.filter(
    (item) => item.kind === "document"
  ).length;
  const documentGroup = ["review", "draft", "gaps"].includes(params?.doc)
    ? params.doc
    : "review";
  const workspaceReviewCount = knowledgeReviewItems.filter((item) => item.kind === "workspace").length;
  const intakeReviewCount = pendingIntakeItems.length + workspaceReviewCount;
  const reviewKind = ["questions", "documents", "intakes"].includes(params?.review)
    ? params.review
    : reviewQuestionCount
      ? "questions"
      : reviewDocumentCount
        ? "documents"
        : "intakes";
  const knowledgeMode = params?.review
    ? "review"
    : params?.knowledge === "organize"
      ? "organize"
      : params?.knowledge === "distill"
        ? "distill"
        : "overview";
  const pendingProposalCount = state.distillationBatches.reduce(
    (total, batch) => total + (batch.status === "ready" ? batch.proposals.filter((proposal) => proposal.decision === "pending").length : 0),
    0
  );
  const activeBatch = state.distillationBatches.find((batch) => batch.id === params?.batch)
    || state.distillationBatches.find((batch) => ["ready", "failed"].includes(batch.status));
  const lockedDistillationSources = new Set(state.distillationBatches.filter((batch) => ["running", "ready"].includes(batch.status)).flatMap((batch) => batch.sourcePaths || []));
  const availablePendingIntakes = knowledge.pendingIntakes.filter((item) => !lockedDistillationSources.has(item.relativePath));
  const coverage = workspaceBundle ? calculateOnboardingCoverage(workspaceBundle) : null;
  const focusTask = state.tasks.find((task) => task.id === focusTaskId);
  const requestedProject = state.projects.find((project) => project.id === selectedProjectId)
    || state.projects.find((project) => project.id === focusTask?.projectId);
  const inferredScope = requestedProject?.status === "closing"
    ? "closing"
    : requestedProject?.status === "done"
      ? "done"
      : requestedProject?.status === "archived"
        ? "archived"
        : "active";
  const projectScope = ["active", "closing", "done", "archived"].includes(params?.scope)
    ? params.scope
    : inferredScope;
  const scopedProjects = {
    active: activeProjects,
    closing: closingProjects,
    done: doneProjects,
    archived: archivedProjects
  }[projectScope];
  const selectedProject = scopedProjects.find((project) => project.id === requestedProject?.id)
    || scopedProjects[0];
  const visibleProjects = selectedProject ? [selectedProject] : [];
  const defaultProjectId = activeProjects.find((project) => project.id === requestedProject?.id)?.id
    || activeProjects[0]?.id
    || "";
  const selectedContent = content.items.find((item) => item.id === selectedContentId);
  const newTaskKind =
    params?.kind === "content" || selectedContent?.stage === "draft" ? "content" : "general";
  const newTaskTitle = selectedContent
    ? `${selectedContent.title}：${selectedContent.nextAction}`
    : "";
  const newTaskSummary = selectedContent
    ? `${selectedContent.nextAction}。完成后回到内容页核对状态。`
    : "";
  const todayFocusTasks = [...today.overdue, ...today.dueToday, ...today.recommended].slice(0, 5);
  const todayFocusTotal = today.overdue.length + today.dueToday.length + today.recommended.length;
  const firstProposedRun = state.runs.find((run) => run.status === "proposed");
  const todayLabel = new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(new Date());
  const monthCalendar = buildMonthCalendar([
    ...activeProjects.map((project) => ({
      id: project.id,
      kind: "project",
      status: project.status,
      title: project.name,
      startDate: project.startDate || project.createdAt?.slice(0, 10),
      endDate: project.deadline || project.startDate,
      href: opcHref(workspaceId, "projects", { project: project.id })
    })),
    ...state.tasks.filter((task) => activeProjects.some((project) => project.id === task.projectId)).map((task) => ({
      id: task.id,
      kind: "task",
      status: task.status,
      title: task.title,
      startDate: task.startDate || task.endDate || task.dueAt,
      endDate: task.endDate || task.dueAt || task.startDate,
      href: `${opcHref(workspaceId, "projects", { task: task.id })}#task-${task.id}`
    }))
  ], new Date(), 2);
  const openTaskCount = state.tasks.filter((task) => task.status !== "done" && activeProjects.some((project) => project.id === task.projectId)).length;
  const recentRuns = state.runs.slice(0, 5);
  const unreadNotifications = state.notifications.filter((item) => !item.readAt);
  const workspaceToolNotifications = unreadNotifications.map((item) => ({
    ...item,
    href: item.targetType === "project"
      ? opcHref(workspaceId, "projects", { project: item.targetId })
      : item.targetType === "task"
        ? `${opcHref(workspaceId, "projects", { task: item.targetId })}#task-${item.targetId}`
        : opcHref(workspaceId, "runs", { run: item.targetId })
  }));
  const searchItems = [
    ...state.projects.map((item) => ({ id: item.id, type: "项目", title: item.name, subtitle: item.currentStage, href: opcHref(workspaceId, "projects", { project: item.id }) })),
    ...state.tasks.map((item) => ({ id: item.id, type: "任务", title: item.title, subtitle: item.summary, href: `${opcHref(workspaceId, "projects", { task: item.id })}#task-${item.id}` })),
    ...knowledge.documents.filter((item) => item.safeForTaskContext).map((item) => ({ id: item.id || item.relativePath, type: "知识", title: item.title, subtitle: item.moduleLabel || item.module, href: opcHref(workspaceId, "knowledge") })),
    ...state.runs.map((item) => ({ id: item.id, type: "Codex", title: state.tasks.find((task) => task.id === item.taskId)?.title || "执行记录", subtitle: item.summary || item.status, href: `${opcHref(workspaceId, "runs", { run: item.id })}#run-${item.id}` }))
  ];
  const workspaceToolsProps = {
    items: searchItems,
    notifications: workspaceToolNotifications,
    workspaceId,
    markReadAction: markOpcNotificationsReadAction,
    view: currentView,
    showNewMenu: false
  };
  const greetingName = String(workspaceBundle?.workspace?.name || state.workspace?.name || "Vanya")
    .replace(/\s*(OPC|工作台).*$/i, "") || "Vanya";
  const todayHrefs = {
    projects: opcHref(workspaceId, "projects"),
    activeProjects: opcHref(workspaceId, "projects", { scope: "active" }),
    closingProjects: opcHref(workspaceId, "projects", { scope: "closing" }),
    newTask: opcHref(workspaceId, "projects", { create: "task" }),
    knowledgeReview: opcHref(workspaceId, "knowledge", { review: reviewKind }),
    runs: opcHref(workspaceId, "runs"),
    taskById: Object.fromEntries(state.tasks.map((task) => [
      task.id,
      `${opcHref(workspaceId, "projects", { task: task.id })}#task-${task.id}`
    ])),
    projectById: Object.fromEntries(activeProjects.map((project) => [
      project.id,
      opcHref(workspaceId, "projects", { project: project.id })
    ])),
    runById: Object.fromEntries(state.runs.map((run) => [
      run.id,
      `${opcHref(workspaceId, "runs", { run: run.id })}#run-${run.id}`
    ]))
  };
  const projectHrefs = {
    scopeByName: Object.fromEntries(["active", "closing", "done", "archived"].map((scope) => [
      scope,
      opcHref(workspaceId, "projects", { scope })
    ])),
    projectById: Object.fromEntries(scopedProjects.map((project) => [
      project.id,
      opcHref(workspaceId, "projects", { scope: projectScope, project: project.id })
    ])),
    newTaskByProjectId: Object.fromEntries(activeProjects.map((project) => [
      project.id,
      opcHref(workspaceId, "projects", { create: "task", project: project.id })
    ])),
    retrospectiveByProjectId: Object.fromEntries(doneProjects.flatMap((project) => {
      const draft = state.intakeDrafts.find((item) => item.kind === "project_retrospective" && item.projectId === project.id);
      return draft ? [[project.id, opcHref("", "knowledge", draft.status === "promoted" ? { knowledge: "organize" } : { review: "intakes" })]] : [];
    })),
    runById: Object.fromEntries(state.runs.map((run) => [
      run.id,
      `${opcHref(workspaceId, "runs", { run: run.id })}#run-${run.id}`
    ]))
  };
  const knowledgeHrefs = {
    overview: opcHref(workspaceId, "knowledge"),
    distill: opcHref("", "knowledge", { knowledge: "distill" }),
    organize: opcHref("", "knowledge", { knowledge: "organize" }),
    chat: workspaceId ? `/chat/${workspaceId}` : "",
    review: {
      questions: opcHref(workspaceId, "knowledge", { review: "questions" }),
      documents: opcHref(workspaceId, "knowledge", { review: "documents" }),
      intakes: opcHref(workspaceId, "knowledge", { review: "intakes" })
    },
    documentGroup: {
      review: opcHref(workspaceId, "knowledge", { review: "documents", doc: "review" }),
      draft: opcHref(workspaceId, "knowledge", { review: "documents", doc: "draft" }),
      gaps: opcHref(workspaceId, "knowledge", { review: "documents", doc: "gaps" })
    },
    documentByPath: Object.fromEntries(knowledgeReviewItems
      .filter((item) => item.kind === "document")
      .map((item) => [item.relativePath, `/knowledge/document?path=${encodeURIComponent(item.relativePath)}`]))
  };
  const contentTaskHref = opcHref(workspaceId, "projects", { create: "task", kind: "content" });
  const contentItemTaskHrefs = Object.fromEntries(content.items.map((item) => [item.id, opcHref(workspaceId, "projects", {
    create: "task",
    content: item.id,
    kind: item.stage === "draft" ? "content" : "general"
  })]));
  const runsTaskHref = opcHref(workspaceId, "projects", { create: "task" });

  return (
    <main className="page-shell workspace-app">
      <TopNav
        currentPath="/"
        currentView={currentView}
        knowledgeReviewCount={knowledgeReviewCount}
        workspaceId={workspaceId}
        setupMissingCount={coverage?.percent < 80 ? coverage.missingCount : 0}
        sidebar
      />
      <div className="shell workspace-shell">
        {notice ? <p className="action-feedback" role="status">{notice}</p> : null}
        <section className="scope-banner personal"><div><strong>本地个人范围</strong><span>项目、任务、评论和私人知识保存在当前本机 JSON，不会自动同步或发布到团队 Workspace。</span></div><span className="role-chip">个人工作台</span></section>
        <PersonalTodayView
          hidden={currentView !== "today"}
          hero={{
            greetingName,
            todayLabel,
            completedTasks,
            openTaskCount,
            knowledgeReviewCount,
            proposedRuns
          }}
          today={today}
          focus={{ tasks: todayFocusTasks, total: todayFocusTotal }}
          projects={{
            all: state.projects,
            active: activeProjects,
            closing: closingProjects,
            defaultProjectId
          }}
          tasks={state.tasks}
          members={state.members}
          runs={{ recent: recentRuns, firstProposed: firstProposedRun }}
          planning={{ monthCalendar, timeline }}
          todayHrefs={todayHrefs}
          workspaceId={workspaceId}
          workspaceToolsProps={workspaceToolsProps}
        />

        <PersonalProjectsView
          hidden={currentView !== "projects"}
          workspaceId={workspaceId}
          workspaceToolsProps={workspaceToolsProps}
          focusTaskId={focusTaskId}
          createProject={{ initiallyOpen: params?.create === "project" }}
          newTask={{
            defaultProjectId,
            kind: newTaskKind,
            title: newTaskTitle,
            summary: newTaskSummary,
            initiallyOpen: params?.create === "task"
          }}
          projects={{
            active: activeProjects,
            closing: closingProjects,
            done: doneProjects,
            archived: archivedProjects,
            scoped: scopedProjects,
            selected: selectedProject,
            visible: visibleProjects,
            scope: projectScope
          }}
          tasks={state.tasks}
          members={state.members}
          runs={state.runs}
          comments={state.comments}
          intakeDrafts={state.intakeDrafts}
          planning={{ timeline, scheduleSuggestions, dependencyAnalysis }}
          projectHrefs={projectHrefs}
        />

        <PersonalContentView
          content={content}
          hidden={currentView !== "content"}
          itemTaskHrefs={contentItemTaskHrefs}
          newTaskHref={contentTaskHref}
          workspaceToolsProps={workspaceToolsProps}
        />

        <PersonalKnowledgeView
          hidden={currentView !== "knowledge"}
          workspaceId={workspaceId}
          workspaceToolsProps={workspaceToolsProps}
          knowledge={knowledge}
          navigation={{
            mode: knowledgeMode,
            reviewKind,
            documentGroup
          }}
          counts={{
            totalReview: knowledgeReviewCount,
            questions: reviewQuestionCount,
            documents: reviewDocumentCount,
            intakes: intakeReviewCount,
            pendingProposals: pendingProposalCount
          }}
          intakes={{
            pending: pendingIntakeItems,
            availablePending: availablePendingIntakes
          }}
          distillation={{ activeBatch }}
          review={{ items: knowledgeReviewItems }}
          projects={{ all: state.projects, active: activeProjects }}
          knowledgeHrefs={knowledgeHrefs}
        />

        <PersonalRunsView
          focusRunId={focusRunId}
          hidden={currentView !== "runs"}
          newTaskHref={runsTaskHref}
          runs={state.runs}
          tasks={state.tasks}
          workspaceId={workspaceId}
          workspaceToolsProps={workspaceToolsProps}
        />
        {currentView === "review" ? <PersonalReviewView state={state} /> : null}
      </div>
    </main>
  );
}

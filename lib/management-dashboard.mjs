import { analyzeTaskDependencies } from "./opc.mjs";
import { currentTasks } from "./team-collaboration.mjs";

const MANAGEMENT_ROLES = new Set(["owner", "admin"]);

function ratio(done, total) {
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

function metricMet(metric) {
  if (metric.actualValue === null || metric.actualValue === undefined)
    return null;
  if (metric.operator === "lte")
    return Number(metric.actualValue) <= Number(metric.targetValue);
  if (metric.operator === "eq")
    return Number(metric.actualValue) === Number(metric.targetValue);
  return Number(metric.actualValue) >= Number(metric.targetValue);
}

function teamHref(workspaceId, view, extra = {}, hash = "") {
  return `/?${new URLSearchParams({ team: workspaceId, view, ...extra }).toString()}${hash}`;
}

function taskView(workspaceId, task, projects) {
  return {
    id: task.id,
    title: task.title,
    status: task.status,
    blocker: task.blocker || "",
    dueAt: task.endDate || task.dueAt || "",
    projectName:
      projects.find((project) => project.id === task.projectId)?.name ||
      "未归属项目",
    href: teamHref(
      workspaceId,
      "projects",
      { task: task.id },
      `#team-task-${task.id}`,
    ),
  };
}

export function buildManagementDashboard(
  state,
  {
    today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Shanghai",
    }),
  } = {},
) {
  const me = (state?.members || []).find(
    (member) => member.id === state?.userId,
  );
  const directReportIds = new Set(
    state?.userId
      ? (state?.members || [])
          .filter((member) => member.managerId === state.userId)
          .map((member) => member.id)
      : [],
  );
  const canView =
    MANAGEMENT_ROLES.has(state?.role) ||
    me?.businessRole === "boss" ||
    directReportIds.size > 0;
  if (!canView) throw new Error("当前角色无权查看管理驾驶舱");
  const projects = state.projects || [];
  const tasks =
    MANAGEMENT_ROLES.has(state?.role) || me?.businessRole === "boss"
      ? state.tasks || []
      : (state.tasks || []).filter((task) =>
          directReportIds.has(task.assigneeId),
        );
  const current = currentTasks({ ...state, tasks });
  const runs = state.runs || [];
  const workspaceId = state.workspaceId;
  const taskMap = new Map(tasks.map((task) => [task.id, task]));
  const allMetrics = tasks.flatMap((task) => task.metrics || []);
  const allChecklist = tasks.flatMap((task) => task.checklist || []);
  const metMetrics = allMetrics.filter(
    (metric) => metricMet(metric) === true,
  ).length;
  const pendingMetrics = allMetrics.filter(
    (metric) => metricMet(metric) === null,
  ).length;
  const completedTasks = tasks.filter((task) => task.status === "done").length;
  const overdue = current.filter(
    (task) =>
      (task.endDate || task.dueAt) && (task.endDate || task.dueAt) < today,
  );
  const waiting = current.filter((task) => task.status === "waiting");
  const currentIds = new Set(current.map((task) => task.id));
  const dependencies = analyzeTaskDependencies({ ...state, tasks }).filter(
    (dependency) =>
      dependency.conflict && currentIds.has(dependency.successorTaskId),
  );
  const closeouts = projects.filter((project) => project.status === "closing");
  const proposedRuns = runs.filter((run) => run.status === "proposed");
  const projectRisks = state.projectRisks || [];
  const projectMilestones = state.projectMilestones || [];
  const openRisks = projectRisks.filter((risk) => risk.status === "open");
  const highRisks = openRisks.filter((risk) => risk.severity === "high");

  const projectResults = projects.map((project) => {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);
    const projectMetrics = projectTasks.flatMap((task) => task.metrics || []);
    const projectChecklist = projectTasks.flatMap(
      (task) => task.checklist || [],
    );
    return {
      id: project.id,
      name: project.name,
      goal: project.goal || "",
      status: project.status,
      ownerId: project.ownerId || "",
      deadline: project.deadline || "",
      nextAction: project.nextAction || "",
      tasks: ratio(
        projectTasks.filter((task) => task.status === "done").length,
        projectTasks.length,
      ),
      metrics: ratio(
        projectMetrics.filter((metric) => metricMet(metric) === true).length,
        projectMetrics.length,
      ),
      checklist: ratio(
        projectChecklist.filter((item) => item.done).length,
        projectChecklist.length,
      ),
      riskCount:
        overdue.filter((task) => task.projectId === project.id).length +
        waiting.filter((task) => task.projectId === project.id).length +
        dependencies.filter(
          (item) => taskMap.get(item.successorTaskId)?.projectId === project.id,
        ).length +
        projectRisks.filter(
          (risk) => risk.projectId === project.id && risk.status === "open",
        ).length,
      href: teamHref(
        workspaceId,
        "projects",
        { project: project.id },
        `#team-project-${project.id}`,
      ),
    };
  });

  const projectHealth = projects.map((project) => {
    const milestones = projectMilestones
      .filter((item) => item.projectId === project.id)
      .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
    const nextMilestone = milestones.find((item) => item.status !== "done");
    const openRisksForProject = projectRisks.filter(
      (item) => item.projectId === project.id && item.status === "open",
    );
    const milestoneOverdue =
      nextMilestone && nextMilestone.dueDate && nextMilestone.dueDate < today;
    return {
      id: project.id,
      name: project.name,
      status: project.status,
      currentStage: project.currentStage || "",
      nextMilestone: nextMilestone?.title || "",
      nextMilestoneDue: nextMilestone?.dueDate || "",
      milestoneOverdue: Boolean(milestoneOverdue),
      milestoneProgress: milestones.length
        ? `${milestones.filter((item) => item.status === "done").length}/${milestones.length}`
        : "0/0",
      openRisks: openRisksForProject.map((risk) => ({
        id: risk.id,
        title: risk.title,
        severity: risk.severity,
      })),
      riskCount: openRisksForProject.length,
      needsAttention: Boolean(
        overdue.some((task) => task.projectId === project.id) ||
          milestoneOverdue ||
          highRisks.some((risk) => risk.projectId === project.id),
      ),
      href: teamHref(
        workspaceId,
        "projects",
        { project: project.id },
        `#team-project-${project.id}`,
      ),
    };
  });

  const attention = [
    ...overdue.slice(0, 3).map((task) => ({
      kind: "逾期任务",
      title: task.title,
      reason: `截止 ${task.endDate || task.dueAt}`,
      href: taskView(workspaceId, task, projects).href,
    })),
    ...highRisks.slice(0, 3).map((risk) => ({
      kind: "高风险",
      title: risk.title,
      reason: "未缓解的高风险",
      href: teamHref(
        workspaceId,
        "projects",
        { project: risk.projectId },
        `#team-project-${risk.projectId}`,
      ),
    })),
    ...closeouts.slice(0, 3).map((project) => ({
      kind: "待收尾项目",
      title: project.name,
      reason: "任务已完成，等待复盘",
      href: teamHref(
        workspaceId,
        "projects",
        { project: project.id },
        `#team-project-${project.id}`,
      ),
    })),
    ...proposedRuns.slice(0, 3).map((run) => ({
      kind: "候选产物待验收",
      title: taskMap.get(run.taskId)?.title || "团队任务",
      reason: run.summary || "待验收",
      href: teamHref(
        workspaceId,
        "runs",
        { run: run.id },
        `#team-run-${run.id}`,
      ),
    })),
  ].slice(0, 8);

  const visibleMembers =
    MANAGEMENT_ROLES.has(state?.role) || me?.businessRole === "boss"
      ? state.members || []
      : (state.members || []).filter((member) =>
          directReportIds.has(member.id),
        );
  const members = visibleMembers.map((member) => {
    const ownedProjectIds = new Set(
      projects
        .filter((project) => project.ownerId === member.id)
        .map((project) => project.id),
    );
    const scope = tasks.filter(
      (task) =>
        task.assigneeId === member.id ||
        (!task.assigneeId && ownedProjectIds.has(task.projectId)),
    );
    return {
      id: member.id,
      name: member.name,
      role: member.role,
      active: scope.filter((task) => task.status !== "done").length,
      done: scope.filter((task) => task.status === "done").length,
      overdue: scope.filter((task) =>
        overdue.some((item) => item.id === task.id),
      ).length,
      waiting: scope.filter((task) => task.status === "waiting").length,
      tasks: scope.map((task) => taskView(workspaceId, task, projects)),
    };
  });

  const visibleMemberIds = new Set(visibleMembers.map((member) => member.id));
  const dailyPolicyIds = new Set(
    (state.reportPolicies || [])
      .filter((policy) => policy.reportType === "daily_plan" && policy.enabled)
      .map((policy) => policy.id),
  );
  const expectedReportIds = new Set(
    (state.reportPolicyMembers || [])
      .filter(
        (assignment) =>
          dailyPolicyIds.has(assignment.policyId) &&
          visibleMemberIds.has(assignment.userId),
      )
      .map((assignment) => assignment.userId),
  );
  const todayReports = (state.workReports || []).filter(
    (report) =>
      report.reportType === "daily_plan" &&
      report.periodEnd === today &&
      expectedReportIds.has(report.userId),
  );
  const submittedReports = todayReports.filter((report) =>
    ["submitted", "late"].includes(report.status),
  );
  const growth = (state.runs || [])
    .filter(
      (run) =>
        run.runType === "growth" && visibleMemberIds.has(run.subjectUserId),
    )
    .slice(0, 12)
    .map((run) => ({
      id: run.id,
      userId: run.subjectUserId,
      name:
        visibleMembers.find((member) => member.id === run.subjectUserId)
          ?.name || "成员",
      summary: run.summary || "暂无建议",
      date: (run.completedAt || run.createdAt || "").slice(0, 10),
      progress: run.artifact?.progress || [],
      blockers: run.artifact?.recurringBlockers || [],
    }));

  const repeated = new Map();
  for (const task of current) {
    const label = String(task.blocker || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!label) continue;
    const key = label.toLocaleLowerCase("zh-CN");
    const group = repeated.get(key) || { label, tasks: [] };
    group.tasks.push(taskView(workspaceId, task, projects));
    repeated.set(key, group);
  }

  return {
    workspace: {
      id: workspaceId,
      name: state.workspace?.name || "团队 Workspace",
      role: state.role,
    },
    totals: {
      projects: projects.length,
      activeProjects: projects.filter((project) =>
        ["active", "waiting"].includes(project.status),
      ).length,
      taskCompletion: ratio(completedTasks, tasks.length),
      metricAttainment: ratio(metMetrics, allMetrics.length),
      pendingMetrics,
      checklistCompletion: ratio(
        allChecklist.filter((item) => item.done).length,
        allChecklist.length,
      ),
    },
    projectResults,
    projectHealth,
    members,
    attention,
    risks: {
      overdue: overdue.map((task) => taskView(workspaceId, task, projects)),
      waiting: waiting.map((task) => taskView(workspaceId, task, projects)),
      dependencies: dependencies.map((dependency) => ({
        id: dependency.id,
        type: dependency.type,
        predecessor:
          taskMap.get(dependency.predecessorTaskId)?.title || "前置任务",
        successor: taskMap.get(dependency.successorTaskId)?.title || "后续任务",
        reason: dependency.dateConflict
          ? `排期早于 ${dependency.requiredDate}`
          : "前置任务尚未完成",
        href: taskMap.has(dependency.successorTaskId)
          ? taskView(
              workspaceId,
              taskMap.get(dependency.successorTaskId),
              projects,
            ).href
          : teamHref(workspaceId, "projects"),
      })),
      closeouts: closeouts.map((project) => ({
        id: project.id,
        name: project.name,
        href: teamHref(
          workspaceId,
          "projects",
          { project: project.id },
          `#team-project-${project.id}`,
        ),
      })),
      proposedRuns: proposedRuns.map((run) => ({
        id: run.id,
        taskTitle: taskMap.get(run.taskId)?.title || "团队任务",
        summary: run.summary || "暂无候选摘要",
        createdAt: run.createdAt || "",
        href: teamHref(
          workspaceId,
          "runs",
          { run: run.id },
          `#team-run-${run.id}`,
        ),
      })),
    },
    retrospectives: projects
      .filter((project) => project.closeoutSummary)
      .map((project) => ({
        id: project.id,
        projectName: project.name,
        summary: project.closeoutSummary,
        completedAt: project.completedAt || "",
        href: teamHref(
          workspaceId,
          "projects",
          { project: project.id },
          `#team-project-${project.id}`,
        ),
      })),
    repeatedIssues: [...repeated.values()]
      .filter((group) => group.tasks.length > 1)
      .sort((a, b) => b.tasks.length - a.tasks.length),
    reportCompliance: {
      expected: expectedReportIds.size,
      submitted: submittedReports.length,
      late: submittedReports.filter((report) => report.status === "late")
        .length,
      missing: Math.max(0, expectedReportIds.size - submittedReports.length),
    },
    growth,
  };
}

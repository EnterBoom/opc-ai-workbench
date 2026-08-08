const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function profile(member) {
  return Array.isArray(member.profiles) ? member.profiles[0] : member.profiles || {};
}

export function normalizeTeamWorkspace(row) {
  const workspace = Array.isArray(row?.workspaces) ? row.workspaces[0] : row?.workspaces;
  return workspace ? { ...workspace, role: row.role } : null;
}

export function normalizeTeamSnapshot(snapshot) {
  const metrics = (snapshot.task_metrics || []).map((metric) => ({
    ...metric,
    taskId: metric.task_id,
    targetValue: metric.target_value,
    actualValue: metric.actual_value
  }));
  const checklist = (snapshot.task_checklist || []).map((item) => ({
    ...item,
    taskId: item.task_id,
    completedAt: item.completed_at || ""
  }));
  const members = (snapshot.workspace_members || []).map((member) => {
    const details = profile(member);
    return {
      id: member.user_id,
      name: details.display_name || details.email?.split("@")[0] || "未命名成员",
      email: details.email || "",
      role: member.role,
      departmentId: member.department_id || "",
      managerId: member.manager_id || "",
      positionTitle: member.position_title || ""
    };
  });
  const projects = (snapshot.projects || []).map((project) => ({
    ...project,
    ownerId: project.owner_id || "",
    currentStage: project.current_stage || "",
    nextAction: project.next_action || "",
    startDate: project.start_date || "",
    closeoutSummary: project.closeout_summary || "",
    createdAt: project.created_at || "",
    updatedAt: project.updated_at || ""
  }));
  const tasks = (snapshot.tasks || []).map((task) => ({
    ...task,
    projectId: task.project_id,
    assigneeId: task.assignee_id || "",
    startDate: task.start_date || "",
    endDate: task.end_date || "",
    dueAt: task.end_date || "",
    workType: task.work_type || "project",
    plannedDate: task.planned_date || "",
    completedAt: task.completed_at || "",
    resultStatus: task.result_status || "pending",
    createdBy: task.created_by || "",
    waitingOnUserId: task.waiting_on_user_id || "",
    createdAt: task.created_at || "",
    updatedAt: task.updated_at || "",
    metrics: metrics.filter((item) => item.task_id === task.id),
    checklist: checklist.filter((item) => item.task_id === task.id)
  }));
  const workResults = (snapshot.work_results || []).map((result) => ({
    ...result,
    workItemId: result.work_item_id,
    userId: result.user_id || "",
    submittedAt: result.submitted_at || "",
    reviewedBy: result.reviewed_by || "",
    reviewedAt: result.reviewed_at || "",
    createdAt: result.created_at || ""
  }));
  const workEvents = (snapshot.work_events || []).map((event) => ({
    ...event,
    userId: event.user_id || "",
    workItemId: event.work_item_id || "",
    projectId: event.project_id || "",
    eventType: event.event_type || "",
    fromState: event.from_state || "",
    toState: event.to_state || "",
    createdAt: event.created_at || ""
  }));
  const projectMilestones = (snapshot.project_milestones || []).map((item) => ({
    ...item,
    projectId: item.project_id || "",
    dueDate: item.due_date || "",
    createdAt: item.created_at || ""
  }));
  const projectRisks = (snapshot.project_risks || []).map((item) => ({
    ...item,
    projectId: item.project_id || "",
    ownerId: item.owner_id || "",
    createdAt: item.created_at || ""
  }));
  const projectDecisions = (snapshot.project_decisions || []).map((item) => ({
    ...item,
    projectId: item.project_id || "",
    decidedBy: item.decided_by || "",
    createdAt: item.created_at || ""
  }));
  const projectMembers = (snapshot.project_members || []).map((item) => ({
    ...item,
    projectId: item.project_id || "",
    userId: item.user_id || "",
    projectRole: item.project_role || "member",
    createdAt: item.created_at || ""
  }));
  const departments = (snapshot.departments || []).map((item) => ({
    ...item,
    workspaceId: item.workspace_id || "",
    leaderId: item.leader_id || "",
    parentId: item.parent_id || "",
    createdAt: item.created_at || ""
  }));
  const taskCollaborators = (snapshot.task_collaborators || []).map((item) => ({
    ...item,
    workspaceId: item.workspace_id || "",
    taskId: item.task_id || "",
    userId: item.user_id || "",
    createdAt: item.created_at || ""
  }));
  return {
    workspace: snapshot.workspace,
    workspaceId: snapshot.workspaceId,
    role: snapshot.role,
    userId: snapshot.userId,
    members,
    projects,
    tasks,
    workResults,
    workEvents,
    projectMilestones,
    projectRisks,
    projectDecisions,
    projectMembers,
    departments,
    taskCollaborators,
    taskDependencies: (snapshot.task_dependencies || []).map((dependency) => ({
      ...dependency,
      predecessorTaskId: dependency.predecessor_task_id,
      successorTaskId: dependency.successor_task_id,
      lagDays: dependency.lag_days || 0,
      createdAt: dependency.created_at || ""
    })),
    comments: (snapshot.comments || []).map((comment) => ({
      ...comment,
      targetType: comment.target_type,
      targetId: comment.target_id,
      authorId: comment.author_id,
      createdAt: comment.created_at
    })),
    notifications: (snapshot.notifications || []).map((item) => ({
      ...item,
      targetType: item.target_type,
      targetId: item.target_id,
      readAt: item.read_at || "",
      createdAt: item.created_at
    })),
    runs: (snapshot.assistant_runs || []).map((run) => ({
      ...run,
      taskId: run.task_id || "",
      createdAt: run.created_at || "",
      completedAt: run.completed_at || ""
    })),
    knowledge: snapshot.knowledge_items || []
  };
}

export function tasksForMember(state) {
  const ownedProjects = new Set(state.projects.filter((project) => project.ownerId === state.userId).map((project) => project.id));
  return state.tasks.filter((task) =>
    task.status !== "done" && (task.assigneeId === state.userId || (!task.assigneeId && ownedProjects.has(task.projectId)))
  );
}

export function tasksPlannedForMember(state, plannedDate) {
  const mine = tasksForMember(state);
  return mine.filter((task) => task.plannedDate === plannedDate);
}

export function collaboratingTasksForMember(state) {
  const ownedIds = new Set(tasksForMember(state).map((task) => task.id));
  const collaboratorTaskIds = new Set(
    (state.taskCollaborators || [])
      .filter((item) => item.userId === state.userId)
      .map((item) => item.taskId)
  );

  return (state.tasks || []).filter((task) =>
    task.status !== "done"
    && collaboratorTaskIds.has(task.id)
    && !ownedIds.has(task.id)
  );
}

export function tasksWaitingOnMember(state) {
  return (state.tasks || []).filter((task) =>
    task.status !== "done" && task.waitingOnUserId === state.userId
  );
}

export function tasksMemberIsWaitingFor(state) {
  return tasksForMember(state).filter((task) =>
    task.status !== "done"
    && Boolean(task.waitingOnUserId)
    && task.waitingOnUserId !== state.userId
  );
}

export function collaboratorIdsForTask(state, taskId) {
  return (state.taskCollaborators || [])
    .filter((item) => item.taskId === taskId)
    .map((item) => item.userId);
}

export function mentionedMemberIds(body, members, authorId = "") {
  const names = new Set([...String(body || "").matchAll(/@([\p{Letter}\p{Number}_-]+)/gu)].map((match) => match[1]));
  return members.filter((member) => member.id !== authorId && names.has(member.name)).map((member) => member.id);
}

export function assertTeamIds(...ids) {
  if (ids.some((id) => !UUID.test(String(id || "")))) throw new Error("团队数据 ID 无效");
}

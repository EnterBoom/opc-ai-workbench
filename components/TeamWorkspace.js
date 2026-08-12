import Link from "next/link";
import {
  addTeamCommentAction,
  createTeamDecisionAction,
  createTeamMilestoneAction,
  createTeamProjectAction,
  createTeamProjectMemberAction,
  createTeamRiskAction,
  createTeamTaskAction,
  markTeamNotificationsReadAction,
  submitTeamWorkResultAction,
  updateTeamProjectOwnerAction,
  updateTeamMilestoneStatusAction,
  updateTeamRiskStatusAction,
  updateTeamTaskAction
} from "@/app/actions";
import { FormDialog } from "@/components/FormDialog";
import { TopNav } from "@/components/TopNav";
import { WorkspaceTools } from "@/components/WorkspaceTools";
import { DashboardPlanningBoard } from "@/components/DashboardPlanningBoard";
import { buildMonthCalendar } from "@/lib/monthCalendar.mjs";
import { buildEmployeeInsights } from "@/lib/insights.mjs";
import { buildManagerInsights } from "@/lib/insights.mjs";
import { buildDailyReview, buildWeeklyReview } from "@/lib/review.mjs";
import { buildManagementDashboard } from "@/lib/management-dashboard.mjs";
import { buildWorkbenchView, resolvePerspective } from "@/lib/workbench-view.mjs";
import {
  collaboratorIdsForTask,
  collaboratingTasksForMember,
  tasksForMember,
  tasksMemberIsWaitingFor,
  tasksPlannedForMember,
  tasksWaitingOnMember
} from "@/lib/team-collaboration.mjs";
import { workspaceDateKey } from "@/lib/workspace-time.mjs";

const ROLE_LABELS = { owner: "负责人", admin: "管理员", member: "成员" };
const TASK_STATUS_LABELS = {
  inbox: "收件箱",
  planned: "已计划",
  in_progress: "进行中",
  waiting: "等待中",
  review: "待验收",
  done: "已完成"
};
const NOTICES = {
  "team-project-created": "团队项目已创建。",
  "team-task-created": "团队任务已创建。",
  "team-project-updated": "项目负责人已更新。",
  "team-task-updated": "任务负责人和状态已更新。",
  "team-comment-created": "评论已发布，@成员已收到站内通知。",
  "notifications-read": "通知已标为已读。",
  "permission-denied": "当前角色无权执行这项操作，服务端已拒绝。",
  "login-required": "登录已过期，请重新登录。",
  "team-action-failed": "操作未完成，团队数据没有被伪装成已更新。"
};

function href(workspaceId, view, extra = {}) {
  return `/?${new URLSearchParams({ team: workspaceId, view, ...extra }).toString()}`;
}

function memberName(members, id) {
  return members.find((member) => member.id === id)?.name || "暂未指派";
}

function dateFromKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function buildTimeline(projects, tasks, length = 30) {
  const todayDate = new Date();
  todayDate.setHours(12, 0, 0, 0);
  const startDate = new Date(todayDate);
  startDate.setDate(startDate.getDate() - 3);
  const days = Array.from({ length }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);
    return { key: dateKey(date), label: `${date.getMonth() + 1}/${date.getDate()}`, isToday: dateKey(date) === dateKey(todayDate) };
  });
  const offset = (key) => Math.round((dateFromKey(key).getTime() - startDate.getTime()) / 86400000);
  const clamp = (value) => Math.max(0, Math.min(days.length - 1, value));
  return {
    days,
    todayIndex: 3,
    rows: projects.map((project) => {
      const projectTasks = tasks.filter((task) => task.projectId === project.id);
      const done = projectTasks.filter((task) => task.status === "done").length;
      const start = project.startDate ? clamp(offset(project.startDate)) : 0;
      const end = project.deadline ? clamp(offset(project.deadline)) : days.length - 1;
      return {
        project,
        tasks: projectTasks,
        progress: projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0,
        start,
        end: Math.max(start, end),
        overdue: Boolean(project.deadline && project.deadline < dateKey(todayDate) && project.status !== "done"),
        taskBars: projectTasks.flatMap((task) => {
          const taskStart = task.startDate || task.endDate;
          const taskEnd = task.endDate || task.startDate;
          if (!taskStart || !taskEnd) return [];
          const doneItems = (task.checklist || []).filter((item) => item.done).length;
          return [{
            task,
            start: clamp(offset(taskStart)),
            end: clamp(offset(taskEnd)),
            progress: (task.checklist || []).length ? Math.round((doneItems / task.checklist.length) * 100) : task.status === "done" ? 100 : 0,
            conflicts: []
          }];
        }),
        nodes: days.flatMap((day, column) => {
          const exact = projectTasks.filter((task) => task.endDate === day.key || task.dueAt === day.key);
          const nodeTasks = day.isToday ? projectTasks.filter((task) => task.endDate || task.dueAt ? (task.dueAt || task.endDate) <= day.key : false) : exact;
          if (!day.isToday && !exact.length) return [];
          return [{ key: day.key, label: day.label, isToday: day.isToday, tasks: nodeTasks.slice(0, 3), column }];
        }).filter(Boolean)
      };
    })
  };
}

function ScopeBanner({ state, perspective = "mine" }) {
  const isTeam = state.workspace.kind === "team";
  return <section className={`scope-banner ${isTeam ? "team" : "personal"}`}><div><strong>{perspective === "team" ? "团队态势" : isTeam ? "我的团队工作" : "云端个人范围"}</strong><span>{perspective === "team" ? "只呈现需要管理者判断的风险、等待和项目变化，不做员工监控。" : isTeam ? "聚焦我的主责、协作与等待；团队数据仍受当前 Workspace 权限保护。" : "这里只展示你的账号数据，不会自动发布到团队 Workspace。"}</span></div><div className="scope-banner-actions"><span className="role-chip">我的角色 · {ROLE_LABELS[state.role] || state.role}</span></div></section>;
}

function MemberPanel({ state }) {
  return <section className="card team-member-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">◎</span><h2>协作成员</h2></div><span>{state.members.length} 人 · {state.departments?.length || 0} 部门</span></div><div className="team-member-summary-list">{state.members.slice(0, 8).map((member) => <span className="role-chip" key={member.id}>{member.name} · {member.positionTitle || ROLE_LABELS[member.role]}</span>)}</div><div className="dialog-actions"><Link className="button ghost" href={`/settings/integrations?team=${state.workspaceId}`}>{["owner", "admin"].includes(state.role) ? "管理成员与岗位" : "查看我的组织信息"}</Link></div></section>;
}

function CommentThread({ state, targetType, targetId, title }) {
  const comments = state.comments.filter((item) => item.targetType === targetType && item.targetId === targetId);
  return <FormDialog label={`评论 ${comments.length || ""}`} title={`评论：${title}`} secondary><div className="comment-list">{comments.length ? comments.map((comment) => <article key={comment.id}><strong>{memberName(state.members, comment.authorId)}</strong><p>{comment.body}</p><time>{comment.createdAt?.slice(0, 16).replace("T", " ")}</time></article>) : <p>还没有评论。</p>}</div><form action={addTeamCommentAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="targetType" value={targetType} /><input type="hidden" name="targetId" value={targetId} /><textarea name="body" rows={3} placeholder={`写评论；输入 ${state.members.filter((member) => member.id !== state.userId).slice(0, 3).map((member) => `@${member.name}`).join("、") || "@成员名"} 可提醒成员`} required /><button className="button" type="submit">发布评论</button></form></FormDialog>;
}

function TaskRow({ state, task, returnView = "projects" }) {
  const latestResult = state.workResults?.find((result) => result.workItemId === task.id);
  const collaboratorIds = collaboratorIdsForTask(state, task.id);
  const collaboratorNames = collaboratorIds.map((id) => memberName(state.members, id)).filter(Boolean).join("、") || "无";
  const projectName = state.projects.find((item) => item.id === task.projectId)?.name || "日常工作";
  return <article className="team-task-row" id={`team-task-${task.id}`}><div className="team-task-main"><span className={`status-pill status-${task.status}`}>{TASK_STATUS_LABELS[task.status] || task.status}</span><div><strong>{task.title}</strong><p>{task.summary || "待补充任务说明"}</p>{task.blocker ? <p className="team-task-blocker">阻塞：{task.blocker}</p> : null}</div><time>{task.endDate || "未设日期"}</time></div><div className="task-collaboration-line"><span>来源：{memberName(state.members, task.createdBy) || "系统"}</span><span>主责：{memberName(state.members, task.assigneeId) || "未指派"}</span><span>协作：{collaboratorNames}</span><span>等待：{memberName(state.members, task.waitingOnUserId) || "无"}</span><span>所属：{projectName}</span></div><div className="team-task-controls"><form action={updateTeamTaskAction} className="inline-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="taskId" value={task.id} /><input type="hidden" name="returnView" value={returnView} /><label>负责人<select name="assigneeId" defaultValue={task.assigneeId}><option value="">暂不指派</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label>协作人<select name="collaboratorIds" multiple size={2} defaultValue={collaboratorIds}>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label>等待谁<select name="waitingOnUserId" defaultValue={task.waitingOnUserId || ""}><option value="">无</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label>优先级<select name="priority" defaultValue={task.priority || "normal"}><option value="high">高</option><option value="normal">普通</option><option value="low">低</option></select></label><label>状态<select name="status" defaultValue={task.status}>{Object.entries(TASK_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>阻塞原因<input name="blocker" defaultValue={task.blocker || ""} placeholder="无阻塞可留空" /></label><button className="button ghost" type="submit">保存</button></form><FormDialog label="提交工作结果" title={`提交结果：${task.title}`} secondary><form action={submitTeamWorkResultAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="taskId" value={task.id} /><input type="hidden" name="returnView" value={returnView} /><label className="field-label">这次做出了什么结果<textarea name="summary" rows={3} required /></label><label className="field-label">遇到的问题<textarea name="issues" rows={2} /></label><label className="field-label">下一步<textarea name="nextAction" rows={2} /></label><button className="button" type="submit">提交</button></form></FormDialog>{latestResult ? <p className="team-task-result"><strong>最新结果：</strong>{latestResult.summary}</p> : null}<CommentThread state={state} targetType="task" targetId={task.id} title={task.title} /></div></article>;
}

function ProjectsView({ state }) {
  const active = state.projects.filter((project) => ["active", "waiting"].includes(project.status));
  const done = state.projects.filter((project) => ["done", "archived"].includes(project.status));
  const projectCard = (project) => {
    const tasks = state.tasks.filter((task) => task.projectId === project.id);
    const milestones = (state.projectMilestones || []).filter((item) => item.projectId === project.id).sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
    const nextMilestone = milestones.find((item) => item.status !== "done");
    const risks = (state.projectRisks || []).filter((item) => item.projectId === project.id);
    const openRisks = risks.filter((item) => item.status === "open");
    const decisions = (state.projectDecisions || []).filter((item) => item.projectId === project.id);
    const members = (state.projectMembers || []).filter((item) => item.projectId === project.id);
    const waitingTasks = tasks.filter((task) => task.waitingOnUserId);
    const departmentNames = [...new Set(members.map((member) => state.members.find((item) => item.id === member.userId)?.departmentId).filter(Boolean))].map((id) => state.departments?.find((item) => item.id === id)?.name).filter(Boolean);
    const collaborationSummary = (
      <div className="project-collaboration-summary">
        <span><small>项目负责人</small><strong>{memberName(state.members, project.ownerId) || "未指派"}</strong></span>
        <span><small>参与成员</small><strong>{members.length ? members.map((member) => memberName(state.members, member.userId) || "成员").join("、") : "未添加"}</strong></span>
        <span><small>涉及部门</small><strong>{departmentNames.length ? departmentNames.join("、") : "未设置"}</strong></span>
        <span><small>当前交接 / 等待</small><strong>{waitingTasks.length ? waitingTasks.slice(0, 3).map((task) => `${memberName(state.members, task.assigneeId) || "?"} → ${memberName(state.members, task.waitingOnUserId)} · ${task.title}`).join("；") : "无等待"}</strong></span>
      </div>
    );
    return <article className="card team-project-card" id={`team-project-${project.id}`} key={project.id}><header><div><span className={`status-pill status-${project.status}`}>{project.status === "active" ? "进行中" : project.status === "waiting" ? "等待中" : project.status === "done" ? "已完成" : project.status}</span><h3>{project.name}</h3><p>{project.goal}</p></div><time>{project.deadline || "未设截止"}</time></header><div className="team-project-health"><span><small>当前阶段</small><strong>{project.currentStage || "待定义"}</strong></span><span><small>下一节点</small><strong>{nextMilestone ? nextMilestone.title : (milestones.length ? "里程碑全部完成" : "未设里程碑")}</strong></span><span><small>开放风险</small><strong>{openRisks.length} 项</strong></span><span><small>项目成员</small><strong>{members.length ? members.map((member) => memberName(state.members, member.userId) || "成员").join("、") : "未添加"}</strong></span></div>{collaborationSummary}<div className="team-project-meta"><form action={updateTeamProjectOwnerAction} className="inline-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="projectId" value={project.id} /><label>项目负责人<select name="ownerId" defaultValue={project.ownerId}><option value="">暂不指派</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><button className="button ghost" type="submit">保存</button></form><FormDialog label="＋ 添加项目成员" title={`添加成员：${project.name}`} secondary><form action={createTeamProjectMemberAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="projectId" value={project.id} /><label className="field-label">成员<select name="userId" required>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label className="field-label">项目角色<input name="projectRole" defaultValue="member" placeholder="member / owner / admin" /></label><button className="button" type="submit">添加</button></form></FormDialog><CommentThread state={state} targetType="project" targetId={project.id} title={project.name} /><FormDialog label="＋ 新建任务" title={`新建任务：${project.name}`} secondary><form action={createTeamTaskAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="projectId" value={project.id} /><label className="field-label">任务标题<input name="title" required /></label><label className="field-label">任务说明<textarea name="summary" rows={3} /></label><label className="field-label">负责人<select name="assigneeId" defaultValue=""><option value="">暂不指派</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label className="field-label">当前等待谁<select name="waitingOnUserId"><option value="">无</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><div className="grid-2 compact-grid"><label className="field-label">开始日期<input name="startDate" type="date" /></label><label className="field-label">结束日期<input name="endDate" type="date" /></label></div><button className="button" type="submit">创建任务</button></form></FormDialog></div><details className="team-task-details" open={project.status !== "done"}><summary><span>任务清单</span><span className="task-count">{tasks.filter((task) => task.status === "done").length}/{tasks.length} 已完成</span></summary><div className="team-task-list">{tasks.length ? tasks.map((task) => <TaskRow state={state} task={task} key={task.id} />) : <p className="empty-state">这个项目还没有任务。</p>}</div></details><details className="team-task-details"><summary><span>里程碑</span><span className="task-count">{milestones.filter((item) => item.status === "done").length}/{milestones.length} 完成</span></summary><FormDialog label="＋ 里程碑" title={`新建里程碑：${project.name}`} secondary><form action={createTeamMilestoneAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="projectId" value={project.id} /><label className="field-label">里程碑名称<input name="title" required /></label><label className="field-label">截止日期<input name="dueDate" type="date" /></label><button className="button" type="submit">创建</button></form></FormDialog><div className="team-result-list">{milestones.length ? milestones.map((item) => <article className="team-task-row" key={item.id}><div className="team-task-main"><div><strong>{item.title}</strong><small>{item.dueDate || "未设日期"} · {item.status === "done" ? "已完成" : item.status === "in_progress" ? "进行中" : "待开始"}</small></div></div><form action={updateTeamMilestoneStatusAction} className="inline-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="milestoneId" value={item.id} /><select name="status" defaultValue={item.status}><option value="pending">待开始</option><option value="in_progress">进行中</option><option value="done">已完成</option></select><button className="button ghost" type="submit">更新</button></form></article>) : <p className="empty-state">还没有里程碑。</p>}</div></details><details className="team-task-details"><summary><span>风险</span><span className="task-count">{openRisks.length} 开放</span></summary><FormDialog label="＋ 风险" title={`新建风险：${project.name}`} secondary><form action={createTeamRiskAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="projectId" value={project.id} /><label className="field-label">风险描述<input name="title" required /></label><label className="field-label">严重度<select name="severity"><option value="low">低</option><option value="medium" defaultValue>中</option><option value="high">高</option></select></label><label className="field-label">负责人<select name="ownerId"><option value="">暂不指派</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><button className="button" type="submit">创建</button></form></FormDialog><div className="team-result-list">{risks.length ? risks.map((item) => <article className="team-task-row" key={item.id}><div className="team-task-main"><div><strong>{item.title}</strong><small>{item.severity === "high" ? "高风险" : item.severity === "low" ? "低风险" : "中风险"} · {item.status === "open" ? "开放" : item.status === "mitigated" ? "已缓解" : "已关闭"}</small></div></div><form action={updateTeamRiskStatusAction} className="inline-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="riskId" value={item.id} /><select name="status" defaultValue={item.status}><option value="open">开放</option><option value="mitigated">已缓解</option><option value="closed">已关闭</option></select><button className="button ghost" type="submit">更新</button></form></article>) : <p className="empty-state">还没有风险记录。</p>}</div></details><details className="team-task-details"><summary><span>决策记录</span><span className="task-count">{decisions.length} 条</span></summary><FormDialog label="＋ 决策" title={`记录决策：${project.name}`} secondary><form action={createTeamDecisionAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="projectId" value={project.id} /><label className="field-label">决策主题<input name="title" required /></label><label className="field-label">决策结论<textarea name="decision" rows={3} required /></label><label className="field-label">决策人<select name="decidedBy"><option value="">暂不指定</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><button className="button" type="submit">记录</button></form></FormDialog><div className="team-result-list">{decisions.length ? decisions.map((item) => <article className="team-task-row" key={item.id}><div className="team-task-main"><div><strong>{item.title}</strong><p>{item.decision}</p></div></div></article>) : <p className="empty-state">还没有决策记录。</p>}</div></details></article>;
  };
  const timeline = buildTimeline(active, state.tasks);
  const monthCalendar = buildMonthCalendar([...active.map((project) => ({ id: project.id, kind: "project", status: project.status, title: project.name, startDate: project.startDate, endDate: project.deadline, href: href(state.workspaceId, "projects", { project: project.id }) })), ...state.tasks.map((task) => ({ id: task.id, kind: "task", status: task.status, title: task.title, startDate: task.startDate || task.endDate, endDate: task.endDate, href: `${href(state.workspaceId, "projects", { task: task.id })}#team-task-${task.id}` }))], new Date(), 2);
  return <section className="workspace-section"><div className="section-heading workspace-page-heading"><div><div className="eyebrow">项目</div><h2>团队项目推进</h2><p className="section-note">目标、排期、阶段、协作、风险和决策统一在这里。</p></div><FormDialog label="＋ 新建项目" title="新建团队项目"><form action={createTeamProjectAction} className="stack-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><label className="field-label">项目名称<input name="name" required /></label><label className="field-label">目标结果<textarea name="goal" rows={3} required /></label><label className="field-label">项目负责人<select name="ownerId" defaultValue={state.userId}><option value="">暂不指派</option>{state.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><div className="grid-2 compact-grid"><label className="field-label">开始日期<input name="startDate" type="date" /></label><label className="field-label">截止日期<input name="deadline" type="date" /></label></div><button className="button" type="submit">创建项目</button></form></FormDialog></div><DashboardPlanningBoard monthCalendar={monthCalendar} timeline={timeline} taskStatusLabels={TASK_STATUS_LABELS} workspaceId={state.workspaceId} projectsHref={href(state.workspaceId, "projects")} /><div className="team-project-list">{active.length ? active.map(projectCard) : <section className="card empty-state">当前没有进行中的团队项目。</section>}</div>{done.length ? <details className="team-projects-done"><summary><span>已完成项目</span><span className="task-count">{done.length} 个</span></summary><div className="team-project-list">{done.map(projectCard)}</div></details> : null}<MemberPanel state={state} /></section>;
}

function TodayView({ state }) {
  const mine = tasksForMember(state);
  const waitingOnMe = tasksWaitingOnMember(state);
  const waitingForOthers = tasksMemberIsWaitingFor(state);
  const collaboratorPool = collaboratingTasksForMember(state);
  const waitingOnMeIds = new Set(waitingOnMe.map((task) => task.id));
  const collaborating = collaboratorPool.filter((task) => !waitingOnMeIds.has(task.id));
  const insights = buildEmployeeInsights(state);
  const today = workspaceDateKey(new Date());
  const overdue = mine.filter((task) => task.status !== "done" && task.endDate && task.endDate < today);
  const dueToday = mine.filter((task) => task.status !== "done" && task.endDate === today);
  const todayItems = tasksPlannedForMember(state, today);
  const todayResults = (state.workResults || []).filter((result) => (result.submittedAt || "").slice(0, 10) === today);
  const uniqueTasks = (items) => [...new Map(items.map((task) => [task.id, task])).values()];
  const focus = uniqueTasks([...waitingOnMe, ...todayItems, ...overdue, ...dueToday])
    .sort((a, b) => ({ high: 0, normal: 1, low: 2 }[a.priority || "normal"] || 1) - ({ high: 0, normal: 1, low: 2 }[b.priority || "normal"] || 1))
    .slice(0, 3);
  const workbench = buildWorkbenchView(state, { focusTasks: focus, aiInsights: insights, knowledgeCount: state.knowledge.length, proposedRunCount: state.runs.filter((run) => run.status === "proposed").length });
  const blocked = uniqueTasks([
    ...waitingForOthers,
    ...mine.filter((task) => task.status === "waiting" && !task.waitingOnUserId)
  ]);
  const me = state.members.find((member) => member.id === state.userId);
  const department = state.departments?.find((item) => item.id === me?.departmentId);
  const manager = state.members.find((member) => member.id === me?.managerId);
  const TaskList = ({ tasks, empty }) => <div className="team-task-list">{tasks.length ? tasks.map((task) => <TaskRow state={state} task={task} returnView="today" key={task.id} />) : <p className="empty-state">{empty}</p>}</div>;
  return <section className="workspace-section"><div className="section-heading workspace-page-heading"><div><div className="eyebrow">我的工作</div><h1>今天先做什么</h1><p className="section-note">计划、协作请求、等待关系和临期工作都从同一份任务数据进入这里。</p></div></div><div className="dashboard-execution-grid"><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">今</span><h2>最重要的 3 件事</h2></div><span>{workbench.top.length}/3</span></div><TaskList tasks={workbench.top} empty="今天没有待推进任务。" /></section><section className="quick-capture-panel"><div><span>快速记录</span><h2>把临时工作收进 Today</h2><p>先写清标题，协作和等待可稍后补充。</p></div><form action={createTeamTaskAction} className="quick-capture-form"><input type="hidden" name="teamWorkspaceId" value={state.workspaceId} /><input type="hidden" name="returnView" value="today" /><input type="hidden" name="workType" value="adhoc" /><input type="hidden" name="projectId" value="" /><input type="hidden" name="plannedDate" value={today} /><input type="hidden" name="assigneeId" value={state.userId} /><input name="title" placeholder="今天要推进什么" aria-label="今天要推进什么" required /><button className="button" type="submit">加入今天</button></form></section></div>{workbench.aiSuggestion ? <section className="workbench-ai-strip"><span>AI 建议</span><div><strong>{workbench.aiSuggestion.content}</strong><small>依据：{workbench.aiSuggestion.why}</small></div><em>{workbench.aiSuggestion.action}</em></section> : null}<section className="work-pools" aria-label="工作关系">{[["我主责", workbench.accountable.length, "需要我对结果负责"],["我协作", workbench.collaborating.length, "我参与但不主责"],["等我处理", workbench.waitingOnMe.length, "别人正在等我的动作"],["我等待别人", workbench.waitingForOthers.length, "需要主动推进依赖"]].map(([label, count, hint]) => <div key={label}><span>{label}</span><strong>{count}</strong><small>{hint}</small></div>)}</section><div className="team-today-grid"><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">责</span><h2>我主责 · 今日事项</h2></div><span>{todayItems.length} 项</span></div><TaskList tasks={todayItems} empty="今天没有计划事项。" /></section><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">协</span><h2>协作与等待</h2></div><span>{waitingOnMe.length + collaborating.length + blocked.length} 项</span></div><TaskList tasks={uniqueTasks([...waitingOnMe, ...collaborating, ...blocked])} empty="当前没有协作等待事项。" /></section><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">!</span><h2>临期与逾期</h2></div><span>{overdue.length + dueToday.length} 项</span></div><TaskList tasks={uniqueTasks([...overdue, ...dueToday])} empty="没有临期或逾期事项。" /></section><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">果</span><h2>今日工作结果</h2></div><span>{todayResults.length} 条</span></div>{todayResults.length ? <div className="team-result-list">{todayResults.map((result) => <article className="team-task-row" key={result.id}><div className="team-task-main"><div><strong>{state.tasks.find((task) => task.id === result.workItemId)?.title || "日常事项"}</strong><p>{result.summary}</p></div></div></article>)}</div> : <p className="empty-state">今天还没有提交工作结果。</p>}</section></div><section className="identity-strip"><span><small>岗位</small><strong>{me?.positionTitle || "未设置岗位"}</strong></span><span><small>部门</small><strong>{department?.name || "未设置"}</strong></span><span><small>直属上级</small><strong>{manager?.name || "未设置"}</strong></span></section></section>;
}

function TeamPerspective({ state, currentView }) {
  const dashboard = buildManagementDashboard(state);
  const insights = buildManagerInsights(state);
  if (currentView === "ai") return <section className="workspace-section"><div className="section-heading workspace-page-heading"><div><div className="eyebrow">团队态势 · AI</div><h2>哪里需要管理者介入</h2><p className="section-note">只从工作事件、结果和阻塞中观察，不形成自动绩效结论。</p></div></div><div className="ai-primary-panel">{insights.map((insight) => <article key={`${insight.type}-${insight.content}`}><h3>{insight.content}</h3><p>{insight.why}</p><strong>{insight.action}</strong></article>)}</div></section>;
  if (currentView === "review") return <section className="workspace-section"><div className="section-heading workspace-page-heading"><div><div className="eyebrow">团队态势 · 复盘</div><h2>结果、复盘与反复问题</h2></div></div><div className="review-grid"><section className="review-sheet"><header><span>待收口</span><h3>{dashboard.risks.closeouts.length} 个项目</h3></header>{dashboard.risks.closeouts.map((project) => <Link href={project.href} key={project.id}>{project.name}</Link>)}</section><section className="review-sheet"><header><span>反复问题</span><h3>{dashboard.repeatedIssues.length} 类</h3></header>{dashboard.repeatedIssues.map((issue) => <p key={issue.label}><strong>{issue.label}</strong> · {issue.tasks.length} 次</p>)}</section></div></section>;
  if (currentView === "projects") return <section className="workspace-section"><div className="section-heading workspace-page-heading"><div><div className="eyebrow">团队态势 · 项目</div><h2>需要关注的项目</h2><p className="section-note">按里程碑、开放风险与逾期任务判断是否需要介入。</p></div></div><div className="management-project-grid">{dashboard.projectHealth.map((project) => <article className="management-project" key={project.id}><header><div><span className={`status-pill status-${project.status}`}>{project.needsAttention ? "需介入" : "正常"}</span><h3><Link href={project.href}>{project.name}</Link></h3></div><time>{project.nextMilestoneDue || "未设节点"}</time></header><p>{project.currentStage || "待定义阶段"}</p><div className="management-result-grid"><span><small>下一节点</small><strong>{project.nextMilestone || "未设"}</strong></span><span><small>里程碑</small><strong>{project.milestoneProgress}</strong></span><span><small>开放风险</small><strong>{project.riskCount}</strong></span><span><small>需介入</small><strong>{project.needsAttention ? "是" : "否"}</strong></span></div></article>)}</div></section>;
  return <section className="workspace-section"><div className="section-heading workspace-page-heading"><div><div className="eyebrow">团队态势</div><h1>今天需要介入什么</h1><p className="section-note">只看风险、跨人等待和待验收结果，不展示在线时长或 AI 使用排行。</p></div></div><section className="team-attention-hero"><strong>{dashboard.attention.length}</strong><div><span>件需要判断</span><p>逾期、高风险、待收尾和候选验收已按优先级合并。</p></div></section><div className="management-link-list">{dashboard.attention.length ? dashboard.attention.map((item) => <Link href={item.href} key={`${item.kind}-${item.title}`}><span><small>{item.kind}</small><strong>{item.title}</strong><em>{item.reason}</em></span><b>处理 →</b></Link>) : <p className="empty-state">当前没有需要立即介入的事项。</p>}</div><div className="work-pools"><div><span>逾期</span><strong>{dashboard.risks.overdue.length}</strong><small>需要重新安排</small></div><div><span>等待</span><strong>{dashboard.risks.waiting.length}</strong><small>检查协作依赖</small></div><div><span>开放风险</span><strong>{dashboard.projectHealth.reduce((sum, project) => sum + project.riskCount, 0)}</strong><small>项目级风险</small></div><div><span>待验收</span><strong>{dashboard.risks.proposedRuns.length}</strong><small>需要人工确认</small></div></div></section>;
}

function SecondaryView({ state, view }) {
  if (view === "review") {
    const daily = buildDailyReview(state);
    const weekly = buildWeeklyReview(state);
    return <section className="workspace-section"><div className="section-heading"><div><div className="eyebrow">06 · Review</div><h2>复盘</h2><p className="section-note">由工作事件与结果自动生成草稿；不修改任务与项目状态</p></div></div><div className="team-today-grid"><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">日</span><h2>今日复盘 · {daily.date}</h2></div><span>{daily.evidence.length} 条依据</span></div><div className="review-body"><p>{daily.summary}</p>{daily.blockers.length ? <p><strong>阻塞：</strong>{daily.blockers.join("；")}</p> : null}{daily.nextActions.length ? <p><strong>下一步：</strong>{daily.nextActions.join("；")}</p> : null}{daily.evidence.length ? <ul>{daily.evidence.slice(0, 12).map((item) => <li key={item.ref}>{item.text}</li>)}</ul> : <p className="empty-state">今天还没有可复盘的工作记录。</p>}</div></section><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">周</span><h2>本周复盘 · {weekly.range}</h2></div><span>{weekly.evidenceCount} 条事件</span></div><div className="review-body"><p>{weekly.summary}</p>{weekly.completed.length ? <p><strong>完成：</strong>{weekly.completed.join("、")}</p> : null}{weekly.recurringBlockers.length ? <p><strong>反复阻塞：</strong>{weekly.recurringBlockers.join("、")}</p> : null}</div></section></div></section>;
  }
  if (view === "ai") return <section className="workspace-section"><div className="section-heading"><div><div className="eyebrow">04 · AI</div><h2>AI 工作助手</h2><p className="section-note">团队知识和执行记录只用于观察、解释和建议；AI 输出仍需人工确认，不会自动修改工作状态。</p></div></div><div className="team-today-grid"><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">◇</span><h2>团队可见知识</h2></div><span>{state.knowledge.length} 条</span></div><div className="knowledge-grid">{state.knowledge.length ? state.knowledge.map((item) => <article className="knowledge-card" key={item.id}><span>{item.visibility === "team" ? "团队" : "私人"}</span><div><h3>{item.title}</h3><p>{item.status}</p></div></article>) : <p className="empty-state">当前范围没有可见知识。</p>}</div></section><section className="card dashboard-focus-panel"><div className="dashboard-panel-heading"><div><span className="panel-index">◎</span><h2>团队执行记录</h2></div><span>{state.runs.length} 条</span></div><div className="run-list">{state.runs.length ? state.runs.map((run) => <article className="run-card" id={`team-run-${run.id}`} key={run.id}><span className={`status-pill status-${run.status}`}>{run.status}</span><h3>{state.tasks.find((task) => task.id === run.taskId)?.title || "团队任务"}</h3><p>{run.summary || "暂无摘要"}</p></article>) : <p className="empty-state">还没有团队执行记录。</p>}</div></section></div></section>;
  if (view === "content") return <section className="workspace-section"><div className="section-heading"><div><div className="eyebrow">03 · Content Loop</div><h2>内容运营仍属于个人流程</h2><p className="section-note">团队 Workspace 不会自动读取或共享个人内容素材。</p></div><Link className="button ghost" href="/?view=content">回到本地个人工作台</Link></div></section>;
  if (view === "knowledge") return <section className="workspace-section"><div className="section-heading"><div><div className="eyebrow">04 · Knowledge & AI</div><h2>当前可见知识</h2><p className="section-note">团队知识对成员可见；私人知识只返回给知识本人。</p></div></div><div className="knowledge-grid">{state.knowledge.length ? state.knowledge.map((item) => <article className="knowledge-card" key={item.id}><span>{item.visibility === "team" ? "团队" : "私人"}</span><div><h3>{item.title}</h3><p>{item.status}</p></div></article>) : <p className="empty-state">当前范围没有可见知识。</p>}</div></section>;
  return <section className="workspace-section"><div className="section-heading"><div><div className="eyebrow">05 · Runs & Review</div><h2>团队执行记录</h2><p className="section-note">这里只读取任务 01 返回的团队候选记录，不在本任务建设 Runner。</p></div></div><div className="run-list">{state.runs.length ? state.runs.map((run) => <article className="card run-card" id={`team-run-${run.id}`} key={run.id}><span className={`status-pill status-${run.status}`}>{run.status}</span><h3>{state.tasks.find((task) => task.id === run.taskId)?.title || "团队任务"}</h3><p>{run.summary || "暂无摘要"}</p></article>) : <p className="empty-state">还没有团队执行记录。</p>}</div></section>;
}

export function TeamWorkspace({ state, currentView, requestedPerspective = "mine", notice, teamWorkspaces }) {
  const perspective = resolvePerspective(requestedPerspective, state.role);
  const unread = state.notifications.filter((item) => !item.readAt);
  const items = [
    ...state.projects.map((project) => ({ id: project.id, type: "项目", title: project.name, subtitle: memberName(state.members, project.ownerId), href: href(state.workspaceId, "projects", { project: project.id }) })),
    ...state.tasks.map((task) => ({ id: task.id, type: "任务", title: task.title, subtitle: memberName(state.members, task.assigneeId), href: `${href(state.workspaceId, "projects", { task: task.id })}#team-task-${task.id}` }))
  ];
  const notifications = unread.map((item) => ({ ...item, href: item.targetType === "project" ? href(state.workspaceId, "projects", { project: item.targetId }) : item.targetType === "task" ? `${href(state.workspaceId, "projects", { task: item.targetId })}#team-task-${item.targetId}` : href(state.workspaceId, "runs") }));
  return <main className="page-shell workspace-app"><TopNav currentPath="/" currentView={currentView} teamWorkspaceId={state.workspaceId} teamWorkspace={state.workspace} teamWorkspaces={teamWorkspaces} perspective={perspective} role={state.role} sidebar /><div className="shell workspace-shell" id="main-content">{notice ? <p className={`action-feedback${["permission-denied", "login-required", "team-action-failed"].includes(notice) ? " notice-warning" : ""}`} role="status">{NOTICES[notice]}</p> : null}<div className="team-heading-tools"><ScopeBanner state={state} perspective={perspective} /><WorkspaceTools items={items} notifications={notifications} teamWorkspaceId={state.workspaceId} view={currentView} markReadAction={markTeamNotificationsReadAction} showNewMenu={false} /></div>{perspective === "team" ? <TeamPerspective state={state} currentView={currentView} /> : currentView === "today" ? <TodayView state={state} /> : currentView === "projects" ? <ProjectsView state={state} /> : <SecondaryView state={state} view={currentView} />}</div></main>;
}

export function TeamWorkspaceUnavailable({ message }) {
  return <main className="page-shell"><div className="shell shell-narrow auth-shell"><Link className="brand-link" href="/"><span className="brand-mark">OPC</span><span className="brand-copy"><strong>OPC 协作型工作台</strong><small>团队模式未加载</small></span></Link><section className="card auth-card"><div className="eyebrow">团队 Workspace</div><h1>当前没有连接团队后端</h1><p className="notice notice-warning">{message}</p><p className="muted">本地 JSON 个人工作台仍保持可用；这里不会用演示数据伪装在线协作。</p><div className="dialog-actions"><Link className="button" href="/">返回个人工作台</Link><Link className="button ghost" href="/login">查看团队登录</Link></div></section></div></main>;
}

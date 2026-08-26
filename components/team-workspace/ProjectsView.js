import Link from "next/link";
import {
  createDeliveryCohortAction,
  createDeliveryDayPlanAction,
  createDeliveryExceptionAction,
  createDeliveryGroupAction,
  createDeliveryLearnerAction,
  createTeamDecisionAction,
  createTeamMilestoneAction,
  createTeamProjectAction,
  createTeamProjectMemberAction,
  createTeamRiskAction,
  createTeamTaskAction,
  enableTeamDeliveryAction,
  submitTeamWorkResultAction,
  updateTeamMilestoneStatusAction,
  updateTeamProjectOwnerAction,
  updateTeamRiskStatusAction,
  updateTeamTaskAction,
} from "@/app/actions";
import { DashboardPlanningBoard } from "@/components/DashboardPlanningBoard";
import { FormDialog } from "@/components/FormDialog";
import { CommentThread } from "@/components/team-workspace/CommentThread";
import { MemberCheckboxPicker } from "@/components/team-workspace/MemberCheckboxPicker";
import {
  memberName,
  ROLE_LABELS,
  TASK_STATUS_LABELS,
} from "@/components/team-workspace/shared";
import { buildMonthCalendar } from "@/lib/monthCalendar.mjs";
import { collaboratorIdsForTask } from "@/lib/team-collaboration.mjs";

function MemberPanel({ state }) {
  return (
    <section className="card team-member-panel project-member-panel">
      <div className="dashboard-panel-heading">
        <div>
          <span className="panel-index">◎</span>
          <h2>协作成员</h2>
        </div>
        <span>
          {state.members.length} 人 · {state.departments?.length || 0} 部门
        </span>
      </div>
      <div className="team-member-summary-list">
        {state.members.slice(0, 8).map((member) => (
          <span className="role-chip" key={member.id}>
            {member.name} · {member.positionTitle || ROLE_LABELS[member.role]}
          </span>
        ))}
      </div>
      <div className="dialog-actions">
        <Link
          className="button ghost"
          href={`/settings/members?team=${state.workspaceId}`}
        >
          {["owner", "admin"].includes(state.role)
            ? "管理成员与岗位"
            : "查看我的组织信息"}
        </Link>
      </div>
    </section>
  );
}

function TaskRow({ state, task, returnView = "projects" }) {
  const latestResult = state.workResults?.find(
    (result) => result.workItemId === task.id,
  );
  const collaboratorIds = collaboratorIdsForTask(state, task.id);
  const collaboratorNames =
    collaboratorIds
      .map((id) => memberName(state.members, id))
      .filter(Boolean)
      .join("、") || "无";
  const projectName =
    state.projects.find((item) => item.id === task.projectId)?.name ||
    "日常工作";
  return (
    <article
      className="team-task-row project-task-row"
      id={`team-task-${task.id}`}
    >
      <div className="team-task-main">
        <span className={`status-pill status-${task.status}`}>
          {TASK_STATUS_LABELS[task.status] || task.status}
        </span>
        <div>
          <strong>{task.title}</strong>
          <p>{task.summary || "待补充任务说明"}</p>
          {task.blocker ? (
            <p className="team-task-blocker">阻塞：{task.blocker}</p>
          ) : null}
        </div>
        <time>{task.endDate || "未设日期"}</time>
      </div>
      <div className="task-collaboration-line">
        <span>来源：{memberName(state.members, task.createdBy) || "系统"}</span>
        <span>
          主责：{memberName(state.members, task.assigneeId) || "未指派"}
        </span>
        <span>协作：{collaboratorNames}</span>
        <span>
          等待：{memberName(state.members, task.waitingOnUserId) || "无"}
        </span>
        <span>所属：{projectName}</span>
      </div>
      <div className="team-task-controls project-task-controls">
        <form action={updateTeamTaskAction} className="inline-form">
          <input
            type="hidden"
            name="teamWorkspaceId"
            value={state.workspaceId}
          />
          <input type="hidden" name="taskId" value={task.id} />
          <input type="hidden" name="returnView" value={returnView} />
          <input type="hidden" name="title" value={task.title} />
          <input type="hidden" name="summary" value={task.summary || ""} />
          <input
            type="hidden"
            name="workType"
            value={task.workType || "adhoc"}
          />
          <input type="hidden" name="projectId" value={task.projectId || ""} />
          <label>
            负责人
            <select name="assigneeId" defaultValue={task.assigneeId}>
              <option value="">暂不指派</option>
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <MemberCheckboxPicker
            members={state.members}
            selectedIds={collaboratorIds}
          />
          <label>
            等待谁
            <select
              name="waitingOnUserId"
              defaultValue={task.waitingOnUserId || ""}
            >
              <option value="">无</option>
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            优先级
            <select name="priority" defaultValue={task.priority || "normal"}>
              <option value="high">高</option>
              <option value="normal">普通</option>
              <option value="low">低</option>
            </select>
          </label>
          <label>
            状态
            <select name="status" defaultValue={task.status}>
              {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            阻塞原因
            <input
              name="blocker"
              defaultValue={task.blocker || ""}
              placeholder="无阻塞可留空"
            />
          </label>
          <button className="button ghost" type="submit">
            保存
          </button>
        </form>
        <FormDialog
          label="提交工作结果"
          title={`提交结果：${task.title}`}
          secondary
        >
          <form action={submitTeamWorkResultAction} className="stack-form">
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <input type="hidden" name="taskId" value={task.id} />
            <input type="hidden" name="returnView" value={returnView} />
            <label className="field-label">
              这次做出了什么结果
              <textarea name="summary" rows={3} required />
            </label>
            <label className="field-label">
              遇到的问题
              <textarea name="issues" rows={2} />
            </label>
            <label className="field-label">
              下一步
              <textarea name="nextAction" rows={2} />
            </label>
            <button className="button" type="submit">
              提交
            </button>
          </form>
        </FormDialog>
        {latestResult ? (
          <p className="team-task-result">
            <strong>最新结果：</strong>
            {latestResult.summary}
          </p>
        ) : null}
        <CommentThread
          state={state}
          targetType="task"
          targetId={task.id}
          title={task.title}
        />
      </div>
    </article>
  );
}

function DeliveryModule({ state, project }) {
  const cohorts = (state.delivery?.cohorts || []).filter(
    (item) => item.project_id === project.id,
  );
  const cohortIds = new Set(cohorts.map((item) => item.id));
  const groups = (state.delivery?.groups || []).filter((item) =>
    cohortIds.has(item.cohort_id),
  );
  const groupIds = new Set(groups.map((item) => item.id));
  const learners = (state.delivery?.learners || []).filter((item) =>
    groupIds.has(item.group_id),
  );
  const plans = (state.delivery?.dayPlans || [])
    .filter((item) => cohortIds.has(item.cohort_id))
    .sort((a, b) => a.sort_order - b.sort_order);
  const exceptions = (state.delivery?.exceptions || []).filter((item) =>
    groupIds.has(item.group_id),
  );
  const hidden = (
    <>
      <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
      <input type="hidden" name="projectId" value={project.id} />
    </>
  );
  return (
    <section className="delivery-module project-delivery-module">
      <header className="delivery-module-head">
        <div>
          <span className="tool-kicker">项目交付子系统</span>
          <h3>跃迁交付</h3>
          <p>
            人员、任务与飞书通知沿用 Work
            OS；这里只保留营期、分组、学员推进和异常。
          </p>
        </div>
        <div className="delivery-kpis">
          <span>
            <strong>{cohorts.length}</strong> 营期
          </span>
          <span>
            <strong>{groups.length}</strong> 小组
          </span>
          <span>
            <strong>{learners.length}</strong> 学员
          </span>
          <span>
            <strong>
              {exceptions.filter((item) => item.status !== "resolved").length}
            </strong>{" "}
            异常
          </span>
        </div>
      </header>
      <div className="delivery-section-grid">
        <details open>
          <summary>交付总览</summary>
          {cohorts.length ? (
            <div className="delivery-list">
              {cohorts.map((item) => (
                <article key={item.id}>
                  <strong>{item.name}</strong>
                  <span>
                    {item.pre_start_date} → {item.post_start_date}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">还没有营期。</p>
          )}
          <FormDialog label="＋ 新建营期" title="新建营期" secondary>
            <form action={createDeliveryCohortAction} className="stack-form">
              {hidden}
              <label className="field-label">
                营期名称
                <input name="name" required />
              </label>
              <label className="field-label">
                线上前置开始
                <input name="preStartDate" type="date" required />
              </label>
              <label className="field-label">
                线下营开始
                <input name="offlineStartDate" type="date" required />
              </label>
              <label className="field-label">
                线上后置开始
                <input name="postStartDate" type="date" required />
              </label>
              <button className="button" type="submit">
                创建营期
              </button>
            </form>
          </FormDialog>
        </details>
        <details>
          <summary>学员推进</summary>
          <p>
            {learners.length
              ? `${learners.length} 名学员正在按 ${plans.length} 个日程推进。`
              : "添加小组和学员后开始推进。"}
          </p>
        </details>
        <details>
          <summary>异常协同</summary>
          {exceptions.length ? (
            <div className="delivery-list">
              {exceptions.map((item) => (
                <article key={item.id}>
                  <strong>{item.problem}</strong>
                  <span>{item.request}</span>
                  <small>
                    {item.status === "open"
                      ? "待处理"
                      : item.status === "handling"
                        ? "处理中"
                        : "已解决"}
                  </small>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">当前没有异常。</p>
          )}
          {groups.length ? (
            <FormDialog label="＋ 提报异常" title="提报交付异常" secondary>
              <form
                action={createDeliveryExceptionAction}
                className="stack-form"
              >
                {hidden}
                <label className="field-label">
                  小组
                  <select name="groupId">
                    {groups.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  当前问题
                  <textarea name="problem" required />
                </label>
                <label className="field-label">
                  需要项目方支持
                  <textarea name="request" required />
                </label>
                <button className="button" type="submit">
                  提交异常
                </button>
              </form>
            </FormDialog>
          ) : null}
        </details>
        <details>
          <summary>教练任务</summary>
          <p>
            教练任务复用本项目任务清单。负责人、协作人、等待关系和飞书提醒只有一套状态。
          </p>
        </details>
        <details>
          <summary>营期管理</summary>
          {plans.length ? (
            <div className="delivery-list">
              {plans.map((item) => (
                <article key={item.id}>
                  <strong>
                    {item.label} · {item.title}
                  </strong>
                  <span>{item.due_date}</span>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">还没有交付日程。</p>
          )}
          {cohorts.length ? (
            <FormDialog label="＋ 新建日程" title="新建交付日程" secondary>
              <form action={createDeliveryDayPlanAction} className="stack-form">
                {hidden}
                <label className="field-label">
                  营期
                  <select name="cohortId">
                    {cohorts.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  阶段
                  <select name="phase">
                    <option value="pre_online">线上前置</option>
                    <option value="offline_camp">线下营</option>
                    <option value="post_online">线上后置</option>
                  </select>
                </label>
                <div className="grid-2 compact-grid">
                  <label className="field-label">
                    第几天
                    <input name="dayNumber" type="number" min="1" required />
                  </label>
                  <label className="field-label">
                    排序
                    <input name="sortOrder" type="number" min="1" required />
                  </label>
                </div>
                <label className="field-label">
                  标签
                  <input name="label" placeholder="D1" required />
                </label>
                <label className="field-label">
                  标题
                  <input name="title" required />
                </label>
                <label className="field-label">
                  教练动作
                  <textarea name="coachAction" />
                </label>
                <label className="field-label">
                  群公告
                  <textarea name="groupAnnouncement" />
                </label>
                <label className="field-label">
                  截止日期
                  <input name="dueDate" type="date" required />
                </label>
                <button className="button" type="submit">
                  创建日程
                </button>
              </form>
            </FormDialog>
          ) : null}
        </details>
        <details>
          <summary>成员与分组</summary>
          {groups.length ? (
            <div className="delivery-list">
              {groups.map((item) => (
                <article key={item.id}>
                  <strong>{item.name}</strong>
                  <span>
                    教练：{memberName(state.members, item.coach_user_id)}
                  </span>
                  <small>
                    {
                      learners.filter((learner) => learner.group_id === item.id)
                        .length
                    }{" "}
                    名学员
                  </small>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">还没有小组。</p>
          )}
          {cohorts.length ? (
            <FormDialog label="＋ 新建小组" title="新建小组" secondary>
              <form action={createDeliveryGroupAction} className="stack-form">
                {hidden}
                <label className="field-label">
                  营期
                  <select name="cohortId">
                    {cohorts.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  小组名称
                  <input name="name" required />
                </label>
                <label className="field-label">
                  教练
                  <select name="coachUserId">
                    <option value="">暂不指定</option>
                    {state.members.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button" type="submit">
                  创建小组
                </button>
              </form>
            </FormDialog>
          ) : null}
          {groups.length ? (
            <FormDialog label="＋ 添加学员" title="添加学员" secondary>
              <form action={createDeliveryLearnerAction} className="stack-form">
                {hidden}
                <label className="field-label">
                  小组
                  <select name="groupId">
                    {groups.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  学员姓名
                  <input name="name" required />
                </label>
                <label className="field-label">
                  备注
                  <textarea name="note" />
                </label>
                <button className="button" type="submit">
                  添加学员
                </button>
              </form>
            </FormDialog>
          ) : null}
        </details>
      </div>
    </section>
  );
}

function ProjectWorkspaceView({ state }) {
  const active = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  const done = state.projects.filter((project) =>
    ["done", "archived"].includes(project.status),
  );
  const projectCard = (project) => {
    const tasks = state.tasks.filter((task) => task.projectId === project.id);
    const milestones = (state.projectMilestones || [])
      .filter((item) => item.projectId === project.id)
      .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
    const nextMilestone = milestones.find((item) => item.status !== "done");
    const risks = (state.projectRisks || []).filter(
      (item) => item.projectId === project.id,
    );
    const openRisks = risks.filter((item) => item.status === "open");
    const decisions = (state.projectDecisions || []).filter(
      (item) => item.projectId === project.id,
    );
    const members = (state.projectMembers || []).filter(
      (item) => item.projectId === project.id,
    );
    const waitingTasks = tasks.filter((task) => task.waitingOnUserId);
    const departmentNames = [
      ...new Set(
        members
          .map(
            (member) =>
              state.members.find((item) => item.id === member.userId)
                ?.departmentId,
          )
          .filter(Boolean),
      ),
    ]
      .map((id) => state.departments?.find((item) => item.id === id)?.name)
      .filter(Boolean);
    const collaborationSummary = (
      <div className="project-collaboration-summary">
        <span>
          <small>项目负责人</small>
          <strong>
            {memberName(state.members, project.ownerId) || "未指派"}
          </strong>
        </span>
        <span>
          <small>参与成员</small>
          <strong>
            {members.length
              ? members
                  .map(
                    (member) =>
                      memberName(state.members, member.userId) || "成员",
                  )
                  .join("、")
              : "未添加"}
          </strong>
        </span>
        <span>
          <small>涉及部门</small>
          <strong>
            {departmentNames.length ? departmentNames.join("、") : "未设置"}
          </strong>
        </span>
        <span>
          <small>当前交接 / 等待</small>
          <strong>
            {waitingTasks.length
              ? waitingTasks
                  .slice(0, 3)
                  .map(
                    (task) =>
                      `${memberName(state.members, task.assigneeId) || "?"} → ${memberName(state.members, task.waitingOnUserId)} · ${task.title}`,
                  )
                  .join("；")
              : "无等待"}
          </strong>
        </span>
      </div>
    );
    return (
      <article
        className="card team-project-card project-workspace-object"
        id={`team-project-${project.id}`}
        key={project.id}
      >
        <header className="team-project-identity">
          <div>
            <h3>{project.name}</h3>
            <p>{project.goal}</p>
            <div className="team-project-lifecycle">
              <span className={`status-pill status-${project.status}`}>
                {project.status === "active"
                  ? "进行中"
                  : project.status === "waiting"
                    ? "等待中"
                    : project.status === "done"
                      ? "已完成"
                      : project.status}
              </span>
              <span className="quest-scope-label">
                {project.departmentId
                  ? `${state.departments.find((item) => item.id === project.departmentId)?.name || "部门"}主线`
                  : "公司主线"}
              </span>
              <time>{project.deadline || "未设截止"}</time>
            </div>
          </div>
        </header>
        <div className="team-project-facts">
          <div className="team-project-health">
            <span>
              <small>当前阶段</small>
              <strong>{project.currentStage || "待定义"}</strong>
            </span>
            <span>
              <small>下一节点</small>
              <strong>
                {nextMilestone
                  ? nextMilestone.title
                  : milestones.length
                    ? "里程碑全部完成"
                    : "未设里程碑"}
              </strong>
            </span>
            <span>
              <small>开放风险</small>
              <strong>{openRisks.length} 项</strong>
            </span>
            <span>
              <small>项目成员</small>
              <strong>
                {members.length
                  ? members
                      .map(
                        (member) =>
                          memberName(state.members, member.userId) || "成员",
                      )
                      .join("、")
                  : "未添加"}
              </strong>
            </span>
          </div>
          {collaborationSummary}
        </div>
        <div className="team-project-meta team-project-actions">
          <form
            action={updateTeamProjectOwnerAction}
            className="inline-form team-project-settings"
          >
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <input type="hidden" name="projectId" value={project.id} />
            <label>
              项目负责人
              <select name="ownerId" defaultValue={project.ownerId}>
                <option value="">暂不指派</option>
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              主线范围
              <select
                name="departmentId"
                defaultValue={project.departmentId || ""}
              >
                <option value="">公司主线</option>
                {state.departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}主线
                  </option>
                ))}
              </select>
            </label>
            <button className="button ghost" type="submit">
              保存
            </button>
          </form>
          <div className="project-action project-action-members">
            <FormDialog
              label="＋ 添加项目成员"
              title={`添加成员：${project.name}`}
              secondary
            >
              <form
                action={createTeamProjectMemberAction}
                className="stack-form"
              >
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="projectId" value={project.id} />
                <label className="field-label">
                  成员
                  <select name="userId" required>
                    {state.members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  项目角色
                  <input
                    name="projectRole"
                    defaultValue="member"
                    placeholder="member / owner / admin"
                  />
                </label>
                <button className="button" type="submit">
                  添加
                </button>
              </form>
            </FormDialog>
          </div>
          <div className="project-action project-action-comment">
            <CommentThread
              state={state}
              targetType="project"
              targetId={project.id}
              title={project.name}
            />
          </div>
          <div className="project-action project-action-primary">
            <FormDialog
              label="＋ 新建任务"
              title={`新建任务：${project.name}`}
              secondary
            >
              <form action={createTeamTaskAction} className="stack-form">
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="projectId" value={project.id} />
                <label className="field-label">
                  任务标题
                  <input name="title" required />
                </label>
                <label className="field-label">
                  任务说明
                  <textarea name="summary" rows={3} />
                </label>
                <label className="field-label">
                  负责人
                  <select name="assigneeId" defaultValue="">
                    <option value="">暂不指派</option>
                    {state.members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  当前等待谁
                  <select name="waitingOnUserId">
                    <option value="">无</option>
                    {state.members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid-2 compact-grid">
                  <label className="field-label">
                    开始日期
                    <input name="startDate" type="date" />
                  </label>
                  <label className="field-label">
                    结束日期
                    <input name="endDate" type="date" />
                  </label>
                </div>
                <button className="button" type="submit">
                  创建任务
                </button>
              </form>
            </FormDialog>
          </div>
        </div>
        <details
          className="team-task-details project-work-section"
          open={project.status !== "done"}
        >
          <summary>
            <span>任务清单</span>
            <span className="task-count">
              {tasks.filter((task) => task.status === "done").length}/
              {tasks.length} 已完成
            </span>
          </summary>
          <div className="team-task-list">
            {tasks.length ? (
              tasks.map((task) => (
                <TaskRow state={state} task={task} key={task.id} />
              ))
            ) : (
              <p className="empty-state">这个项目还没有任务。</p>
            )}
          </div>
        </details>
        <div className="project-governance">
          <details className="team-task-details project-governance-section project-milestones-section">
            <summary>
              <span>里程碑</span>
              <span className="task-count">
                {milestones.filter((item) => item.status === "done").length}/
                {milestones.length} 完成
              </span>
            </summary>
            <FormDialog
              label="＋ 里程碑"
              title={`新建里程碑：${project.name}`}
              secondary
            >
              <form action={createTeamMilestoneAction} className="stack-form">
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="projectId" value={project.id} />
                <label className="field-label">
                  里程碑名称
                  <input name="title" required />
                </label>
                <label className="field-label">
                  截止日期
                  <input name="dueDate" type="date" />
                </label>
                <button className="button" type="submit">
                  创建
                </button>
              </form>
            </FormDialog>
            <div className="team-result-list">
              {milestones.length ? (
                milestones.map((item) => (
                  <article
                    className="team-task-row project-governance-row project-milestone-row"
                    key={item.id}
                  >
                    <div className="team-task-main">
                      <div>
                        <strong>{item.title}</strong>
                        <small>
                          {item.dueDate || "未设日期"} ·{" "}
                          {item.status === "done"
                            ? "已完成"
                            : item.status === "in_progress"
                              ? "进行中"
                              : "待开始"}
                        </small>
                      </div>
                    </div>
                    <form
                      action={updateTeamMilestoneStatusAction}
                      className="inline-form"
                    >
                      <input
                        type="hidden"
                        name="teamWorkspaceId"
                        value={state.workspaceId}
                      />
                      <input type="hidden" name="milestoneId" value={item.id} />
                      <select name="status" defaultValue={item.status}>
                        <option value="pending">待开始</option>
                        <option value="in_progress">进行中</option>
                        <option value="done">已完成</option>
                      </select>
                      <button className="button ghost" type="submit">
                        更新
                      </button>
                    </form>
                  </article>
                ))
              ) : (
                <p className="empty-state">还没有里程碑。</p>
              )}
            </div>
          </details>
          <details className="team-task-details project-governance-section project-risks-section">
            <summary>
              <span>风险</span>
              <span className="task-count">{openRisks.length} 开放</span>
            </summary>
            <FormDialog
              label="＋ 风险"
              title={`新建风险：${project.name}`}
              secondary
            >
              <form action={createTeamRiskAction} className="stack-form">
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="projectId" value={project.id} />
                <label className="field-label">
                  风险描述
                  <input name="title" required />
                </label>
                <label className="field-label">
                  严重度
                  <select name="severity">
                    <option value="low">低</option>
                    <option value="medium" defaultValue>
                      中
                    </option>
                    <option value="high">高</option>
                  </select>
                </label>
                <label className="field-label">
                  负责人
                  <select name="ownerId">
                    <option value="">暂不指派</option>
                    {state.members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button" type="submit">
                  创建
                </button>
              </form>
            </FormDialog>
            <div className="team-result-list">
              {risks.length ? (
                risks.map((item) => (
                  <article
                    className="team-task-row project-governance-row project-risk-row"
                    key={item.id}
                  >
                    <div className="team-task-main">
                      <div>
                        <strong>{item.title}</strong>
                        <small>
                          {item.severity === "high"
                            ? "高风险"
                            : item.severity === "low"
                              ? "低风险"
                              : "中风险"}{" "}
                          ·{" "}
                          {item.status === "open"
                            ? "开放"
                            : item.status === "mitigated"
                              ? "已缓解"
                              : "已关闭"}
                        </small>
                      </div>
                    </div>
                    <form
                      action={updateTeamRiskStatusAction}
                      className="inline-form"
                    >
                      <input
                        type="hidden"
                        name="teamWorkspaceId"
                        value={state.workspaceId}
                      />
                      <input type="hidden" name="riskId" value={item.id} />
                      <select name="status" defaultValue={item.status}>
                        <option value="open">开放</option>
                        <option value="mitigated">已缓解</option>
                        <option value="closed">已关闭</option>
                      </select>
                      <button className="button ghost" type="submit">
                        更新
                      </button>
                    </form>
                  </article>
                ))
              ) : (
                <p className="empty-state">还没有风险记录。</p>
              )}
            </div>
          </details>
          <details className="team-task-details project-governance-section project-decisions-section">
            <summary>
              <span>决策记录</span>
              <span className="task-count">{decisions.length} 条</span>
            </summary>
            <FormDialog
              label="＋ 决策"
              title={`记录决策：${project.name}`}
              secondary
            >
              <form action={createTeamDecisionAction} className="stack-form">
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="projectId" value={project.id} />
                <label className="field-label">
                  决策主题
                  <input name="title" required />
                </label>
                <label className="field-label">
                  决策结论
                  <textarea name="decision" rows={3} required />
                </label>
                <label className="field-label">
                  决策人
                  <select name="decidedBy">
                    <option value="">暂不指定</option>
                    {state.members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button" type="submit">
                  记录
                </button>
              </form>
            </FormDialog>
            <div className="team-result-list">
              {decisions.length ? (
                decisions.map((item) => (
                  <article
                    className="team-task-row project-governance-row project-decision-row"
                    key={item.id}
                  >
                    <div className="team-task-main">
                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.decision}</p>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <p className="empty-state">还没有决策记录。</p>
              )}
            </div>
          </details>
        </div>
      </article>
    );
  };
  return (
    <section className="workspace-section team-projects-workspace">
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">02 · Projects</div>
          <h2>团队项目推进</h2>
          <p className="section-note">
            成员都可推进授权 Workspace 内的项目与任务，成员管理仍按角色限制
          </p>
        </div>
        <FormDialog label="＋ 新建项目" title="新建团队项目">
          <form action={createTeamProjectAction} className="stack-form">
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <label className="field-label">
              项目名称
              <input name="name" required />
            </label>
            <label className="field-label">
              目标结果
              <textarea name="goal" rows={3} required />
            </label>
            <label className="field-label">
              项目负责人
              <select name="ownerId" defaultValue={state.userId}>
                <option value="">暂不指派</option>
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              主线范围
              <select name="departmentId" defaultValue="">
                <option value="">公司主线</option>
                {state.departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}主线
                  </option>
                ))}
              </select>
            </label>
            <div className="grid-2 compact-grid">
              <label className="field-label">
                开始日期
                <input name="startDate" type="date" />
              </label>
              <label className="field-label">
                截止日期
                <input name="deadline" type="date" />
              </label>
            </div>
            <button className="button" type="submit">
              创建项目
            </button>
          </form>
        </FormDialog>
      </div>
      <div className="team-project-list">
        {active.length ? (
          active.map(projectCard)
        ) : (
          <section className="card empty-state">
            当前没有进行中的团队项目。
          </section>
        )}
      </div>
      {done.length ? (
        <details className="team-projects-done project-history">
          <summary>
            <span>已完成项目</span>
            <span className="task-count">{done.length} 个</span>
          </summary>
          <div className="team-project-list">{done.map(projectCard)}</div>
        </details>
      ) : null}
      <MemberPanel state={state} />
    </section>
  );
}

export function ProjectsView({ state }) {
  const enabled = new Set(
    (state.projectModules || [])
      .filter((item) => item.moduleKey === "delivery")
      .map((item) => item.projectId),
  );
  const activeProjects = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  return (
    <>
      <ProjectWorkspaceView state={state} />
      <section className="workspace-section project-modules-section project-delivery-bridge">
        <div className="section-heading">
          <div>
            <div className="eyebrow">项目子系统</div>
            <h2>按项目启用交付能力</h2>
            <p className="section-note">
              普通项目不会出现营期、学员和异常数据。
            </p>
          </div>
        </div>
        {activeProjects.map((project) =>
          enabled.has(project.id) ? (
            <DeliveryModule state={state} project={project} key={project.id} />
          ) : ["owner", "admin"].includes(state.role) ? (
            <article
              className="card enable-module-card project-delivery-enable"
              key={project.id}
            >
              <div>
                <strong>{project.name}</strong>
                <p>当前是普通项目。</p>
              </div>
              <form action={enableTeamDeliveryAction}>
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="projectId" value={project.id} />
                <button className="button ghost" type="submit">
                  启用交付模块
                </button>
              </form>
            </article>
          ) : null,
        )}
      </section>
    </>
  );
}

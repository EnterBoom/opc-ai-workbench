import Link from "next/link";
import {
  submitTeamWorkResultAction,
  updateTeamTaskAction,
} from "@/app/actions";
import { FormDialog } from "@/components/FormDialog";
import { CommentThread } from "@/components/team-workspace/CommentThread";
import { MemberCheckboxPicker } from "@/components/team-workspace/MemberCheckboxPicker";
import {
  href,
  memberName,
  TASK_STATUS_LABELS,
} from "@/components/team-workspace/shared";
import { collaboratorIdsForTask } from "@/lib/team-collaboration.mjs";

export function canEditTask(state, task) {
  const member = state.members.find((item) => item.id === task.assigneeId);
  const project = state.projects.find((item) => item.id === task.projectId);
  return Boolean(
    task.assigneeId === state.userId ||
      task.createdBy === state.userId ||
      state.managementScope?.businessRole === "boss" ||
      member?.managerId === state.userId ||
      project?.ownerId === state.userId,
  );
}

function TodayTaskEditFields({ state, task, activeProjects, collaborators }) {
  return (
    <>
      <label className="field-label">
        任务标题
        <input name="title" defaultValue={task.title} required minLength={2} />
      </label>
      <label className="field-label">
        任务说明
        <textarea name="summary" rows={3} defaultValue={task.summary || ""} />
      </label>
      <div className="grid-2 compact-grid">
        <label className="field-label">
          工作类型
          <select name="workType" defaultValue={task.workType || "adhoc"}>
            <option value="project">主线任务</option>
            <option value="routine">持续日常</option>
            <option value="adhoc">临时事项</option>
          </select>
        </label>
        <label className="field-label">
          所属项目
          <select name="projectId" defaultValue={task.projectId || ""}>
            <option value="">不关联项目</option>
            {activeProjects.map((project) => (
              <option value={project.id} key={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <SharedTaskEditFields
        state={state}
        task={task}
        collaborators={collaborators}
      />
      <p className="drawer-history-note">
        修改当天计划任务时，日报会同步更新；修改前版本仍保留在修订记录中。
      </p>
      <button className="button" type="submit">
        保存任务
      </button>
    </>
  );
}

function SharedTaskEditFields({ state, task, collaborators }) {
  return (
    <>
      <div className="grid-2 compact-grid">
        <label className="field-label">
          负责人
          <select name="assigneeId" defaultValue={task.assigneeId || ""}>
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
      </div>
      <MemberCheckboxPicker
        members={state.members}
        selectedIds={collaborators}
      />
      <div className="grid-2 compact-grid">
        <label className="field-label">
          优先级
          <select name="priority" defaultValue={task.priority || "normal"}>
            <option value="high">高</option>
            <option value="normal">普通</option>
            <option value="low">低</option>
          </select>
        </label>
        <label className="field-label">
          状态
          <select name="status" defaultValue={task.status}>
            {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field-label">
        阻塞原因
        <input
          name="blocker"
          defaultValue={task.blocker || ""}
          placeholder="无阻塞可留空"
        />
      </label>
    </>
  );
}

function ProjectsTaskEditFields({ state, task, collaborators }) {
  return (
    <>
      <input type="hidden" name="title" value={task.title} />
      <input type="hidden" name="summary" value={task.summary || ""} />
      <input
        type="hidden"
        name="workType"
        value={task.workType || "adhoc"}
      />
      <input type="hidden" name="projectId" value={task.projectId || ""} />
      <SharedTaskEditFields
        state={state}
        task={task}
        collaborators={collaborators}
      />
      <button className="button" type="submit">
        保存
      </button>
    </>
  );
}

function ProjectsTaskInspect({ state, task }) {
  const project = state.projects.find((item) => item.id === task.projectId);
  const collaboratorNames = collaboratorIdsForTask(state, task.id)
    .map((id) => memberName(state.members, id))
    .filter(Boolean)
    .join("、");
  const workType =
    task.workType === "project"
      ? "主线任务"
      : task.workType === "routine"
        ? "持续日常"
        : "临时事项";
  return (
    <section className="task-drawer-inspect" aria-label="任务概览">
      <p>{task.summary || "待补充任务说明"}</p>
      <dl>
        <div>
          <dt>工作类型</dt>
          <dd>{workType}</dd>
        </div>
        <div>
          <dt>所属项目</dt>
          <dd>{project?.name || "不关联项目"}</dd>
        </div>
        <div>
          <dt>负责人</dt>
          <dd>{memberName(state.members, task.assigneeId)}</dd>
        </div>
        <div>
          <dt>协作人</dt>
          <dd>{collaboratorNames || "无"}</dd>
        </div>
        <div>
          <dt>当前等待</dt>
          <dd>{memberName(state.members, task.waitingOnUserId) || "无"}</dd>
        </div>
        <div>
          <dt>截止日期</dt>
          <dd>{task.endDate || "未设日期"}</dd>
        </div>
      </dl>
    </section>
  );
}

function TaskResultDialog({ state, task, returnView }) {
  const projectsContext = returnView === "projects";
  return (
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
        {projectsContext ? (
          <>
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
          </>
        ) : (
          <>
            <textarea
              name="summary"
              rows={3}
              placeholder="这次做出了什么结果"
              required
            />
            <textarea name="issues" rows={2} placeholder="遇到的问题" />
            <textarea name="nextAction" rows={2} placeholder="下一步" />
          </>
        )}
        <button className="button" type="submit">
          {projectsContext ? "提交" : "提交结果"}
        </button>
      </form>
    </FormDialog>
  );
}

export function TaskEditDrawer({ state, task, returnView }) {
  if (!task) return null;
  const projectsContext = returnView === "projects";
  const editable = canEditTask(state, task);
  const collaborators = collaboratorIdsForTask(state, task.id);
  const activeProjects = state.projects.filter((project) =>
    ["active", "waiting"].includes(project.status),
  );
  const latestResult = projectsContext
    ? state.workResults?.find((result) => result.workItemId === task.id)
    : null;
  const closeHref = projectsContext
    ? `${href(state.workspaceId, "projects")}#team-task-${task.id}`
    : href(state.workspaceId, "today");

  return (
    <aside className="task-edit-drawer" aria-labelledby="task-drawer-title">
      <Link
        className="task-drawer-backdrop"
        href={closeHref}
        aria-label="关闭任务编辑"
        scroll={false}
      />
      <div className="task-edit-drawer-panel">
        <header>
          <div>
            <span>任务详情</span>
            <h2 id="task-drawer-title">{task.title}</h2>
          </div>
          <Link
            className="drawer-close"
            href={closeHref}
            scroll={false}
            aria-label="关闭"
          >
            ×
          </Link>
        </header>
        {projectsContext ? <ProjectsTaskInspect state={state} task={task} /> : null}
        {editable ? (
          <form action={updateTeamTaskAction} className="task-edit-form">
            <input
              type="hidden"
              name="teamWorkspaceId"
              value={state.workspaceId}
            />
            <input type="hidden" name="taskId" value={task.id} />
            <input type="hidden" name="returnView" value={returnView} />
            {projectsContext ? (
              <ProjectsTaskEditFields
                state={state}
                task={task}
                collaborators={collaborators}
              />
            ) : (
              <TodayTaskEditFields
                state={state}
                task={task}
                activeProjects={activeProjects}
                collaborators={collaborators}
              />
            )}
          </form>
        ) : (
          <p className="empty-state">
            你可以查看这项任务，但当前不在你的业务编辑范围内。
          </p>
        )}
        {latestResult ? (
          <p className="task-drawer-latest-result">
            <strong>最新结果：</strong>
            {latestResult.summary}
          </p>
        ) : null}
        <div className="drawer-secondary-actions">
          <TaskResultDialog
            state={state}
            task={task}
            returnView={returnView}
          />
          <CommentThread
            state={state}
            targetType="task"
            targetId={task.id}
            title={task.title}
          />
        </div>
      </div>
    </aside>
  );
}

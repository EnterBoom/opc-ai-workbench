import {
  addOpcCommentAction,
  runOpcTaskAction,
  structureOpcTaskAction,
  suggestOpcTaskStructureAction,
  toggleOpcTaskChecklistAction,
  updateOpcTaskAction,
  updateOpcTaskMetricAction,
  updateOpcTaskScheduleAction,
  upsertOpcTaskDependencyAction
} from "@/app/actions";
import Link from "next/link";
import { FormDialog } from "@/components/FormDialog";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { TaskEditorForm } from "@/components/TaskEditorForm";
import { opcConstants, taskProgress } from "@/lib/opc.mjs";

export const TASK_STATUS_LABELS = {
  inbox: "收件箱",
  planned: "已计划",
  in_progress: "进行中",
  waiting: "等待中",
  review: "待验收",
  done: "已完成"
};

const METRIC_OPERATORS = { gte: "≥", lte: "≤", eq: "=" };

function metricMet(metric) {
  if (metric.actualValue === null || metric.actualValue === undefined) return null;
  if (metric.operator === "lte") return metric.actualValue <= metric.targetValue;
  if (metric.operator === "eq") return metric.actualValue === metric.targetValue;
  return metric.actualValue >= metric.targetValue;
}

export function PersonalTaskCard({ task, project, compact = false, focusTaskId = "", workspaceId = "", latestRun = null, members = [], projectTasks = [], dependencies = [], comments = [], projectTaskHref = "", latestRunHref = "" }) {
  const progress = taskProgress(task);
  const candidateLabel = task.expectedOutput || task.summary || task.title;
  return (
    <article
      id={`task-${task.id}`}
      className={`task-card${compact ? " task-card-compact" : ""}`}
    >
      <div className="task-card-head">
        <div>
          <span className={`status-pill status-${task.status}`}>
            {TASK_STATUS_LABELS[task.status] || task.status}
          </span>
          <h3>{task.title}</h3>
        </div>
        <div className="task-card-head-actions">
          <span className="date-chip">{task.dueAt || "未设日期"}</span>
          {!compact ? (
            <FormDialog label="编辑 / AI 整理" title={`编辑任务：${task.title}`} secondary>
              <TaskEditorForm
                action={structureOpcTaskAction}
                suggestAction={suggestOpcTaskStructureAction}
                workspaceId={workspaceId}
                taskId={task.id}
                fullEdit
                members={members}
                initialTitle={task.title}
                initialSummary={task.summary || task.expectedOutput || task.acceptanceCriteria}
                initialKind={task.kind}
                initialPriority={task.priority}
                initialStartDate={task.startDate}
                initialEndDate={task.endDate || task.dueAt}
                initialAssigneeId={task.assigneeId}
                initialMetrics={task.metrics}
                initialChecklist={task.checklist}
                submitLabel="保存任务"
              />
            </FormDialog>
          ) : null}
        </div>
      </div>
      <p className="task-summary">
        {task.summary || task.expectedOutput || task.acceptanceCriteria || "待补充任务简要"}
      </p>
      <div className="task-card-meta-row">
        <span className="project-tag">{project?.name || "未归属项目"}</span>
        {progress.structured ? (
          <><span>{progress.checklistDone}/{progress.checklistTotal} 完成项</span><span className={`result-state result-${progress.resultStatus}`}>{progress.resultStatus === "met" ? "已达标" : progress.resultStatus === "unmet" ? "未达标" : "数据待回填"}</span></>
        ) : <span className="legacy-flag">待结构化</span>}
      </div>
      {compact ? (
        <Link className="task-jump" href={projectTaskHref}>
          去项目推进 →
        </Link>
      ) : (
        <details className="task-detail" open={focusTaskId === task.id}>
          <summary>{progress.structured ? "完成项、指标与操作" : "历史要求与结构化"}</summary>
          <div className="task-detail-body">
            {progress.structured ? (
              <div className="task-execution-grid">
                <section>
                  <div className="subsection-heading"><h4>完成项</h4><span>{progress.checklistDone} / {progress.checklistTotal}</span></div>
                  <div className="task-checklist">
                    {task.checklist.map((item) => (
                      <form action={toggleOpcTaskChecklistAction} key={item.id}>
                        <input type="hidden" name="workspaceId" value={workspaceId} />
                        <input type="hidden" name="taskId" value={task.id} />
                        <input type="hidden" name="checklistId" value={item.id} />
                        <button className={`checklist-toggle${item.done ? " done" : ""}`} name="done" value={item.done ? "false" : "true"} aria-pressed={item.done}>
                          <span aria-hidden="true">{item.done ? "✓" : ""}</span>{item.title}
                        </button>
                      </form>
                    ))}
                  </div>
                </section>
                <section>
                  <div className="subsection-heading"><h4>数据指标</h4><span>{progress.metricsMet} / {progress.metricsTotal} 达标</span></div>
                  <div className="task-metrics">
                    {task.metrics.map((metric) => {
                      const met = metricMet(metric);
                      return (
                        <form action={updateOpcTaskMetricAction} className="metric-result-row" key={metric.id}>
                          <input type="hidden" name="workspaceId" value={workspaceId} />
                          <input type="hidden" name="taskId" value={task.id} />
                          <input type="hidden" name="metricId" value={metric.id} />
                          <div><strong>{metric.name}</strong><span>{METRIC_OPERATORS[metric.operator]} {metric.targetValue}{metric.unit}</span></div>
                          <input name="actualValue" type="number" step="any" defaultValue={metric.actualValue ?? ""} placeholder="实际值" aria-label={`${metric.name}实际值`} />
                          <button className="button ghost" type="submit">保存</button>
                          <span className={`metric-mark ${met === null ? "pending" : met ? "met" : "unmet"}`}>{met === null ? "待回填" : met ? "达标" : "未达标"}</span>
                        </form>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : (
              <section className="legacy-task-panel">
                <div><strong>原预期产物</strong><p>{task.expectedOutput || "未填写"}</p></div>
                <div><strong>原验收标准</strong><p>{task.acceptanceCriteria || "未填写"}</p></div>
                <p className="legacy-edit-hint">使用任务标题右侧的“编辑 / AI 整理”，可让 Codex 重新提取指标和完成项。</p>
              </section>
            )}
            {task.blocker ? (
              <p className="notice notice-warning">阻塞：{task.blocker}</p>
            ) : null}
            {task.artifactPaths?.length ? (
              <p className="path-line">产物：{task.artifactPaths.at(-1)}</p>
            ) : null}
            {task.status !== "done" ? (
              <section className="codex-run-brief">
                <div>
                  <strong>这次让 Codex 做什么</strong>
                  <p>根据任务说明、完成项和指标，生成“{candidateLabel}”的候选稿。</p>
                </div>
                <ul>
                  <li>最多读取 5 份相关知识与显式资料</li>
                  <li>不会自动勾选完成项，也不会修改正式知识库</li>
                  <li>完成后自动进入「05 执行记录」等你验收</li>
                </ul>
                {latestRun?.status === "failed" ? <p className="run-inline-state failed">上一次未完成：{latestRun.error || "Codex 没有返回有效产物"}</p> : null}
              </section>
            ) : null}
            <div className="task-collaboration-grid">
              <FormDialog label="排期与依赖" title={`排期与依赖：${task.title}`} secondary>
                <form action={updateOpcTaskScheduleAction} className="stack-form">
                  <input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="taskId" value={task.id} />
                  <div className="grid-2 compact-grid"><label className="field-label">开始日期<input type="date" name="startDate" defaultValue={task.startDate} /></label><label className="field-label">结束日期<input type="date" name="endDate" defaultValue={task.endDate || task.dueAt} /></label></div>
                  <label className="field-label">负责人<select name="assigneeId" defaultValue={task.assigneeId || ""}><option value="">暂不指派</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
                  <button className="button" type="submit">保存排期</button>
                </form>
                {projectTasks.length > 1 ? <form action={upsertOpcTaskDependencyAction} className="stack-form dependency-form"><input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="successorTaskId" value={task.id} /><label className="field-label">前置任务<select name="predecessorTaskId" required defaultValue=""><option value="" disabled>选择前置任务</option>{projectTasks.filter((item) => item.id !== task.id).map((item) => <option key={item.id} value={item.id}>{projectTasks.find((entry) => entry.id === item.id)?.projectId !== task.projectId ? `${item.title}（其他项目）` : item.title}</option>)}</select></label><div className="grid-2 compact-grid"><label className="field-label">依赖类型<select name="type" defaultValue="FS"><option value="FS">FS 完成后开始</option><option value="SS">SS 同时开始</option><option value="FF">FF 同时完成</option><option value="SF">SF 开始后完成</option></select></label><label className="field-label">间隔天数<input name="lagDays" type="number" defaultValue="0" /></label></div><button className="button ghost" type="submit">添加依赖</button></form> : null}
                {dependencies.length ? <ul className="dependency-list">{dependencies.map((item) => <li key={item.id} className={item.conflict ? "conflict" : ""}>{item.type} · {projectTasks.find((entry) => entry.id === item.predecessorTaskId)?.title} → {projectTasks.find((entry) => entry.id === item.successorTaskId)?.title}{item.conflict ? <strong>{item.dateConflict ? `日期冲突，建议不早于 ${item.requiredDate}` : "前置未完成"}</strong> : <span>正常</span>}</li>)}</ul> : null}
              </FormDialog>
              <FormDialog label={`评论 ${comments.length || ""}`} title={`评论：${task.title}`} secondary>
                <div className="comment-list">{comments.length ? comments.map((comment) => <article key={comment.id}><strong>{members.find((member) => member.id === comment.authorId)?.name || "本机成员"}</strong><p>{comment.body}</p><time>{comment.createdAt.slice(0, 16).replace("T", " ")}</time></article>) : <p>还没有评论。输入 @姓名 可生成站内提醒。</p>}</div>
                <form action={addOpcCommentAction} className="stack-form"><input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="targetType" value="task" /><input type="hidden" name="targetId" value={task.id} /><input type="hidden" name="authorId" value={members[0]?.id || "local"} /><textarea name="body" rows={3} placeholder="写评论，支持 @成员姓名" required /><button className="button" type="submit">发布评论</button></form>
              </FormDialog>
            </div>
            <div className="task-actions">
              <form action={updateOpcTaskAction} className="inline-form">
                <input type="hidden" name="workspaceId" value={workspaceId} />
                <input type="hidden" name="taskId" value={task.id} />
                <select name="status" defaultValue={task.status} aria-label="任务状态">
                  {opcConstants.taskStatuses.filter((status) => !progress.structured || status !== "done").map((status) => (
                    <option key={status} value={status}>
                      {TASK_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <input
                  name="blocker"
                  defaultValue={task.blocker}
                  placeholder="阻塞原因，可留空"
                  aria-label="阻塞原因"
                />
                <button className="button ghost" type="submit">
                  更新
                </button>
              </form>
              {task.status !== "done" && latestRun?.status === "proposed" ? (
                <Link className="button" href={latestRunHref}>
                  查看待验收候选产物
                </Link>
              ) : task.status !== "done" && latestRun?.status === "running" ? (
                <span className="run-inline-state running">Codex 正在生成候选产物，完成后刷新本页或进入执行记录。</span>
              ) : task.status !== "done" ? (
                <form action={runOpcTaskAction}>
                  <input type="hidden" name="workspaceId" value={workspaceId} />
                  <input type="hidden" name="taskId" value={task.id} />
                  <PendingSubmitButton
                    pendingChildren="Codex 正在生成候选产物…"
                    pendingHint="正在读取任务说明和相关资料；完成后会自动跳到 05 执行记录，不会直接改任务。"
                  >
                    生成候选产物草稿
                  </PendingSubmitButton>
                </form>
              ) : null}
            </div>
          </div>
        </details>
      )}
    </article>
  );
}

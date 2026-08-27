import { acceptOpcRunAction } from "@/app/actions";
import Link from "next/link";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { WorkspaceTools } from "@/components/WorkspaceTools";

export function PersonalRunsView({ focusRunId, hidden, newTaskHref, runs, tasks, workspaceId, workspaceToolsProps }) {
  return (
    <section
      id="runs"
      className="workspace-section personal-runs-evidence"
      hidden={hidden}
    >
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">05 · Runs & Review</div>
          <h2>执行记录与验收</h2>
          <p className="section-note">Codex 只提案，采用后才写回</p>
        </div>
        <WorkspaceTools {...workspaceToolsProps}>
          <Link className="button" href={newTaskHref}>＋ 新建任务</Link>
        </WorkspaceTools>
      </div>

      <div className="run-list">
        {runs.length ? (
          runs.map((run) => {
            const task = tasks.find((item) => item.id === run.taskId);
            return (
              <article className="card run-card" id={`run-${run.id}`} key={run.id}>
                <div className="task-card-head">
                  <div>
                    <span className={`status-pill status-${run.status}`}>
                      {run.status === "proposed"
                        ? "待验收"
                        : run.status === "accepted"
                          ? "已采用"
                          : run.status === "failed"
                            ? "失败"
                            : "运行中"}
                    </span>
                    <h3>{task?.title || "未知任务"}</h3>
                  </div>
                  <span className="date-chip">{run.createdAt.slice(0, 16)}</span>
                </div>
                {run.error ? (
                  <p className="notice notice-warning">{run.error}</p>
                ) : (
                  <>
                    <p>{run.summary}</p>
                    {run.knowledgeGap ? (
                      <p className="notice notice-warning">
                        知识缺口：本次没有足够的本地证据，请先补充资料再把判断当成事实。
                      </p>
                    ) : null}
                    {run.inputRefs?.length ? (
                      <details>
                        <summary>本次读取的本地来源（{run.inputRefs.length}）</summary>
                        <ul className="source-list">
                          {run.inputRefs.map((source) => (
                            <li key={source}>{source}</li>
                          ))}
                        </ul>
                      </details>
                    ) : null}
                    {run.artifact ? (
                      <details open={run.status === "proposed" || run.id === focusRunId}>
                        <summary>候选产物</summary>
                        <pre className="code-block">{run.artifact.slice(0, 6000)}</pre>
                      </details>
                    ) : null}
                    {run.artifactPath ? (
                      <p className="path-line">已写入：{run.artifactPath}</p>
                    ) : null}
                    {run.status === "proposed" ? (
                      <form action={acceptOpcRunAction} className="toolbar">
                        <input type="hidden" name="workspaceId" value={workspaceId} />
                        <input type="hidden" name="runId" value={run.id} />
                        <PendingSubmitButton pendingChildren="正在写入产物…">
                          采用产物并进入复核
                        </PendingSubmitButton>
                      </form>
                    ) : null}
                  </>
                )}
              </article>
            );
          })
        ) : (
          <div className="card section-card">
            <p className="empty-state">
              还没有执行记录。在任一任务上点击“Codex 帮我推进”，结果会先进入这里等待验收。
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

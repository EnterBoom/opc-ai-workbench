import { memberName } from "@/components/team-workspace/shared";
import { buildDailyReview, buildWeeklyReview } from "@/lib/review.mjs";

export function ReviewView({ state }) {
  const growthRuns = (state.runs || []).filter(
    (run) => run.runType === "growth",
  );
    const daily = buildDailyReview(state);
    const weekly = buildWeeklyReview(state);
    const typeLabel = {
      daily_plan: "今日计划",
      weekly: "周报",
      biweekly: "双周报",
    };
    const reports = [...(state.workReports || [])].sort((a, b) =>
      String(b.periodEnd).localeCompare(String(a.periodEnd)),
    );
    return (
      <section className="workspace-section team-review-workspace">
        <div className="section-heading">
          <div>
            <div className="eyebrow">工作证据</div>
            <h2>复盘与成长轨迹</h2>
            <p className="section-note">
              由工作事件与结果自动生成草稿；不修改任务与项目状态
            </p>
          </div>
        </div>
        <div className="team-today-grid team-review-grid">
          <section className="card dashboard-focus-panel review-daily-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">日</span>
                <h2>今日复盘 · {daily.date}</h2>
              </div>
              <span>{daily.evidence.length} 条依据</span>
            </div>
            <div className="review-body">
              <p>{daily.summary}</p>
              {daily.blockers.length ? (
                <p>
                  <strong>阻塞：</strong>
                  {daily.blockers.join("；")}
                </p>
              ) : null}
              {daily.nextActions.length ? (
                <p>
                  <strong>下一步：</strong>
                  {daily.nextActions.join("；")}
                </p>
              ) : null}
              {daily.evidence.length ? (
                <ul>
                  {daily.evidence.slice(0, 12).map((item) => (
                    <li key={item.ref}>{item.text}</li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state">今天还没有可复盘的工作记录。</p>
              )}
            </div>
          </section>
          <section className="card dashboard-focus-panel review-weekly-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">周</span>
                <h2>本周复盘 · {weekly.range}</h2>
              </div>
              <span>{weekly.evidenceCount} 条事件</span>
            </div>
            <div className="review-body">
              <p>{weekly.summary}</p>
              {weekly.completed.length ? (
                <p>
                  <strong>完成：</strong>
                  {weekly.completed.join("、")}
                </p>
              ) : null}
              {weekly.recurringBlockers.length ? (
                <p>
                  <strong>反复阻塞：</strong>
                  {weekly.recurringBlockers.join("、")}
                </p>
              ) : null}
            </div>
          </section>
          <section className="card dashboard-focus-panel review-history-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">档</span>
                <h2>正式提交记录</h2>
              </div>
              <span>{reports.length} 份</span>
            </div>
            <div className="report-history-list">
              {reports.length ? reports.map((report) => (
                <article key={report.id}>
                  <div>
                    <span className={`status-pill status-${report.status}`}>
                      {report.status === "draft" ? "草稿" : report.status === "late" ? "迟交" : "已提交"}
                    </span>
                    <strong>{typeLabel[report.reportType]} · {memberName(state.members, report.userId)}</strong>
                  </div>
                  <time>{report.periodStart} 至 {report.periodEnd}</time>
                  <pre>{report.content}</pre>
                  {report.workflowState?.revisions?.length ? (
                    <small>已保留 {report.workflowState.revisions.length} 次修订记录</small>
                  ) : null}
                </article>
              )) : <p className="empty-state">还没有正式日报或周报。</p>}
            </div>
          </section>
          <section className="card dashboard-focus-panel review-growth-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="panel-index">AI</span>
                <h2>证据式成长建议</h2>
              </div>
              <span>{growthRuns.length} 次</span>
            </div>
            <div className="growth-track-list">
              {growthRuns.length ? growthRuns.map((run) => (
                <article className="growth-track-item" key={run.id}>
                  <div>
                    <span>{run.completedAt?.slice(0, 10) || "本期"}</span>
                    <h3>{memberName(state.members, run.subjectUserId)}</h3>
                  </div>
                  <p>{run.summary || "暂无建议"}</p>
                  {run.artifact?.evidenceRefs?.length ? <small>{run.artifact.evidenceRefs.length} 条可追溯证据</small> : null}
                </article>
              )) : <p className="empty-state">正式提交日报后，这里会出现成长建议。</p>}
            </div>
          </section>
        </div>
      </section>
    );
}

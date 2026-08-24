export function RunsView({ state }) {
  return (
    <section className="workspace-section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">05 · Runs & Review</div>
          <h2>团队执行记录</h2>
          <p className="section-note">
            这里只读取任务 01 返回的团队候选记录，不在本任务建设 Runner。
          </p>
        </div>
      </div>
      <div className="run-list">
        {state.runs.length ? (
          state.runs.map((run) => (
            <article
              className="card run-card"
              id={`team-run-${run.id}`}
              key={run.id}
            >
              <span className={`status-pill status-${run.status}`}>
                {run.status}
              </span>
              <h3>
                {state.tasks.find((task) => task.id === run.taskId)?.title ||
                  "团队任务"}
              </h3>
              <p>{run.summary || "暂无摘要"}</p>
            </article>
          ))
        ) : (
          <p className="empty-state">还没有团队执行记录。</p>
        )}
      </div>
    </section>
  );
}

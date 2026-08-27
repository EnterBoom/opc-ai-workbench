import { buildDailyReview, buildWeeklyReview } from "@/lib/review.mjs";

export function PersonalReviewView({ state }) {
  const daily = buildDailyReview(state);
  const weekly = buildWeeklyReview(state);

  return (
    <section id="review" className="workspace-section personal-review-workspace">
      <div className="section-heading">
        <div>
          <div className="eyebrow">工作证据</div>
          <h2>复盘与成长轨迹</h2>
          <p className="section-note">根据个人工作的任务、事件和结果生成，只读复盘，不修改实际任务与项目状态。</p>
        </div>
      </div>
      <div className="personal-review-grid">
        <section className="personal-review-panel">
          <div className="personal-review-heading">
            <div>
              <span className="personal-review-index">日</span>
              <h2>今日复盘 · {daily.date}</h2>
            </div>
            <span>{daily.evidence.length} 条依据</span>
          </div>
          <div className="review-body">
            <p>{daily.summary}</p>
            {daily.blockers.length ? <p><strong>阻塞：</strong>{daily.blockers.join("；")}</p> : null}
            {daily.nextActions.length ? <p><strong>下一步：</strong>{daily.nextActions.join("；")}</p> : null}
            {daily.evidence.length ? (
              <ul>
                {daily.evidence.slice(0, 12).map((item) => <li key={item.ref}>{item.text}</li>)}
              </ul>
            ) : <p className="empty-state">今天还没有可复盘的工作记录。</p>}
          </div>
        </section>
        <section className="personal-review-panel">
          <div className="personal-review-heading">
            <div>
              <span className="personal-review-index">周</span>
              <h2>本周复盘 · {weekly.range}</h2>
            </div>
            <span>{weekly.evidenceCount} 条事件</span>
          </div>
          <div className="review-body">
            <p>{weekly.summary}</p>
            {weekly.completed.length ? <p><strong>完成：</strong>{weekly.completed.join("、")}</p> : null}
            {weekly.recurringBlockers.length ? <p><strong>反复阻塞：</strong>{weekly.recurringBlockers.join("、")}</p> : null}
          </div>
        </section>
      </div>
    </section>
  );
}

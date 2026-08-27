import Link from "next/link";
import { WorkspaceTools } from "@/components/WorkspaceTools";

export function PersonalContentView({ content, hidden, itemTaskHrefs, newTaskHref, workspaceToolsProps }) {
  return (
    <section
      id="content"
      className="workspace-section personal-content-workflow"
      hidden={hidden}
    >
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">03 · Content Loop</div>
          <h2>内容运营闭环</h2>
          <p className="section-note">rubric {content.rubricVersion} · 校准样本 {content.calibrationSamples}</p>
        </div>
        <WorkspaceTools {...workspaceToolsProps}>
          <Link className="button ghost" href={newTaskHref}>
            ＋ 新建内容任务
          </Link>
        </WorkspaceTools>
      </div>
      <div className="content-flow" aria-label="内容运营阶段">
        {["草稿", "已预测", "已拍摄", "已发布", "已复盘"].map((label, index) => (
          <div className="flow-step" key={label}>
            <span>{index + 1}</span>
            <strong>{label}</strong>
          </div>
        ))}
      </div>
      <div className="card section-card">
        {content.coldStart ? (
          <div className="empty-state">
            <p>当前内容目录还是冷启动。先创建一条内容任务，让 Codex 生成脚本并点击采用。</p>
            <Link className="button" href={newTaskHref}>
              去创建内容任务
            </Link>
          </div>
        ) : (
          <div className="content-grid">
            {content.items.map((item) => (
              <article className="content-item" key={item.id}>
                <span className={`status-pill content-${item.stage}`}>
                  {item.stageLabel}
                </span>
                <h3>{item.title}</h3>
                <p>{item.nextAction}</p>
                <p className="path-line">
                  {item.scriptPath || item.predictionPath || item.videoDir}
                </p>
                <Link
                  className="button ghost"
                  href={itemTaskHrefs[item.id]}
                >
                  把这一步加入项目
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

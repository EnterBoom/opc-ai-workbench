import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { finalizeOnboardingAction } from "@/app/actions";
import { TopNav } from "@/components/TopNav";
import { calculateOnboardingCoverage, getWorkspaceBundle } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({ params }) {
  try {
    const { id } = await params;
    const bundle = await getWorkspaceBundle(id);
    if (bundle.workspace.onboarding?.status === "ready") {
      redirect(`/?workspace=${id}&view=today`);
    }
    const proposals = bundle.taskProposals || [];
    const coverage = calculateOnboardingCoverage(bundle);
    const drafts = bundle.knowledgeItems.filter((item) => item.status === "draft").length;
    return (
      <main className="page-shell">
        <TopNav currentPath={`/workspace/${id}`} workspaceId={id} setupMode />
        <div className="shell onboarding-shell">
          <div className="onboarding-intro split-intro">
            <div>
              <div className="eyebrow">首次设置 · 4 / 4</div>
              <h1>知识初始化预览</h1>
              <p className="muted">确认后一次生成项目和三项任务。{drafts} 条知识初稿会进入珠峰 AI Work OS 待确认队列。</p>
            </div>
            <div className="coverage-chip"><strong>{coverage.percent}%</strong><span>初始覆盖</span></div>
          </div>

          {proposals.length !== 3 ? (
            <section className="card onboarding-card empty-state">
              <p>还没有生成任务提案。</p>
              <Link className="button" href={`/chat/${id}`}>返回完成一次蒸馏</Link>
            </section>
          ) : (
            <form action={finalizeOnboardingAction} className="preview-layout">
              <input type="hidden" name="id" value={id} />
              <section className="card onboarding-card">
                <div className="preview-section-heading"><div><div className="eyebrow">起始项目</div><h2>{bundle.startProject.name}</h2></div><span className="status-pill status-planned">可修改</span></div>
                <div className="stack-form">
                  <div className="grid-2 compact-grid">
                    <label className="field-label">项目名称<input name="projectName" defaultValue={bundle.startProject.name} required /></label>
                    <label className="field-label">当前阶段<input name="projectStage" defaultValue={bundle.startProject.currentStage} required /></label>
                  </div>
                  <label className="field-label">目标结果<textarea name="projectGoal" rows={2} defaultValue={bundle.startProject.goal} required /></label>
                  <label className="field-label">期望完成物<textarea name="projectOutput" rows={2} defaultValue={bundle.startProject.expectedOutput} required /></label>
                  <div className="grid-2 compact-grid">
                    <label className="field-label">当前阻塞<input name="projectBlocker" defaultValue={bundle.startProject.blocker} /></label>
                    <label className="field-label">截止日期<input name="projectDeadline" type="date" defaultValue={bundle.startProject.deadline} required /></label>
                  </div>
                </div>
              </section>

              <section className="preview-tasks">
                <div className="preview-section-heading"><div><div className="eyebrow">Codex 建议</div><h2>三个下一步</h2></div><span className="muted">创建后出现在 Today</span></div>
                {proposals.map((task, index) => (
                  <article className="card preview-task" key={`${task.title}-${index}`}>
                    <span className="task-index">0{index + 1}</span>
                    <div className="stack-form">
                      <input name={`taskTitle${index}`} defaultValue={task.title} aria-label={`任务 ${index + 1} 标题`} required />
                      <textarea name={`taskSummary${index}`} rows={2} defaultValue={task.summary} aria-label={`任务 ${index + 1} 简要`} required />
                      <div className="grid-2 compact-grid">
                        <textarea name={`taskOutput${index}`} rows={2} defaultValue={task.expectedOutput} aria-label={`任务 ${index + 1} 预期产物`} required />
                        <textarea name={`taskAcceptance${index}`} rows={2} defaultValue={task.acceptanceCriteria} aria-label={`任务 ${index + 1} 验收标准`} required />
                      </div>
                      <select name={`taskPriority${index}`} defaultValue={task.priority} aria-label={`任务 ${index + 1} 优先级`}>
                        <option value="high">高优先级</option><option value="normal">普通</option><option value="low">低优先级</option>
                      </select>
                    </div>
                  </article>
                ))}
                <button className="button finalize-button" type="submit">确认生成我的珠峰 AI Work OS 工作台</button>
              </section>
            </form>
          )}
        </div>
      </main>
    );
  } catch (error) {
    if (String(error?.digest || "").startsWith("NEXT_REDIRECT")) throw error;
    notFound();
  }
}

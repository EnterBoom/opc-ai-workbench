import {
  applyOpcDistillationBatchAction,
  confirmKnowledgeDocumentAction,
  confirmKnowledgeDocumentsAction,
  createOpcIntakeAction,
  promoteAllOpcIntakesAction,
  promoteOpcIntakeAction,
  reviseKnowledgeDocumentAction,
  startOpcDistillationBatchAction,
  updateWorkspaceKnowledgeAction
} from "@/app/actions";
import Link from "next/link";
import { FormDialog } from "@/components/FormDialog";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { EmptyState } from "@/components/personal-workspace/EmptyState";
import { WorkspaceTools } from "@/components/WorkspaceTools";

function documentReviewGroup(item) {
  if (["证据不足", "待回答"].includes(item.reason)) return "gaps";
  if (item.status === "draft" || item.reason === "草稿待确认") return "draft";
  return "review";
}

export function PersonalKnowledgeView({
  hidden,
  workspaceId,
  workspaceToolsProps,
  knowledge,
  navigation,
  counts,
  intakes,
  distillation,
  review,
  projects,
  knowledgeHrefs
}) {
  const knowledgeMode = navigation.mode;
  const reviewKind = navigation.reviewKind;
  const documentGroup = navigation.documentGroup;
  const knowledgeReviewCount = counts.totalReview;
  const pendingProposalCount = counts.pendingProposals;
  const reviewQuestionCount = counts.questions;
  const reviewDocumentCount = counts.documents;
  const intakeReviewCount = counts.intakes;
  const pendingIntakeItems = intakes.pending;
  const availablePendingIntakes = intakes.availablePending;
  const activeBatch = distillation.activeBatch;
  const activeProjects = projects.active;
  const knowledgeReviewItems = review.items;
  const documentReviewItems = knowledgeReviewItems.filter((item) => item.kind === "document");
  const documentGroupCounts = {
    review: documentReviewItems.filter((item) => documentReviewGroup(item) === "review").length,
    draft: documentReviewItems.filter((item) => documentReviewGroup(item) === "draft").length,
    gaps: documentReviewItems.filter((item) => documentReviewGroup(item) === "gaps").length
  };
  const visibleReviewItems = knowledgeReviewItems.filter((item) =>
    reviewKind === "questions"
      ? item.kind === "question"
      : reviewKind === "documents"
        ? item.kind === "document" && documentReviewGroup(item) === documentGroup
        : item.kind === "workspace"
  );

  return (
    <section
      id="knowledge"
      className="workspace-section personal-knowledge-workbench"
      hidden={hidden}
    >
      <div className="section-heading workspace-page-heading">
        <div>
          <div className="eyebrow">04 · Knowledge & AI</div>
          <h2>知识与 AI</h2>
          <p className="section-note">
            {knowledge.available
              ? `${knowledgeReviewCount} 条待处理 · ${knowledge.pendingCount} 份原始材料待整理`
              : "知识库当前不可用"}
          </p>
        </div>
        <WorkspaceTools {...workspaceToolsProps}>
          {knowledgeMode !== "overview" ? <Link className="back-link" href={knowledgeHrefs.overview}>← 返回知识总览</Link> : null}
          <Link className="button" href={workspaceId ? knowledgeHrefs.chat : knowledgeHrefs.distill}>＋ 知识补充</Link>
        </WorkspaceTools>
      </div>

      {knowledge.available && knowledgeMode === "overview" ? (
        <section className="knowledge-overview personal-knowledge-overview">
          <div className="knowledge-action-grid">
            <article className="card knowledge-action-card">
              <span>待提交</span><strong>{pendingIntakeItems.length}</strong><p>仍在珠峰 AI Work OS 内，尚未进入知识库。</p>
            </article>
            <article className="card knowledge-action-card">
              <span>待蒸馏</span><strong>{knowledge.pendingCount}</strong><p>已进入真实待整理目录。</p>
            </article>
            <article className="card knowledge-action-card">
              <span>待确认提案</span><strong>{pendingProposalCount}</strong><p>Codex 已整理，等待你的决定。</p>
            </article>
            <article className="card knowledge-action-card priority">
              <span>当前优先补充</span><strong>{knowledge.moduleCounts.slice().sort((a, b) => a.count - b.count)[0]?.label || "暂无"}</strong><p>按现有正式文档数量识别。</p>
            </article>
          </div>
          <div className="card knowledge-primary-actions">
            <div><div className="eyebrow">下一步</div><h3>知识总览与行动提醒</h3><p className="muted">确认事实、补充真实素材，再手动启动一轮正式整理。</p></div>
            <div className="section-actions">
              <Link className="button" href={knowledgeHrefs.review.questions}>处理待确认</Link>
              {workspaceId ? <Link className="button ghost" href={knowledgeHrefs.chat}>继续蒸馏</Link> : <Link className="button ghost" href={knowledgeHrefs.distill}>继续蒸馏</Link>}
              {!workspaceId ? <Link className="button ghost" href={knowledgeHrefs.organize}>开始本轮整理</Link> : null}
            </div>
          </div>
        </section>
      ) : null}

      {knowledge.available && knowledgeMode === "organize" && !workspaceId ? (
        <section className="card distillation-workspace personal-knowledge-organize">
          <div className="knowledge-review-heading">
            <div><div className="eyebrow">人工蒸馏整理</div><h3>从真实待整理目录生成提案</h3><p className="muted">先选素材；Codex 只生成预览，确认后才一次写入正式模块。</p></div>
            <Link className="button ghost" href={knowledgeHrefs.overview}>返回总览</Link>
          </div>
          {activeBatch ? (
            <section className={`distillation-batch status-${activeBatch.status}`}>
              <div className="subsection-heading"><h4>最近批次 · {activeBatch.id}</h4><span>{activeBatch.status === "ready" ? "待确认提案" : activeBatch.status === "failed" ? "生成失败" : activeBatch.status}</span></div>
              {activeBatch.error ? <p className="notice notice-warning">{activeBatch.error}</p> : null}
              {activeBatch.status === "ready" ? (
                <form action={applyOpcDistillationBatchAction} className="proposal-list">
                  <input type="hidden" name="batchId" value={activeBatch.id} />
                  {activeBatch.proposals.map((proposal) => (
                    <article className="proposal-card" key={proposal.id}>
                      <input type="hidden" name="proposalId" value={proposal.id} />
                      <div className="review-item-meta"><span className="review-reason reason-document">{proposal.operation === "update" ? "更新" : "新建"}</span><span>证据 {proposal.evidenceLevel}</span></div>
                      <h4>{proposal.targetPath}</h4><p>{proposal.summary}</p><p className="path-line">来源：{proposal.sourcePath}</p>
                      <label className="field-label">本轮决定<select name="decision" defaultValue="apply"><option value="apply">应用到正式模块</option><option value="keep">保留待确认</option><option value="defer">暂不处理</option></select></label>
                      <label className="field-label">完整 Markdown 预览<textarea name="markdown" rows={14} defaultValue={proposal.markdown} /></label>
                      <label className="field-label">暂不处理原因（仅选择暂不处理时使用）<input name="reason" placeholder="例如：证据不足，等补充后再整理" /></label>
                    </article>
                  ))}
                  <PendingSubmitButton pendingChildren="正在原子写入并刷新…">应用本轮决定</PendingSubmitButton>
                </form>
              ) : null}
            </section>
          ) : null}
          <form action={startOpcDistillationBatchAction} className="intake-selector">
            <div className="subsection-heading"><h4>选择本轮素材</h4><span>{availablePendingIntakes.length} 份可选</span></div>
            {availablePendingIntakes.length ? availablePendingIntakes.map((item) => (
              <label className="intake-select-row" key={item.relativePath}>
                <input type="checkbox" name="sourcePath" value={item.relativePath} />
                <span><strong>{item.title}</strong><small>{item.excerpt || item.relativePath}</small></span>
              </label>
            )) : <EmptyState>{activeBatch?.status === "ready" ? "这些素材已经生成了上方提案，请先应用、保留或暂不处理。" : "真实待整理目录当前为空。"}</EmptyState>}
            {availablePendingIntakes.length ? <PendingSubmitButton pendingChildren="Codex 正在生成提案…">生成本轮整理提案</PendingSubmitButton> : null}
          </form>
        </section>
      ) : null}

      {knowledge.available && knowledgeMode === "distill" && !workspaceId ? (
        <section className="card knowledge-capture-panel personal-knowledge-distill">
          <div><div className="eyebrow">持续补充</div><h3>先记录真实判断，不直接改正式知识</h3><p className="muted">提交后进入“待提交”，你确认送入知识库后才成为“待蒸馏”。</p></div>
          <form action={createOpcIntakeAction} className="stack-form">
            <input name="title" placeholder="这条思考的标题" required />
            <select name="projectId" defaultValue=""><option value="">不绑定项目</option>{activeProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select>
            <textarea name="content" rows={7} placeholder="保留原始说法、适用场景和还不确定的地方。" required />
            <button className="button" type="submit">保存为待提交</button>
          </form>
        </section>
      ) : null}

      {knowledge.available && knowledgeMode === "review" ? (
        <section className="card knowledge-review personal-knowledge-review">
          <div className="knowledge-review-heading">
            <div>
              <div className="eyebrow">需要你判断</div>
              <h3>待确认与待追问</h3>
              <p className="muted">
                先处理真实性、关键条款和证据缺口；确认后再写回唯一知识源。
              </p>
            </div>
            {workspaceId ? (
              <Link className="button" href={knowledgeHrefs.chat}>补充知识</Link>
            ) : (
              <Link className="button" href={knowledgeHrefs.review.questions}>处理待回答问题</Link>
            )}
          </div>

          <div className="knowledge-review-stats" aria-label="待处理知识统计">
            <Link className={reviewKind === "questions" ? "active" : ""} href={knowledgeHrefs.review.questions}>
              <strong>{reviewQuestionCount}</strong>
              <span>待回答问题</span>
            </Link>
            <Link className={reviewKind === "documents" ? "active" : ""} href={knowledgeHrefs.review.documents}>
              <strong>{reviewDocumentCount}</strong>
              <span>待复核文档</span>
            </Link>
            <Link className={reviewKind === "intakes" ? "active" : ""} href={knowledgeHrefs.review.intakes}>
              <strong>{intakeReviewCount}</strong>
              <span>待整理判断</span>
            </Link>
          </div>

          {reviewKind === "documents" ? (
            <nav className="document-review-filters" aria-label="复核文档分类">
              <Link className={documentGroup === "review" ? "active" : ""} href={knowledgeHrefs.documentGroup.review}>
                <span>待复核</span><strong>{documentGroupCounts.review}</strong>
              </Link>
              <Link className={documentGroup === "draft" ? "active" : ""} href={knowledgeHrefs.documentGroup.draft}>
                <span>草稿待确认</span><strong>{documentGroupCounts.draft}</strong>
              </Link>
              <Link className={documentGroup === "gaps" ? "active" : ""} href={knowledgeHrefs.documentGroup.gaps}>
                <span>证据与缺口</span><strong>{documentGroupCounts.gaps}</strong>
              </Link>
            </nav>
          ) : null}

          {reviewKind === "documents" && documentGroup === "draft" && !workspaceId && visibleReviewItems.length > 1 ? (
            <div className="knowledge-batch-bar">
              <div><strong>{visibleReviewItems.length} 篇草稿待确认</strong><span>仅批量确认你判断为原文无误的文档</span></div>
              <FormDialog label="批量复核" title="批量确认草稿文档" secondary>
                <form action={confirmKnowledgeDocumentsAction} className="stack-form">
                  <p>下方默认勾选当前分栏全部文档；需要修改或仍有疑问的文档请先取消勾选，之后单独复核。</p>
                  <div className="batch-document-selector">
                    {visibleReviewItems.map((item) => (
                      <label key={item.id}>
                        <input type="checkbox" name="relativePath" value={item.relativePath} defaultChecked />
                        <span><strong>{item.title}</strong><small>{item.moduleLabel} · 证据 {item.evidenceLevel}</small></span>
                      </label>
                    ))}
                  </div>
                  <PendingSubmitButton pendingChildren="正在批量确认并刷新…">确认勾选文档</PendingSubmitButton>
                </form>
              </FormDialog>
            </div>
          ) : null}

          {reviewKind === "intakes" && !workspaceId && pendingIntakeItems.length > 1 ? (
            <div className="knowledge-batch-bar">
              <div><strong>{pendingIntakeItems.length} 条待提交</strong><span>确认后进入知识库“待蒸馏”目录</span></div>
              <FormDialog label={`批量处理 ${pendingIntakeItems.length} 条`} title="批量送入知识库待蒸馏区" secondary>
                <form action={promoteAllOpcIntakesAction} className="stack-form">
                  {pendingIntakeItems.map((draft) => <input key={draft.id} type="hidden" name="intakeId" value={draft.id} />)}
                  <p>这些内容会写入唯一知识库的“待整理”区，保留草稿和低证据等级，不会自动变成已确认事实。</p>
                  <ul className="batch-preview-list">
                    {pendingIntakeItems.slice(0, 6).map((draft) => <li key={draft.id}>{draft.title}</li>)}
                    {pendingIntakeItems.length > 6 ? <li>还有 {pendingIntakeItems.length - 6} 条</li> : null}
                  </ul>
                  <PendingSubmitButton pendingChildren="正在批量写入…">全部送入待蒸馏区</PendingSubmitButton>
                </form>
              </FormDialog>
            </div>
          ) : null}

          {reviewKind === "intakes" && intakeReviewCount ? (
            <div className="knowledge-review-list">
              {pendingIntakeItems.map((draft) => (
                <article className="knowledge-review-item" key={draft.id}>
                  <div className="review-item-main">
                    <div className="review-item-meta">
                      <span className="review-reason reason-intake">{draft.status === "failed" ? "提交失败" : "待提交"}</span>
                      <span>工作台记录</span>
                    </div>
                    <h3>{draft.title}</h3>
                    <p>{draft.content}</p>
                  </div>
                  <div className="review-item-actions">
                    <form action={promoteOpcIntakeAction}>
                      <input type="hidden" name="workspaceId" value={workspaceId} />
                      <input type="hidden" name="intakeId" value={draft.id} />
                      <PendingSubmitButton className="button ghost" pendingChildren="正在写入并刷新…">
                        送入待蒸馏区
                      </PendingSubmitButton>
                    </form>
                    {draft.error ? (
                      <p className="notice notice-warning" role="alert">
                        上次写入失败：{/EPERM|EACCES|operation not permitted|permission denied/i.test(draft.error)
                          ? "当前珠峰 AI Work OS 服务没有知识库写权限，请从正常本机终端启动后重试。"
                          : draft.error}
                      </p>
                    ) : null}
                  </div>
                </article>
              ))}
              {visibleReviewItems.map((item) => (
                <article className="knowledge-review-item" key={item.id}>
                  <div className="review-item-main">
                    <div className="review-item-meta"><span className="review-reason reason-intake">待确认</span><span>{item.moduleLabel}</span></div>
                    <h3>{item.title}</h3><p>{item.content}</p>
                  </div>
                  <FormDialog label="确认 / 修改" title={`确认：${item.title}`} secondary>
                    <form action={updateWorkspaceKnowledgeAction} className="stack-form">
                      <input type="hidden" name="workspaceId" value={workspaceId} />
                      <input type="hidden" name="itemId" value={item.id} />
                      <textarea name="content" rows={6} defaultValue={item.content} required />
                      <div className="dialog-actions">
                        <button className="button" name="decision" value="confirm" type="submit">确认并采用</button>
                        <button className="button ghost danger" name="decision" value="reject" type="submit">拒绝</button>
                      </div>
                    </form>
                  </FormDialog>
                </article>
              ))}
            </div>
          ) : visibleReviewItems.length ? (
            <div className="knowledge-review-list">
              {visibleReviewItems.map((item) => (
                <article className="knowledge-review-item" key={item.id}>
                  <div className="review-item-main">
                    <div className="review-item-meta">
                      <span
                        className={`review-reason reason-${item.kind}${item.kind === "document" ? ` reason-${documentReviewGroup(item)}` : ""}`}
                      >
                        {item.reason}
                      </span>
                      <span>{item.moduleLabel}</span>
                      {item.kind === "document" ? (
                        <span>证据 {item.evidenceLevel}</span>
                      ) : null}
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.nextAction}</p>
                    <details className="review-source">
                      <summary>查看本地来源</summary>
                      <p className="path-line">{item.relativePath}</p>
                    </details>
                  </div>
                  <FormDialog
                    label={item.kind === "question" ? "回答问题" : "复核文档"}
                    title={item.kind === "question" ? `回答：${item.title}` : `复核：${item.title}`}
                    secondary
                  >
                    {item.kind === "document" ? (
                      <section className="review-document-preview">
                        <div className="review-preview-heading">
                          <strong>待复核原文节选</strong>
                          <Link
                            href={knowledgeHrefs.documentByPath[item.relativePath]}
                            target="_blank"
                            rel="noreferrer"
                          >
                            查看完整文档 ↗
                          </Link>
                        </div>
                        <pre>{item.excerpt || "当前文档没有可展示的正文。"}</pre>
                        <p className="path-line">文件索引：{item.relativePath}</p>
                      </section>
                    ) : null}
                    <div className="review-dialog-guide">
                      <strong>{item.kind === "question" ? "这里需要补充你的真实答案" : "先判断原文是否需要修改"}</strong>
                      <p>
                        {item.kind === "question"
                          ? "直接写你真实想怎么说；还没想清楚也可以写“暂不确定”。提交后先进入待确认，不会立刻改知识库。"
                          : "确认无误会直接完成复核；填写修改意见则会先修改原文、校验并刷新知识库，再完成复核。"}
                      </p>
                    </div>
                    {item.kind === "document" ? (
                      <>
                        <form action={confirmKnowledgeDocumentAction} className="stack-form">
                          <input type="hidden" name="relativePath" value={item.relativePath} />
                          <input type="hidden" name="documentGroup" value={documentGroup} />
                          <PendingSubmitButton pendingChildren="正在更新原文并刷新…">
                            确认无误，完成复核
                          </PendingSubmitButton>
                        </form>
                        <div className="form-divider"><span>需要修改</span></div>
                      </>
                    ) : null}
                    {item.kind === "document" ? (
                      <form action={reviseKnowledgeDocumentAction} className="stack-form">
                        <input type="hidden" name="relativePath" value={item.relativePath} />
                        <input type="hidden" name="documentGroup" value={documentGroup} />
                        <label className="field-label">
                          需要修改什么
                          <textarea
                            name="instruction"
                            rows={6}
                            placeholder="例如：把“她负责项目”改成“他负责项目”；其余内容保持不变。"
                            required
                          />
                        </label>
                        <p className="field-hint">提交后直接修改原文并刷新知识库；无法明确定位时不会写回。</p>
                        <PendingSubmitButton pendingChildren="正在修改原文并校验…">
                          应用修改，完成复核
                        </PendingSubmitButton>
                      </form>
                    ) : (
                      <form action={createOpcIntakeAction} className="stack-form">
                        <input type="hidden" name="workspaceId" value={workspaceId} />
                        <input type="hidden" name="title" value={`回答：${item.title}`} />
                        <input type="hidden" name="source" value={`来源：${item.relativePath}\n待处理：${item.title}`} />
                        <input type="hidden" name="sourcePath" value={item.relativePath} />
                        <input type="hidden" name="kind" value="question_answer" />
                        <input type="hidden" name="returnReview" value="questions" />
                        <label className="field-label">
                          我的回答
                        <textarea
                          name="content"
                          rows={6}
                          placeholder="请直接填写你的答案"
                          required
                        />
                        </label>
                        <PendingSubmitButton pendingChildren="正在保存…">
                          提交回答，进入待确认
                        </PendingSubmitButton>
                      </form>
                    )}
                  </FormDialog>
                </article>
              ))}
            </div>
          ) : (
            reviewKind === "intakes" ? (
              <section className="intake-empty-guide">
                <div>
                  <div className="eyebrow">当前已清空</div>
                  <h3>没有等待整理的判断</h3>
                  <p>这里接收尚未归档的新回答和原始判断，不接收已经直接完成的文档复核。</p>
                </div>
                <ol>
                  <li><strong>待提交</strong><span>内容只保存在珠峰 AI Work OS。</span></li>
                  <li><strong>待蒸馏</strong><span>{workspaceId ? "写入当前工作台的私有知识。" : "写入本地知识库的 10_原始素材收件箱/待整理。"}</span></li>
                  <li><strong>蒸馏后</strong><span>归档到正式模块，并刷新看板、缺口和投喂包。</span></li>
                </ol>
              </section>
            ) : <EmptyState>这个分类当前没有待处理内容。</EmptyState>
          )}
        </section>
      ) : !knowledge.available ? (
        <p className="notice notice-warning">知识库读取失败：{knowledge.error}</p>
      ) : null}

      {knowledge.available ? (
        <section className="knowledge-inventory" aria-label="知识模块统计">
          <div className="knowledge-inventory-heading">
            <h3>知识模块</h3>
            <span>{knowledge.documents.length} 份本地文档</span>
          </div>
          <div className="knowledge-grid">
            {knowledge.moduleCounts.map((item) => (
              <article className="knowledge-card" key={item.module}>
                <span>{item.count}</span>
                <div>
                  <h3>{item.label}</h3>
                  <p>{item.module.slice(0, 2)}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {knowledgeMode === "review" ? <div className="card knowledge-actions">
        <section className="knowledge-action-copy">
          <h3>知识入口</h3>
          <p className="muted">
            {workspaceId ? "继续补充自己的知识，所有初稿仍需在这里确认。" : "查看原有知识快照，或先记录一条还没整理好的判断。"}
          </p>
          <p className="path-line">知识源：{workspaceId ? "当前 workspace 私有知识" : knowledge.root}</p>
        </section>
        <div className="section-actions">
          {workspaceId ? (
            <Link className="button ghost" href={knowledgeHrefs.chat}>补充知识</Link>
          ) : (
            <Link className="button ghost" href={knowledgeHrefs.review.questions}>处理待回答问题</Link>
          )}
          {!workspaceId ? <FormDialog label="+ 记录待蒸馏判断" title="记录一条待蒸馏判断">
            <form action={createOpcIntakeAction} className="stack-form">
              <input type="hidden" name="workspaceId" value={workspaceId} />
              <input name="title" placeholder="这条思考的标题" required />
              <select name="projectId" defaultValue="">
                <option value="">不绑定项目</option>
                {projects.all.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              <textarea
                name="content"
                rows={5}
                placeholder="先保留原始判断，不要求整理好。确认后才会进入知识库待整理区。"
                required
              />
              <button className="button" type="submit">
                放入待蒸馏箱
              </button>
            </form>
          </FormDialog> : null}
        </div>
      </div> : null}

    </section>
  );
}

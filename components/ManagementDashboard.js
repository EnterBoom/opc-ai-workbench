import Link from "next/link";
import { TopNav } from "@/components/TopNav";

const PROJECT_STATUS = {
  active: "进行中",
  waiting: "等待中",
  closing: "待收尾",
  done: "已完成",
  archived: "已归档",
};
const ROLE_LABELS = { owner: "负责人", admin: "管理员", member: "成员" };

function rateText(rate) {
  return rate.total ? `${rate.percent}%` : "暂无数据";
}

function Empty({ children }) {
  return <p className="empty-state management-empty">{children}</p>;
}

function TaskLinks({ tasks }) {
  if (!tasks.length) return <Empty>当前没有对应任务。</Empty>;
  return (
    <div className="management-link-list">
      {tasks.map((task) => (
        <Link href={task.href} key={task.id}>
          <span>
            <strong>{task.title}</strong>
            <small>
              {task.projectName}
              {task.dueAt ? ` · ${task.dueAt}` : ""}
            </small>
          </span>
          <b>查看 →</b>
        </Link>
      ))}
    </div>
  );
}

function RiskPanel({ index, title, count, children }) {
  return (
    <section className="management-risk-group">
      <div className="management-subsection-heading">
        <div>
          <span className="management-section-index">{index}</span>
          <h3>{title}</h3>
        </div>
        <span>{count} 项</span>
      </div>
      {children}
    </section>
  );
}

export function ManagementDashboard({
  dashboard,
  managerInsights = [],
  teamWorkspaces,
  canManageWorkflows = false,
}) {
  const { workspace, totals, risks } = dashboard;
  const riskTotal =
    risks.overdue.length + risks.waiting.length + risks.dependencies.length;
  return (
    <main className="page-shell workspace-app management-page">
      <TopNav
        currentPath={`/management/${workspace.id}`}
        currentView="management"
        teamWorkspaceId={workspace.id}
        teamWorkspace={workspace}
        teamWorkspaces={teamWorkspaces}
        canViewManagement
        canManageWorkflows={canManageWorkflows}
        sidebar
      />
      <div className="shell workspace-shell">
        <section className="management-hero">
          <div>
            <div className="eyebrow">Management · 05</div>
            <h1>{workspace.name} 管理驾驶舱</h1>
            <p>
              只汇总当前授权 Workspace 的项目、任务、指标、依赖、Run
              与复盘；不读取私人对话和私人知识。
            </p>
          </div>
          <Link
            className="button ghost"
            href={`/?team=${workspace.id}&view=projects`}
          >
            回到团队项目
          </Link>
        </section>

        <section className="workspace-section management-attention" id="attention">
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">00 · Attention</div>
              <h2>今天需要管理者介入的 {dashboard.attention.length} 件事</h2>
              <p className="section-note">
                逾期、高风险、待收尾与待验收候选按优先级合并
              </p>
            </div>
          </div>
          {dashboard.attention.length ? (
            <div className="management-link-list">
              {dashboard.attention.map((item) => (
                <Link href={item.href} key={`${item.kind}-${item.title}`}>
                  <span>
                    <strong>{item.title}</strong>
                    <small>
                      {item.kind} · {item.reason}
                    </small>
                  </span>
                  <b>处理 →</b>
                </Link>
              ))}
            </div>
          ) : (
            <Empty>当前没有需要管理者立即介入的事项。</Empty>
          )}
        </section>

        <section className="management-report-command" id="daily-reports">
          <div>
            <span className="quest-kicker">今日计划完成度</span>
            <h2>
              {dashboard.reportCompliance.submitted}/
              {dashboard.reportCompliance.expected} 人已提交
            </h2>
            <p>
              只汇总你有权管理的成员；Owner 不会因为系统身份自动收到业务推送。
            </p>
          </div>
          <div className="quest-stat-strip">
            <span>
              <small>已提交</small>
              <strong>{dashboard.reportCompliance.submitted}</strong>
            </span>
            <span>
              <small>迟交</small>
              <strong>{dashboard.reportCompliance.late}</strong>
            </span>
            <span>
              <small>未交</small>
              <strong>{dashboard.reportCompliance.missing}</strong>
            </span>
          </div>
          <Link className="button" href={canManageWorkflows ? `/settings/workflows?team=${workspace.id}` : `/?team=${workspace.id}&view=review`}>
            {canManageWorkflows ? "工作协同规则" : "查看复盘记录"}
          </Link>
        </section>

        <section className="workspace-section management-growth-section" id="growth">
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">角色成长</div>
              <h2>证据式成长轨迹</h2>
              <p className="section-note">
                只展示推进、阻塞和下一步建议，不打分、不排行、不自动形成绩效结论。
              </p>
            </div>
          </div>
          <div className="management-growth-list">
            {dashboard.growth.length ? (
              dashboard.growth.map((item) => (
                <article className="management-growth-evidence" key={item.id}>
                  <div>
                    <span>{item.date || "本期"}</span>
                    <h3>{item.name}</h3>
                  </div>
                  <p>{item.summary}</p>
                  {item.progress.length ? (
                    <small>最近推进：{item.progress.join("、")}</small>
                  ) : null}
                  {item.blockers.length ? (
                    <small>阻塞：{item.blockers.join("、")}</small>
                  ) : null}
                </article>
              ))
            ) : (
              <Empty>成员正式提交日报后，这里会出现成长证据。</Empty>
            )}
          </div>
        </section>

        <section className="workspace-section management-ai-section" id="ai-insights">
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">00 · AI</div>
              <h2>AI 管理洞察</h2>
              <p className="section-note">
                基于工作事件、阻塞与负载的观察，只建议不直接修改
              </p>
            </div>
          </div>
          <div className="management-insight-list">
            {managerInsights.map((insight) => (
              <article
                className="management-ai-insight"
                key={`${insight.type}-${insight.content}`}
              >
                <div className="management-subsection-heading">
                  <div>
                    <span className="management-section-index">AI</span>
                    <h3>{insight.content}</h3>
                  </div>
                  <span>{insight.type}</span>
                </div>
                <p className="management-definition">{insight.why}</p>
                <p className="management-definition">
                  <strong>建议：</strong>
                  {insight.action}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="management-metric-grid" aria-label="团队执行总览">
          <a href="#projects">
            <span>团队项目</span>
            <strong>{totals.projects}</strong>
            <small>{totals.activeProjects} 个仍在推进</small>
          </a>
          <a href="#projects">
            <span>任务执行完成率</span>
            <strong>{rateText(totals.taskCompletion)}</strong>
            <small>
              {totals.taskCompletion.done}/{totals.taskCompletion.total}{" "}
              个任务完成
            </small>
          </a>
          <a href="#projects">
            <span>指标达标率</span>
            <strong>{rateText(totals.metricAttainment)}</strong>
            <small>
              {totals.metricAttainment.done}/{totals.metricAttainment.total}{" "}
              达标 · {totals.pendingMetrics} 待回填
            </small>
          </a>
          <a href="#risks">
            <span>当前执行风险</span>
            <strong>{riskTotal}</strong>
            <small>逾期、等待与依赖风险</small>
          </a>
          <a href="#reviews">
            <span>候选产物待验收</span>
            <strong>{risks.proposedRuns.length}</strong>
            <small>来自 Codex proposed Run</small>
          </a>
          <a href="#reviews">
            <span>项目待收尾</span>
            <strong>{risks.closeouts.length}</strong>
            <small>任务完成但复盘未收口</small>
          </a>
        </section>

        <section className="workspace-section management-risk-section" id="risks">
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">01 · Risk</div>
              <h2>需要管理者介入的事项</h2>
              <p className="section-note">
                每一项都可回到原任务、项目或候选 Run
              </p>
            </div>
          </div>
          <div className="management-risk-grid">
            <RiskPanel index="01" title="逾期任务" count={risks.overdue.length}>
              <TaskLinks tasks={risks.overdue} />
            </RiskPanel>
            <RiskPanel index="02" title="等待任务" count={risks.waiting.length}>
              <TaskLinks tasks={risks.waiting} />
            </RiskPanel>
            <RiskPanel
              index="03"
              title="依赖风险"
              count={risks.dependencies.length}
            >
              {risks.dependencies.length ? (
                <div className="management-link-list">
                  {risks.dependencies.map((item) => (
                    <Link href={item.href} key={item.id}>
                      <span>
                        <strong>
                          {item.predecessor} → {item.successor}
                        </strong>
                        <small>
                          {item.type} · {item.reason}
                        </small>
                      </span>
                      <b>查看 →</b>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty>当前没有依赖冲突。</Empty>
              )}
            </RiskPanel>
            <RiskPanel
              index="04"
              title="待收尾项目"
              count={risks.closeouts.length}
            >
              {risks.closeouts.length ? (
                <div className="management-link-list">
                  {risks.closeouts.map((project) => (
                    <Link href={project.href} key={project.id}>
                      <span>
                        <strong>{project.name}</strong>
                        <small>任务已完成，等待填写项目复盘</small>
                      </span>
                      <b>收尾 →</b>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty>当前没有待收尾项目。</Empty>
              )}
            </RiskPanel>
          </div>
        </section>

        <section className="workspace-section management-projects-section" id="projects">
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">02 · Health</div>
              <h2>项目健康度</h2>
              <p className="section-note">
                下一节点、里程碑进度与开放风险；数字可下钻回原项目
              </p>
            </div>
          </div>
          <div className="management-project-grid">
            {dashboard.projectHealth.length ? (
              dashboard.projectHealth.map((project) => (
                <article className="management-project" key={project.id}>
                  <header>
                    <div>
                      <span className={`status-pill status-${project.status}`}>
                        {PROJECT_STATUS[project.status] || project.status}
                      </span>
                      <h3>
                        <Link href={project.href}>{project.name}</Link>
                      </h3>
                    </div>
                    <time>{project.nextMilestoneDue || "未设里程碑"}</time>
                  </header>
                  <p>
                    {project.currentStage
                      ? `当前阶段：${project.currentStage}`
                      : "待定义阶段"}
                    {project.milestoneOverdue ? " · 里程碑已逾期" : ""}
                  </p>
                  <div className="management-result-grid">
                    <span>
                      <small>下一节点</small>
                      <strong>{project.nextMilestone || "未设"}</strong>
                      <em>{project.nextMilestoneDue || ""}</em>
                    </span>
                    <span>
                      <small>里程碑</small>
                      <strong>{project.milestoneProgress}</strong>
                      <em>完成</em>
                    </span>
                    <span>
                      <small>开放风险</small>
                      <strong>{project.riskCount}</strong>
                      <em>
                        {project.openRisks
                          .map((risk) =>
                            risk.severity === "high" ? "高" : "中",
                          )
                          .join("、") || "项"}
                      </em>
                    </span>
                    <span>
                      <small>需介入</small>
                      <strong>{project.needsAttention ? "是" : "否"}</strong>
                      <em>
                        {project.openRisks
                          .map((risk) => risk.title)
                          .join("、") || ""}
                      </em>
                    </span>
                  </div>
                  <Link className="management-object-link" href={project.href}>
                    查看项目原数据 →
                  </Link>
                </article>
              ))
            ) : (
              <Empty>当前 Workspace 还没有项目。</Empty>
            )}
          </div>
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">03 · Results</div>
              <h2>团队项目结果</h2>
              <p className="section-note">
                任务完成与业务指标分开计算，待回填不会被算成达标
              </p>
            </div>
          </div>
          <div className="management-project-grid">
            {dashboard.projectResults.length ? (
              dashboard.projectResults.map((project) => (
                <article className="management-project" key={project.id}>
                  <header>
                    <div>
                      <span className={`status-pill status-${project.status}`}>
                        {PROJECT_STATUS[project.status] || project.status}
                      </span>
                      <h3>
                        <Link href={project.href}>{project.name}</Link>
                      </h3>
                    </div>
                    <time>{project.deadline || "未设截止"}</time>
                  </header>
                  <p>{project.goal || "待补充项目目标"}</p>
                  <div className="management-result-grid">
                    <span>
                      <small>任务完成</small>
                      <strong>{rateText(project.tasks)}</strong>
                      <em>
                        {project.tasks.done}/{project.tasks.total}
                      </em>
                    </span>
                    <span>
                      <small>指标达标</small>
                      <strong>{rateText(project.metrics)}</strong>
                      <em>
                        {project.metrics.done}/{project.metrics.total}
                      </em>
                    </span>
                    <span>
                      <small>完成项</small>
                      <strong>{rateText(project.checklist)}</strong>
                      <em>
                        {project.checklist.done}/{project.checklist.total}
                      </em>
                    </span>
                    <span>
                      <small>风险</small>
                      <strong>{project.riskCount}</strong>
                      <em>项</em>
                    </span>
                  </div>
                  <Link className="management-object-link" href={project.href}>
                    查看项目原数据 →
                  </Link>
                </article>
              ))
            ) : (
              <Empty>当前 Workspace 还没有项目。</Empty>
            )}
          </div>
        </section>

        <section className="workspace-section management-members-section" id="members">
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">03 · Scope</div>
              <h2>成员任务范围</h2>
              <p className="section-note">
                只看团队任务归属和状态，不做在线时长或 AI 调用排行
              </p>
            </div>
          </div>
          <div className="management-member-grid">
            {dashboard.members.length ? (
              dashboard.members.map((member) => (
                <article className="management-member" key={member.id}>
                  <header>
                    <span className="member-avatar" aria-hidden="true">
                      {member.name.slice(0, 1)}
                    </span>
                    <div>
                      <h3>{member.name}</h3>
                      <small>{ROLE_LABELS[member.role] || member.role}</small>
                    </div>
                  </header>
                  <div className="management-member-stats">
                    <span>
                      <strong>{member.active}</strong>
                      <small>进行中</small>
                    </span>
                    <span>
                      <strong>{member.done}</strong>
                      <small>已完成</small>
                    </span>
                    <span>
                      <strong>{member.overdue}</strong>
                      <small>逾期</small>
                    </span>
                    <span>
                      <strong>{member.waiting}</strong>
                      <small>等待</small>
                    </span>
                  </div>
                  <details>
                    <summary>下钻任务 {member.tasks.length} 项</summary>
                    <TaskLinks tasks={member.tasks} />
                  </details>
                </article>
              ))
            ) : (
              <Empty>当前 Workspace 还没有成员。</Empty>
            )}
          </div>
        </section>

        <section className="workspace-section management-review-section" id="reviews">
          <div className="section-heading workspace-page-heading">
            <div>
              <div className="eyebrow">04 · Review</div>
              <h2>候选验收与项目复盘</h2>
              <p className="section-note">
                候选产物不等于任务完成；复盘只展示项目已保存的收尾结论
              </p>
            </div>
          </div>
          <div className="management-review-grid">
            <section className="management-review-group management-candidate-group">
              <div className="management-subsection-heading">
                <div>
                  <span className="management-section-index">AI</span>
                  <h3>Codex 候选产物待验收</h3>
                </div>
                <span>{risks.proposedRuns.length} 项</span>
              </div>
              {risks.proposedRuns.length ? (
                <div className="management-link-list">
                  {risks.proposedRuns.map((run) => (
                    <Link href={run.href} key={run.id}>
                      <span>
                        <strong>{run.taskTitle}</strong>
                        <small>{run.summary}</small>
                      </span>
                      <b>验收 →</b>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty>当前没有待验收候选产物。</Empty>
              )}
            </section>
            <section className="management-review-group management-retro-group">
              <div className="management-subsection-heading">
                <div>
                  <span className="management-section-index">复</span>
                  <h3>项目复盘</h3>
                </div>
                <span>{dashboard.retrospectives.length} 份</span>
              </div>
              {dashboard.retrospectives.length ? (
                <div className="management-retro-list">
                  {dashboard.retrospectives.map((retro) => (
                    <article key={retro.id}>
                      <h4>
                        <Link href={retro.href}>{retro.projectName}</Link>
                      </h4>
                      <p>{retro.summary}</p>
                      <small>
                        {retro.completedAt
                          ? retro.completedAt.slice(0, 10)
                          : "已保存复盘"}
                      </small>
                    </article>
                  ))}
                </div>
              ) : (
                <Empty>还没有已保存的项目复盘。</Empty>
              )}
            </section>
          </div>
          <section className="management-review-group management-repeated">
            <div className="management-subsection-heading">
              <div>
                <span className="management-section-index">!</span>
                <h3>反复问题</h3>
              </div>
              <span>{dashboard.repeatedIssues.length} 类</span>
            </div>
            <p className="management-definition">
              只按任务中完全相同的“阻塞原因”归组，不从私人对话推断问题。
            </p>
            {dashboard.repeatedIssues.length ? (
              <div className="management-issue-list">
                {dashboard.repeatedIssues.map((issue) => (
                  <article key={issue.label}>
                    <header>
                      <strong>{issue.label}</strong>
                      <span>{issue.tasks.length} 次</span>
                    </header>
                    <TaskLinks tasks={issue.tasks} />
                  </article>
                ))}
              </div>
            ) : (
              <Empty>当前没有重复两次以上的相同阻塞原因。</Empty>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}

export function ManagementDashboardUnavailable({ message }) {
  return (
    <main className="page-shell">
      <div className="shell shell-narrow auth-shell">
        <Link className="brand-link" href="/">
          <span className="brand-mark">AI</span>
          <span className="brand-copy">
            <strong>珠峰 AI Work OS</strong>
            <small>管理驾驶舱未加载</small>
          </span>
        </Link>
        <section className="card auth-card">
          <div className="eyebrow">管理驾驶舱</div>
          <h1>当前无法读取团队管理数据</h1>
          <p className="notice notice-warning">{message}</p>
          <p className="muted">
            本地 JSON 个人工作台仍保持可用；这里不会用演示数据伪装团队结果。
          </p>
          <div className="dialog-actions">
            <Link className="button" href="/">
              返回个人工作台
            </Link>
            <Link className="button ghost" href="/login">
              查看团队登录
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

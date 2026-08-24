export function KnowledgeView({ state }) {
  return (
      <section className="workspace-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">04 · Knowledge & AI</div>
            <h2>当前可见知识</h2>
            <p className="section-note">
              团队知识对成员可见；私人知识只返回给知识本人。
            </p>
          </div>
        </div>
        <div className="knowledge-grid">
          {state.knowledge.length ? (
            state.knowledge.map((item) => (
              <article className="knowledge-card" key={item.id}>
                <span>{item.visibility === "team" ? "团队" : "私人"}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.status}</p>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">当前范围没有可见知识。</p>
          )}
        </div>
      </section>
    );
}

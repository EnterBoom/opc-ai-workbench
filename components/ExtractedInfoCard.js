export function ExtractedInfoCard({ items }) {
  if (!items.length) {
    return (
      <section className="card extract-card">
        <h3>本轮提取</h3>
        <p className="muted">提交一段回答后，系统会在这里显示提取结果。</p>
      </section>
    );
  }

  return (
    <section className="card extract-card">
      <h3>我从你的回答里提取到了</h3>
      <ul className="stack-list">
        {items.map((item) => (
          <li key={item.id}>
            <strong>{item.title}</strong>
            <span>{item.content}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

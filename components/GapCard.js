export function GapCard({ gap }) {
  return (
    <article className={`card gap-card gap-${gap.priority}`}>
      <div className="eyebrow">{gap.priority} priority</div>
      <h3>{gap.title}</h3>
      <p>{gap.description}</p>
      <p className="muted">下一问：{gap.questionToAsk}</p>
    </article>
  );
}

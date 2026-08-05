import Link from "next/link";

const ICONS = {
  "认识我": "🪪",
  "懂我的业务": "🧭",
  "学我的风格": "✍️",
  "替我干活": "⚙️"
};

export function ModuleCard({ title, summary, gap, href }) {
  return (
    <Link className="card card-elevated module-card" href={href}>
      <div className="module-card-head">
        <span className="module-icon">{ICONS[title] || "◦"}</span>
        <div className="eyebrow">{title}</div>
      </div>
      <p>{summary}</p>
      <p className="muted">当前缺口：{gap}</p>
    </Link>
  );
}

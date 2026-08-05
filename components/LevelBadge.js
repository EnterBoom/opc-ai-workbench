import { levelDescription } from "@/lib/level";

export function LevelBadge({ level }) {
  return (
    <div className="level-badge">
      <span>{level}</span>
      <strong>{levelDescription(level)}</strong>
    </div>
  );
}

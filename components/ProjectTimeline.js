"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

function projectHref(workspaceId, projectId) {
  const query = new URLSearchParams({ view: "projects", project: projectId });
  if (workspaceId) query.set("workspace", workspaceId);
  return `/?${query.toString()}`;
}

export function ProjectTimeline({ timeline, taskStatusLabels, workspaceId = "", showTasks = false, compact = false }) {
  const [selected, setSelected] = useState(null);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!selected) return undefined;
    const closeOnOutside = (event) => {
      if (!popoverRef.current?.contains(event.target) && !event.target.closest("[data-timeline-node]")) {
        setSelected(null);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSelected(null);
    };
    const close = () => setSelected(null);
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [selected]);

  const openNode = (event, row, node) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 24);
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left + rect.width / 2 - width / 2));
    const estimatedHeight = 220;
    const top = rect.bottom + 10 + estimatedHeight < window.innerHeight
      ? rect.bottom + 10
      : Math.max(12, rect.top - estimatedHeight - 10);
    setSelected({ row, node, left, top, width });
  };

  return (
    <div className={`card timeline-board${showTasks ? " timeline-with-tasks" : ""}${compact ? " timeline-compact" : ""}`}>
      <div className="timeline-scroll">
        <div className="timeline-header">
          <div className="timeline-project-label">
            <strong>并行项目</strong>
            <span>{timeline.rows.length} 个进行中</span>
          </div>
          <div className="timeline-track timeline-dates" style={{ "--timeline-days": timeline.days.length }}>
            {timeline.days.map((day, index) => index % 3 === 0 || day.isToday ? (
              <span key={day.key} className={day.isToday ? "is-today" : ""} style={{ gridColumn: index + 1 }}>
                {day.isToday ? "今天" : day.label}
              </span>
            ) : null)}
          </div>
        </div>

        {timeline.rows.map((row) => (
          <div className="timeline-row" key={row.project.id}>
            <Link className="timeline-project-label timeline-project-link" href={projectHref(workspaceId, row.project.id)}>
              <strong>{row.project.name}</strong>
              <span>{row.project.currentStage} · {row.progress}%</span>
              <span className="timeline-hover-hint">点击项目名称查看详情</span>
            </Link>
            <div className="timeline-track" style={{ "--timeline-days": timeline.days.length, "--timeline-rows": showTasks ? row.taskBars.length + 1 : 1 }}>
              <span
                className={`timeline-bar${row.overdue ? " is-overdue" : ""}`}
                style={{ gridColumn: `${row.start + 1} / ${row.end + 2}`, gridRow: 1 }}
                title={`${row.project.name}，截止 ${row.project.deadline || "未设置"}`}
              />
              <span className="timeline-today-line" style={{ gridColumn: timeline.todayIndex + 1, gridRow: 1 }} />
              {showTasks ? row.taskBars.map((bar, index) => (
                <Link
                  key={bar.task.id}
                  className={`timeline-task-bar status-${bar.task.status}${bar.conflicts.length ? " has-conflict" : ""}`}
                  href={`${projectHref(workspaceId, row.project.id)}&task=${bar.task.id}#task-${bar.task.id}`}
                  style={{ gridColumn: `${bar.start + 1} / ${bar.end + 2}`, gridRow: index + 2, "--task-progress": `${bar.progress}%` }}
                  title={`${bar.task.title} · ${bar.progress}%${bar.conflicts.length ? " · 存在依赖风险" : ""}`}
                >
                  <span>{bar.task.title}</span>{bar.conflicts.length ? <b aria-label="依赖风险">!</b> : null}
                </Link>
              )) : null}
              {row.nodes.map((node) => (
                <button
                  key={`${row.project.id}-${node.key}`}
                  type="button"
                  data-timeline-node
                  className={`timeline-node${node.isToday ? " is-today" : ""}${node.overdue ? " is-overdue" : ""}${node.done ? " is-done" : ""}`}
                  style={{ gridColumn: node.column + 1, gridRow: 1 }}
                  aria-label={`${row.project.name}，${node.isToday ? "今天" : node.label}，${node.tasks.length} 项任务`}
                  aria-expanded={selected?.row.project.id === row.project.id && selected?.node.key === node.key}
                  onClick={(event) => openNode(event, row, node)}
                >
                  <span aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="timeline-legend">深绿色是项目周期；任务条显示完成率，红色感叹号表示依赖风险；点击节点看当日清单。</p>
      </div>

      {selected ? (
        <aside
          ref={popoverRef}
          className="timeline-popover"
          role="dialog"
          aria-label={`${selected.row.project.name} ${selected.node.isToday ? "今天" : selected.node.label} 任务清单`}
          style={{ left: selected.left, top: selected.top, width: selected.width }}
        >
          <div className="timeline-popover-heading">
            <div><small>{selected.node.isToday ? "今天" : selected.node.label}</small><strong>{selected.row.project.name}</strong></div>
            <button type="button" aria-label="关闭时间节点清单" onClick={() => setSelected(null)}>×</button>
          </div>
          <p>{selected.row.project.currentStage} · {selected.row.progress}% 完成</p>
          {selected.node.tasks.length ? (
            <ul>
              {selected.node.tasks.map((task) => (
                <li key={task.id}>
                  <span className={`timeline-task-state is-${task.status}`} />
                  <span>{task.title}</span>
                  <small>{taskStatusLabels[task.status] || task.status}</small>
                </li>
              ))}
            </ul>
          ) : <p className="timeline-popover-empty">这个项目今天没有到期或逾期任务。</p>}
        </aside>
      ) : null}
    </div>
  );
}

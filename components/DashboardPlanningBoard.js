"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { normalizePlanningView } from "@/lib/monthCalendar.mjs";
import { MonthCalendar } from "@/components/MonthCalendar";
import { ProjectTimeline } from "@/components/ProjectTimeline";

export function DashboardPlanningBoard({ monthCalendar, timeline, taskStatusLabels, workspaceId = "", projectsHref }) {
  const [view, setView] = useState("month");
  const [loaded, setLoaded] = useState(false);
  const storageKey = `opc-planning-view:${workspaceId || "vanya"}`;

  useEffect(() => {
    try {
      setView(normalizePlanningView(window.localStorage.getItem(storageKey)));
    } catch {
      setView("month");
    }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, view);
    } catch {
      // Browser storage can be unavailable; the view still works for this session.
    }
  }, [loaded, storageKey, view]);

  return (
    <section className="card dashboard-planning-panel">
      <div className="planning-panel-heading">
        <div className="planning-panel-title">
          <span className="panel-index">计划</span>
          <div>
            <h3>计划视图</h3>
            <p>{view === "month" ? `${monthCalendar.label} · ${monthCalendar.rangeHint}` : `${timeline.rows.length} 个项目的未来 30 天排期`}</p>
          </div>
        </div>
        <div className="planning-panel-actions">
          <div className="planning-view-tabs" role="tablist" aria-label="计划视图">
            <button
              id="planning-tab-month"
              type="button"
              role="tab"
              aria-selected={view === "month"}
              aria-controls="planning-panel-month"
              onClick={() => setView("month")}
            >月度计划</button>
            <button
              id="planning-tab-gantt"
              type="button"
              role="tab"
              aria-selected={view === "gantt"}
              aria-controls="planning-panel-gantt"
              onClick={() => setView("gantt")}
            >30 天甘特</button>
          </div>
          <Link href={projectsHref}>完整项目视图 →</Link>
        </div>
      </div>

      {view === "month" ? (
        <div id="planning-panel-month" role="tabpanel" aria-labelledby="planning-tab-month">
          <MonthCalendar calendar={monthCalendar} />
        </div>
      ) : (
        <div id="planning-panel-gantt" role="tabpanel" aria-labelledby="planning-tab-gantt" className="dashboard-gantt">
          {timeline.rows.length ? (
            <ProjectTimeline timeline={timeline} taskStatusLabels={taskStatusLabels} workspaceId={workspaceId} />
          ) : <p className="empty-state dashboard-inline-empty">有进行中项目后，这里会显示 30 天排期。</p>}
        </div>
      )}
    </section>
  );
}

import Link from "next/link";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

export function MonthCalendar({ calendar }) {
  return (
    <div className="month-calendar">
      <div className="month-calendar-scroll">
        <div className="month-calendar-inner">
          <div className="month-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day) => <span key={day}>周{day}</span>)}
          </div>
          <div className="month-weeks">
            {calendar.weeks.map((week) => (
              <div className="month-week" key={week.key}>
                <div className="month-day-grid">
                  {week.days.map((day) => (
                    <div className={`${day.inMonth ? "" : " outside"}${day.isToday ? " today" : ""}`} key={day.key}>
                      <time dateTime={day.key}>{day.day}</time>
                    </div>
                  ))}
                </div>
                <div className="month-event-layer">
                  {week.segments.map((segment) => (
                    <Link
                      className={`month-plan-chip kind-${segment.kind} status-${segment.status || "planned"}${segment.continuesBefore ? " continues-before" : ""}${segment.continuesAfter ? " continues-after" : ""}`}
                      href={segment.href}
                      key={`${segment.id}-${week.key}`}
                      style={{ gridColumn: `${segment.startColumn} / span ${segment.span}`, gridRow: segment.lane + 1 }}
                      title={`${segment.title} · ${segment.startDate || segment.endDate} 至 ${segment.endDate || segment.startDate}`}
                    >
                      <span>{segment.title}</span>
                    </Link>
                  ))}
                </div>
                {week.hiddenCount ? <span className="month-more">还有 {week.hiddenCount} 项</span> : null}
              </div>
            ))}
          </div>
          <p className="month-calendar-legend"><span className="project" />项目周期 <span className="task" />任务排期 · 跨周事项会延续到下一行</p>
        </div>
      </div>
    </div>
  );
}

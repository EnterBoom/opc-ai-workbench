function dateFromKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + amount);
  return next;
}

function weekLabel(date) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12));
  const leading = (first.getUTCDay() + 6) % 7;
  return `${date.getUTCMonth() + 1}月第${Math.ceil((date.getUTCDate() + leading) / 7)}周`;
}

export function normalizePlanningView(value) {
  return value === "gantt" ? "gantt" : "month";
}

export function buildMonthCalendar(events, referenceDate = new Date(), maxLanes = 3) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const monthStart = new Date(Date.UTC(year, month, 1, 12));
  const monthEnd = new Date(Date.UTC(year, month + 1, 0, 12));
  const gridStart = addDays(monthStart, -((monthStart.getUTCDay() + 6) % 7));
  const gridEnd = addDays(monthEnd, 6 - ((monthEnd.getUTCDay() + 6) % 7));
  const today = dateKey(new Date(Date.UTC(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate(), 12)));
  const normalized = (events || []).flatMap((event) => {
    const rawStart = dateFromKey(event.startDate || event.endDate);
    const rawEnd = dateFromKey(event.endDate || event.startDate);
    if (!rawStart || !rawEnd) return [];
    const start = rawStart <= rawEnd ? rawStart : rawEnd;
    const end = rawStart <= rawEnd ? rawEnd : rawStart;
    return [{ ...event, start, end }];
  });
  const weekCount = Math.round((gridEnd.getTime() - gridStart.getTime()) / 86400000 / 7) + 1;
  const weeks = Array.from({ length: weekCount }, (_, weekIndex) => {
    const start = addDays(gridStart, weekIndex * 7);
    const end = addDays(start, 6);
    const days = Array.from({ length: 7 }, (_, dayIndex) => {
      const date = addDays(start, dayIndex);
      return {
        key: dateKey(date),
        day: date.getUTCDate(),
        inMonth: date.getUTCMonth() === month,
        isToday: dateKey(date) === today
      };
    });
    const lanes = [];
    const allSegments = normalized
      .filter((event) => event.start <= end && event.end >= start)
      .sort((a, b) => (a.kind === b.kind ? a.start - b.start : a.kind === "project" ? -1 : 1))
      .map((event) => {
        const segmentStart = event.start < start ? start : event.start;
        const segmentEnd = event.end > end ? end : event.end;
        const startColumn = Math.round((segmentStart.getTime() - start.getTime()) / 86400000) + 1;
        const endColumn = Math.round((segmentEnd.getTime() - start.getTime()) / 86400000) + 1;
        let lane = lanes.findIndex((lastColumn) => lastColumn < startColumn);
        if (lane === -1) lane = lanes.length;
        lanes[lane] = endColumn;
        return {
          ...event,
          lane,
          startColumn,
          span: endColumn - startColumn + 1,
          continuesBefore: event.start < start,
          continuesAfter: event.end > end
        };
      });
    return {
      key: dateKey(start),
      days,
      segments: allSegments.filter((segment) => segment.lane < maxLanes),
      hiddenCount: allSegments.filter((segment) => segment.lane >= maxLanes).length
    };
  });
  const latest = normalized.reduce((value, event) => !value || event.end > value ? event.end : value, null);
  return {
    label: `${year}年${month + 1}月`,
    rangeHint: latest ? `当前规划最晚到 ${weekLabel(latest)}` : "还没有本月排期",
    weeks
  };
}

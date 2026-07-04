export function todayInputValue(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

export function inTaipeiBusinessDate(iso: string, date: string) {
  return todayInputValue(new Date(iso)) === date;
}

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export type ReportPeriod = "day" | "week" | "month" | "custom";

export function resolveReportRange(period: ReportPeriod, anchor: string, customStart?: string, customEnd?: string) {
  if (period === "custom") {
    return { start: customStart || anchor, end: customEnd || anchor };
  }
  const anchorDate = new Date(`${anchor}T12:00:00+08:00`);
  if (period === "week") {
    const day = anchorDate.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const start = todayInputValue(addDays(anchorDate, mondayOffset));
    const end = todayInputValue(addDays(anchorDate, mondayOffset + 6));
    return { start, end };
  }
  if (period === "month") {
    const startDate = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1, 12);
    const endDate = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0, 12);
    return { start: todayInputValue(startDate), end: todayInputValue(endDate) };
  }
  return { start: anchor, end: anchor };
}

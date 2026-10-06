let timeZone = "Asia/Almaty";
export function setTimeZone(value) {
  try {
    new Intl.DateTimeFormat("ru-RU", { timeZone: value }).format();
    timeZone = value || "Asia/Almaty";
  } catch {
    timeZone = "Asia/Almaty";
  }
}
export const getTimeZone = () => timeZone;
export const fmtTime = (value) =>
  value
    ? new Intl.DateTimeFormat("ru-RU", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "—";
export const fmtDate = (value) =>
  value
    ? new Intl.DateTimeFormat("ru-RU", {
        timeZone,
        day: "numeric",
        month: "short",
      }).format(new Date(value))
    : "—";
export function localDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type) => parts.find((p) => p.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function dateLabel(date, options = {}) {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    ...options,
  }).format(new Date(`${date}T12:00:00Z`));
}
export function shiftDate(date, amount) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}
export function startOfWeek(date) {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return shiftDate(date, -((day + 6) % 7));
}
export function dateTimeISO(value) {
  const target = Date.parse(`${value.length === 16 ? `${value}:00` : value}Z`);
  let instant = target;
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instant));
    const part = (type) => parts.find((p) => p.type === type).value;
    const rendered = Date.parse(
      `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:${part("second")}Z`,
    );
    const diff = target - rendered;
    instant += diff;
    if (!diff) break;
  }
  return new Date(instant).toISOString();
}
export const toDateTimeInput = (value) =>
  value
    ? `${localDate(new Date(value))}T${new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value))}`
    : "";
export function inDateScope(value, scope, day, week) {
  if (scope === "all") return true;
  if (!value) return false;
  const date = localDate(new Date(value));
  return scope === "day"
    ? date === day
    : date >= week && date < shiftDate(week, 7);
}

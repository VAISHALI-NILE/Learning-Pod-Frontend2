// All times come from the API in UTC and are shown in the viewer's time zone.
const locale = undefined; // browser default

export const userTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function formatDateTime(value, opts = {}) {
  const d = new Date(value);
  return new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", ...opts }).format(d);
}

export function formatTime(value, withZone = false) {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", ...(withZone ? { timeZoneName: "short" } : {}) }).format(new Date(value));
}

export function formatDay(value) {
  const d = new Date(value);
  const today = new Date();
  const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  return new Intl.DateTimeFormat(locale, { weekday: "long", month: "short", day: "numeric" }).format(d);
}

export function formatDate(value) {
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function timeZoneLabel(value = new Date()) {
  const part = new Intl.DateTimeFormat(locale, { timeZoneName: "short" }).formatToParts(new Date(value)).find((p) => p.type === "timeZoneName");
  return part ? part.value : userTimeZone();
}

const rtf = typeof Intl.RelativeTimeFormat === "function" ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }) : null;
export function relativeTime(value) {
  const diff = (new Date(value).getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, secs] of units) {
    if (abs >= secs) return rtf ? rtf.format(Math.round(diff / secs), unit) : formatDate(value);
  }
  return "just now";
}

// Convert between <input type="datetime-local"> values (local wall time) and ISO UTC.
export function toLocalInput(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fromLocalInput(value) {
  if (!value) return "";
  const d = new Date(value); // parsed as local time
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

export function sessionPhase(session, now = Date.now()) {
  const start = new Date(session.starts_at).getTime();
  const end = new Date(session.ends_at).getTime();
  if (session.status === "cancelled") return "cancelled";
  if (now < start - 15 * 60000) return "upcoming";
  if (now < start) return "soon";
  if (now <= end) return "live";
  if (now <= end + 3 * 3600000) return "wrapup";
  return "past";
}

export function fileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";
}

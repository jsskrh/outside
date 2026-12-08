// Date helpers shared by server and browser. Everything works on
// "YYYY-MM-DD" strings in UTC so the server (UTC on Vercel) and a phone in
// Lagos render identical HTML.

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const TIME_ZONE = "Africa/Lagos";

export function parseISODate(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

export function toISODate(t: Date): string {
  return t.toISOString().slice(0, 10);
}

export function addDays(t: Date, n: number): Date {
  return new Date(t.getTime() + n * 86_400_000);
}

/** 0 = Monday … 6 = Sunday */
export function weekdayIndex(t: Date): number {
  return (t.getUTCDay() + 6) % 7;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "Fri 27 Nov", or "Fri 27 Nov 2026" with the year */
export function formatDay(d: string, withYear = false): string {
  const t = parseISODate(d);
  const day = `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`;
  return withYear ? `${day} ${t.getUTCFullYear()}` : day;
}

/** "27 Nov" */
export function formatShort(t: Date): string {
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`;
}

/** The Monday on or before a date, as YYYY-MM-DD. */
export function weekStart(d: string): string {
  const t = parseISODate(d);
  return toISODate(addDays(t, -weekdayIndex(t)));
}

// Times are "HH:MM" strings (24-hour), or "" when not known.

export const isValidTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

/** "22:00" → "10pm", "06:30" → "6:30am", "00:00" → "12am" */
export function formatTime(t: string): string {
  if (!isValidTime(t)) return "";
  const [h, m] = t.split(":").map(Number);
  const h12 = h % 12 || 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
}

/** "10pm – 6:30am", "10pm", or "" */
export function formatTimeRange(start: string, end: string): string {
  const a = formatTime(start);
  const b = formatTime(end);
  return a && b ? `${a} – ${b}` : a;
}

/** Minutes for sorting a night out: anything before 6am counts as after
 *  midnight, so a 2am set sorts after a 10pm one. No time counts as 10pm,
 *  when most things start. */
export function nightMinutes(t: string): number {
  if (!isValidTime(t)) return 22 * 60;
  const [h, m] = t.split(":").map(Number);
  return (h < 6 ? h + 24 : h) * 60 + m;
}

// Months are "YYYY-MM" keys, which sort and compare as plain strings.

export function monthKey(d: string): string {
  return d.slice(0, 7);
}

/** ("2026-12", 1) → "2027-01" */
export function addMonths(key: string, n: number): string {
  const [y, m] = key.split("-").map(Number);
  return toISODate(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7);
}

/** "2026-12" → "December" */
export function monthName(key: string): string {
  return MONTH_NAMES[Number(key.slice(5, 7)) - 1];
}

/** "2026-12" → "December 2026" */
export function formatMonth(key: string): string {
  return `${monthName(key)} ${key.slice(0, 4)}`;
}

/** How many whole months before this one the calendar still shows. */
export const PAST_MONTHS = 1;

/** The earliest date the calendar loads: the 1st of last month. Older events
 *  stay in the database but aren't sent to the page. */
export function windowStart(today: string): string {
  return `${addMonths(monthKey(today), -PAST_MONTHS)}-01`;
}

/** Today's date in Lagos, as YYYY-MM-DD. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function isValidISODate(d: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  return toISODate(parseISODate(d)) === d;
}

/** "just now", "today", "yesterday", "5 days ago", or "12 Nov 2026" for a
 *  past ISO timestamp. */
export function formatAgo(iso: string, now = Date.now()): string {
  const ms = now - new Date(iso).getTime();
  const hours = ms / 3_600_000;
  if (hours < 1) return "just now";
  if (hours < 24) return "today";
  if (hours < 48) return "yesterday";
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} days ago`;
  return formatDay(iso.slice(0, 10), true).replace(/^\w+ /, "");
}

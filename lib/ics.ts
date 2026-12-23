// Builds an iCalendar (.ics) feed that Apple, Google and Outlook calendars can
// subscribe to. See RFC 5545.

import { isValidTime, nightMinutes, parseISODate } from "./dates";
import type { EventStatus, Status } from "./types";

export type FeedItem = {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  startTime: string; // "HH:MM" or ""
  endTime: string;
  venue: string;
  ticketUrl: string;
  instagramUrl: string;
  communities: string[];
  lineup: string[];
  eventStatus: EventStatus;
  pick: Status;
};

/** When a night out has a start time but no end time, block this long. */
const DEFAULT_HOURS = 5;

/** Lagos is UTC+1 all year (no daylight saving), so local time minus an hour
 *  is UTC. */
const LAGOS_OFFSET_MINUTES = 60;

const pad = (n: number) => String(n).padStart(2, "0");

/** A Date as an iCalendar UTC timestamp: 20261211T210000Z */
function utcStamp(t: Date): string {
  return (
    `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}` +
    `T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}${pad(t.getUTCSeconds())}Z`
  );
}

/** "2026-12-11" → "20261211" */
const dateValue = (d: string) => d.replaceAll("-", "");

/** The moment `minutes` after midnight (Lagos) on `date`, in UTC. */
function lagosMoment(date: string, minutes: number): Date {
  return new Date(parseISODate(date).getTime() + (minutes - LAGOS_OFFSET_MINUTES) * 60_000);
}

/** Escapes text for an iCalendar value: backslash, semicolon, comma, newline. */
function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Lines may be at most 75 bytes; longer ones continue on the next line after
 *  a space. Splits between characters, never inside one. */
function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = enc.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function eventLines(item: FeedItem, siteUrl: string, now: Date): string[] {
  const lines = ["BEGIN:VEVENT", `UID:${item.id}@outside`, `DTSTAMP:${utcStamp(now)}`];

  if (isValidTime(item.startTime)) {
    // Sets before 6am belong to the night before, so "00:00" on 31 Dec means
    // the first minutes of 1 Jan.
    const start = nightMinutes(item.startTime);
    let end = isValidTime(item.endTime) ? nightMinutes(item.endTime) : start + DEFAULT_HOURS * 60;
    if (end <= start) end += 24 * 60;
    lines.push(`DTSTART:${utcStamp(lagosMoment(item.date, start))}`);
    lines.push(`DTEND:${utcStamp(lagosMoment(item.date, end))}`);
  } else {
    const next = new Date(parseISODate(item.date).getTime() + 86_400_000).toISOString().slice(0, 10);
    lines.push(`DTSTART;VALUE=DATE:${dateValue(item.date)}`);
    lines.push(`DTEND;VALUE=DATE:${dateValue(next)}`);
  }

  const prefix = item.eventStatus === "cancelled" ? "Cancelled: " : item.eventStatus === "postponed" ? "Postponed: " : "";
  lines.push(`SUMMARY:${escapeText(prefix + item.name)}`);
  if (item.venue) lines.push(`LOCATION:${escapeText(item.venue)}`);
  if (item.eventStatus === "cancelled") lines.push("STATUS:CANCELLED");
  else if (item.eventStatus === "postponed") lines.push("STATUS:TENTATIVE");
  else lines.push("STATUS:CONFIRMED");
  // Got a ticket: shows as busy. Just want to go: shows as free.
  lines.push(`TRANSP:${item.pick === "ticket" ? "OPAQUE" : "TRANSPARENT"}`);

  const notes = [
    item.pick === "ticket" ? "You've got a ticket." : "You want to go.",
    item.eventStatus === "postponed" ? "Postponed: new date to be announced." : "",
    item.communities.length ? `Run by ${item.communities.join(" × ")}` : "",
    item.lineup.length ? `Lineup: ${item.lineup.join(", ")}` : "",
    item.ticketUrl ? `Tickets: ${item.ticketUrl}` : "",
    item.instagramUrl ? `Instagram: ${item.instagramUrl}` : "",
    `Your plans: ${siteUrl}`,
  ].filter(Boolean);
  lines.push(`DESCRIPTION:${escapeText(notes.join("\n"))}`);
  const url = item.ticketUrl || item.instagramUrl;
  if (url) lines.push(`URL:${url}`);
  lines.push("END:VEVENT");
  return lines;
}

export function buildCalendar(opts: { name: string; siteUrl: string; items: FeedItem[]; now?: Date }): string {
  const now = opts.now ?? new Date();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Outside//Plans//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(opts.name)}`,
    "X-WR-TIMEZONE:Africa/Lagos",
    // Ask calendar apps to check for changes every hour. Google decides for
    // itself and can take up to a day.
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...opts.items.flatMap((item) => eventLines(item, opts.siteUrl, now)),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

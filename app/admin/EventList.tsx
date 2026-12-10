"use client";

import Link from "next/link";
import { useState } from "react";
import { EVENT_STATUS_LABEL, TYPE_LABEL, type EventStatus, type EventType } from "@/lib/types";

export type EventRow = {
  id: string;
  date: string;
  dow: string; // "Fri"
  dnum: string; // "11"
  month: string; // "December 2026"
  name: string;
  type: EventType;
  time: string; // "10pm – 6am", or ""
  venue: string;
  status: EventStatus;
  flyerUrl: string | null;
  going: number;
  missing: string[]; // "No flyer", "No ticket link", …
  search: string; // lower-case lineup, crews and venue, for the search box
};

/** The events as a list to scan, each opening its own page to edit. */
export function EventList({ rows, past }: { rows: EventRow[]; past: boolean }) {
  const [query, setQuery] = useState("");
  const [gaps, setGaps] = useState(false);
  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => (!gaps || r.missing.length) && (!q || r.search.includes(q)));
  const withGaps = rows.filter((r) => r.missing.length).length;

  return (
    <>
      <div className="listtools">
        <input
          type="search"
          className="lsearch"
          placeholder="Search events, artists, crews, venues"
          aria-label="Search events"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="ltabs">
          <Link className={`pill ${past ? "" : "on"}`} href="/admin">
            Upcoming
          </Link>
          <Link className={`pill ${past ? "on" : ""}`} href="/admin?show=past">
            Past
          </Link>
          <button type="button" className={`pill ${gaps ? "on" : ""}`} onClick={() => setGaps(!gaps)} aria-pressed={gaps}>
            Missing info <small>{withGaps}</small>
          </button>
        </div>
      </div>
      {shown.length ? (
        <ul className="rows">
          {shown.map((r, i) => (
            <li key={r.id} className="evrow-wrap">
              {(i === 0 || shown[i - 1].month !== r.month) && <h2 className="mhead">{r.month}</h2>}
              <Link className={`row evrow t-${r.type} ${r.status ? `st-${r.status}` : ""}`} href={`/admin/events/${r.id}`}>
                <span className="when">
                  <b>{r.dnum}</b>
                  <small>{r.dow}</small>
                </span>
                {r.flyerUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- served from our own /img route
                  <img className="fthumb" src={r.flyerUrl} alt="" loading="lazy" />
                ) : (
                  <span className="fthumb none" aria-hidden />
                )}
                <span className="row-main">
                  <b>
                    {r.name}
                    {r.status && <em className="stag">{EVENT_STATUS_LABEL[r.status]}</em>}
                  </b>
                  <small>
                    <span className="type">{TYPE_LABEL[r.type]}</span>
                    {r.time && <> · {r.time}</>}
                    {r.venue && <> · {r.venue}</>}
                  </small>
                  {r.missing.length > 0 && <small className="miss">{r.missing.join(" · ")}</small>}
                </span>
                <span className="going">
                  <b>{r.going}</b>
                  <small>going</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">
          {q ? `No events match “${query.trim()}”.` : gaps ? "Nothing's missing anything." : past ? "No past events." : "No upcoming events."}
        </p>
      )}
    </>
  );
}

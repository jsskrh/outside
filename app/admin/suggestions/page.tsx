import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getSuggestions } from "@/lib/data";
import { formatAgo, formatDay } from "@/lib/dates";
import { getMe, isAdmin } from "@/lib/session";
import { SuggestionReview } from "../SuggestionReview";

export const metadata: Metadata = { title: "Suggestions · Outside" };

export default function SuggestionsPage() {
  return (
    <>
      <h1>Suggestions</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Suggestions />
      </Suspense>
    </>
  );
}

async function Suggestions() {
  await connection();
  const me = await getMe();
  if (!me) return null;
  if (!(await isAdmin(me))) return null;

  const [pending, handled] = await Promise.all([getSuggestions("pending"), getSuggestions("handled", 15)]);

  return (
    <>
      <p className="muted">
        Events members sent in. Fix anything that&rsquo;s off, then add it to the calendar. Its time, venue, lineup
        and flyer go on its page under Events afterwards.
      </p>
      {pending.length ? (
        pending.map((s) => (
          <section className="card" key={s.id}>
            <SuggestionReview s={s} />
          </section>
        ))
      ) : (
        <p className="empty">Nothing waiting.</p>
      )}
      {handled.length > 0 && (
        <section className="card">
          <h2>Recently handled</h2>
          <ul className="people">
            {handled.map((s) => (
              <li key={s.id}>
                <span className="nm">
                  {s.status === "added" && s.eventId ? <Link href={`/admin/events/${s.eventId}`}>{s.name}</Link> : s.name}
                  <small>
                    {formatDay(s.date, true)} · from {s.by} · {s.status === "added" ? "added" : "dismissed"}{" "}
                    {formatAgo(s.handled ?? s.created)}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

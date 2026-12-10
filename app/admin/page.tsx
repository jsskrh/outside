import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { countPendingSuggestions, getCommunities, getDJs, getEvents, getGoingCounts } from "@/lib/data";
import { formatDay, monthKey, monthName, todayISO } from "@/lib/dates";
import { getMe, isAdmin, isOwner } from "@/lib/session";
import type { PlannerEvent } from "@/lib/types";
import { EventForm } from "./EventForm";

export const metadata: Metadata = { title: "Edit events · Outside" };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="page wide">
      <Link className="back" href="/">
        ← Back to calendar
      </Link>
      <h1>Edit events</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Admin({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await connection();
  const [sp, me] = await Promise.all([searchParams, getMe()]);
  if (!me) {
    return (
      <form action={signInWithGoogle} className="actions">
        <input type="hidden" name="redirectTo" value="/admin" />
        <button className="pill pri big">Sign in with Google</button>
      </form>
    );
  }
  if (!(await isAdmin(me))) {
    return <p className="muted">Only admins can edit events.</p>;
  }

  // Upcoming events by default; ?past=1 adds everything before today too.
  const today = todayISO();
  const showPast = sp.past === "1";
  const [events, communities, waiting, djs] = await Promise.all([
    getEvents(showPast ? undefined : today),
    getCommunities(),
    countPendingSuggestions(),
    getDJs(),
  ]);
  const counts = await getGoingCounts(events.map((e) => e.id));
  const days = new Map<string, PlannerEvent[]>();
  for (const e of events) days.set(e.date, [...(days.get(e.date) ?? []), e]);
  const dates = [...days.keys()];

  return (
    <>
      <p className="muted">
        Changes show up for everyone straight away. Add a ticket link, an Instagram link and who runs each event, and
        people can see them by tapping ⓘ on the event.
      </p>
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>Add an event</h2>
        <EventForm communities={communities} djs={djs} />
      </section>
      <div className="actions">
        <span className="muted" style={{ marginTop: 0 }}>
          {events.length} {showPast ? "events in total" : "upcoming events"}
        </span>
        <Link className="pill" href="/admin/communities">
          Communities ({communities.length})
        </Link>
        <Link className="pill" href="/admin/artists">
          Artists ({djs.length})
        </Link>
        <Link className={`pill ${waiting ? "pri" : ""}`} href="/admin/suggestions">
          Suggestions{waiting ? ` (${waiting} waiting)` : ""}
        </Link>
        {isOwner(me) && (
          <Link className="pill" href="/admin/people">
            People
          </Link>
        )}
        <Link className="pill" href="/admin/activity">
          Activity
        </Link>
        <Link className="pill ghost" href={showPast ? "/admin" : "/admin?past=1"}>
          {showPast ? "Hide past events" : "Show past events too"}
        </Link>
      </div>
      {dates.map((date, i) => (
        <div className="adminday" key={date}>
          {(i === 0 || monthKey(dates[i - 1]) !== monthKey(date)) && (
            <h2 className="mhead">
              {monthName(monthKey(date))} <span>{date.slice(0, 4)}</span>
            </h2>
          )}
          <h3>
            {formatDay(date)}
            {date < today && <small> · past</small>}
          </h3>
          {days.get(date)!.map((e) => (
            <div className="card" key={e.id}>
              <EventForm event={e} going={counts[e.id] ?? 0} communities={communities} djs={djs} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

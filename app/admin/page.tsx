import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCommunities, getDJs, getEvents, getGoingCounts } from "@/lib/data";
import { formatDay, formatMonth, formatTimeRange, monthKey, todayISO } from "@/lib/dates";
import { getAdmin } from "@/lib/session";
import { toActs, type PlannerEvent } from "@/lib/types";
import { EventList, type EventRow } from "./EventList";

export const metadata: Metadata = { title: "Events · Outside admin" };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <div className="ahead">
        <h1>Events</h1>
        <Link className="pill pri big end" href="/admin/events/new">
          + New event
        </Link>
      </div>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Events searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** What an event is still missing, worst first. Movies don't have lineups.
 *  A missing flyer shows as the empty thumbnail instead. */
function missing(e: PlannerEvent): string[] {
  return [
    !e.ticketUrl && "No ticket link",
    !e.lineup.length && e.type !== "movie" && "No lineup",
    !e.startTime && "No time",
    !e.venue && "No venue",
    !e.communityIds.length && "No one running it",
  ].filter((x): x is string => !!x);
}

async function Events({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await connection();
  const [sp, me] = await Promise.all([searchParams, getAdmin()]);
  if (!me) return null;

  // Upcoming, soonest first; or past, most recent first. (?past=1 is the old link.)
  const past = sp.show === "past" || sp.past === "1";
  const today = todayISO();
  const [all, communities, djs] = await Promise.all([getEvents(past ? undefined : today), getCommunities(), getDJs()]);
  const events = past ? all.filter((e) => e.date < today).reverse() : all;
  const counts = await getGoingCounts(events.map((e) => e.id));
  const crew = new Map(communities.map((c) => [c.id, c.name]));
  const byId = new Map(djs.map((d) => [d.id, d]));

  const rows: EventRow[] = events.map((e) => {
    const [dow, dnum] = formatDay(e.date).split(" ");
    return {
      id: e.id,
      date: e.date,
      dow,
      dnum,
      month: formatMonth(monthKey(e.date)),
      name: e.name,
      type: e.type,
      time: formatTimeRange(e.startTime, e.endTime),
      venue: e.venue,
      status: e.status,
      flyerUrl: e.flyer?.url ?? null,
      going: counts[e.id] ?? 0,
      missing: missing(e),
      search: [
        e.name,
        e.venue,
        ...toActs(e.lineup, byId).flatMap((a) => [a.name, ...a.with.map((m) => m.name)]),
        ...e.communityIds.map((id) => crew.get(id) ?? ""),
      ]
        .join(" \n ")
        .toLowerCase(),
    };
  });

  return <EventList rows={rows} past={past} />;
}

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCommunities, getDJs, getEvent, getGoingCounts } from "@/lib/data";
import { formatDay, formatTimeRange, todayISO } from "@/lib/dates";
import { getAdmin } from "@/lib/session";
import { EVENT_STATUS_LABEL, TYPE_LABEL } from "@/lib/types";
import { EventForm } from "../../EventForm";
import { FlyerField } from "../../FlyerField";

export const metadata: Metadata = { title: "Event · Outside admin" };

export default function EventPage({ params, searchParams }: PageProps<"/admin/events/[id]">) {
  return (
    <>
      <Link className="back" href="/admin">
        ← Events
      </Link>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Event params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Event({ params, searchParams }: Pick<PageProps<"/admin/events/[id]">, "params" | "searchParams">) {
  await connection();
  const [{ id }, sp, me] = await Promise.all([params, searchParams, getAdmin()]);
  if (!me) return null;
  const [event, communities, djs, counts] = await Promise.all([getEvent(id), getCommunities(), getDJs(), getGoingCounts([id])]);
  if (!event) return <p className="empty">That event was deleted.</p>;
  const going = counts[id] ?? 0;
  const added = Number(sp.added) || 0;
  const time = formatTimeRange(event.startTime, event.endTime);

  return (
    <>
      <div className="ahead">
        <h1>{event.name}</h1>
      </div>
      <p className={`esub t-${event.type}`}>
        <span className="type">{TYPE_LABEL[event.type]}</span> · {formatDay(event.date, true)}
        {time && <> · {time}</>}
        {event.date < todayISO() && <> · past</>}
        {event.status && <em className={`stag st-${event.status}`}>{EVENT_STATUS_LABEL[event.status]}</em>}
      </p>
      {added > 0 && (
        <p className="notice">
          {added > 1
            ? `Added ${added} dates. This is the first; each repeat has its own page in the list.`
            : "Added. People can see it now."}{" "}
          Add a flyer if you have one.
        </p>
      )}
      <div className="split">
        <section className="card">
          <EventForm key={event.id} event={event} going={going} communities={communities} djs={djs} />
        </section>
        <aside>
          <section className="card flyercard">
            <h2>Flyer</h2>
            <FlyerField eventId={event.id} flyer={event.flyer} />
          </section>
          <section className="card estats">
            <p>
              <b>{going}</b> {going === 1 ? "person has" : "people have"} it marked
            </p>
            <Link className="pill" href={`/e/${event.id}`} target="_blank">
              Open its public page ↗
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}

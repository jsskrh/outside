import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getArtist } from "@/lib/data";
import { formatDay, todayISO } from "@/lib/dates";
import { getAdmin } from "@/lib/session";
import { ARTIST_KIND_LABEL, TYPE_LABEL } from "@/lib/types";
import { ArtistForm } from "../../ArtistForm";

export const metadata: Metadata = { title: "Artist · Outside admin" };

export default function ArtistPage({ params }: PageProps<"/admin/artists/[id]">) {
  return (
    <>
      <Link className="back" href="/admin/artists">
        ← Artists
      </Link>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Artist params={params} />
      </Suspense>
    </>
  );
}

async function Artist({ params }: Pick<PageProps<"/admin/artists/[id]">, "params">) {
  await connection();
  const [{ id }, me] = await Promise.all([params, getAdmin()]);
  if (!me) return null;
  const found = await getArtist(id);
  if (!found) return <p className="empty">That artist was deleted.</p>;
  const { artist, events } = found;
  const today = todayISO();
  const upcoming = events.filter((e) => e.date >= today);
  const past = events.filter((e) => e.date < today).reverse();

  return (
    <>
      <div className="ahead">
        <h1>{artist.name}</h1>
        <span className={`kbadge k-${artist.kind}`}>{ARTIST_KIND_LABEL[artist.kind]}</span>
      </div>
      <section className="card">
        <ArtistForm artist={artist} eventCount={events.length} />
      </section>
      <section className="card">
        <h2>
          On {events.length} {events.length === 1 ? "lineup" : "lineups"}
        </h2>
        {events.length ? (
          <ul className="rows tight">
            {[...upcoming, ...past].map((e) => (
              <li key={e.id} className={`row t-${e.type}`}>
                <Link className="row-main" href={`/admin/events/${e.id}`}>
                  <b>{e.name}</b>
                  <small>
                    {formatDay(e.date, true)} · {TYPE_LABEL[e.type]}
                    {e.date < today && " · past"}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Not on any lineups. Add them by typing their name into an event&rsquo;s lineup.</p>
        )}
      </section>
    </>
  );
}

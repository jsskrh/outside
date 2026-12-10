import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getArtist } from "@/lib/data";
import { formatDay, todayISO } from "@/lib/dates";
import { getAdmin } from "@/lib/session";
import { connector } from "@/lib/lineup";
import { ARTIST_KIND_LABEL, TYPE_LABEL } from "@/lib/types";
import { ArtistForm } from "../../ArtistForm";
import { PhotoField } from "../../PhotoField";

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
  const { artist, events, members, sets, main, aliases } = found;
  const today = todayISO();
  const upcoming = events.filter((e) => e.date >= today);
  const past = events.filter((e) => e.date < today).reverse();

  return (
    <>
      <div className="ahead">
        <h1>{artist.name}</h1>
        <span className={`kbadge k-${artist.kind}`}>{ARTIST_KIND_LABEL[artist.kind]}</span>
      </div>
      {members.length > 1 && (
        <p className="esub plain">
          {connector(members.length)} set:{" "}
          {members.map((m, i) => (
            <span key={m.id}>
              {i > 0 && (i === members.length - 1 ? " and " : ", ")}
              <Link href={`/admin/artists/${m.id}`}>{m.name}</Link>
            </span>
          ))}
        </p>
      )}
      {main && (
        <p className="esub plain">
          Alter ego of <Link href={`/admin/artists/${main.id}`}>{main.name}</Link>
        </p>
      )}
      {aliases.length > 0 && (
        <p className="esub plain">
          {aliases.length === 1 ? "Alter ego" : "Alter egos"}:{" "}
          {aliases.map((x, i) => (
            <span key={x.id}>
              {i > 0 && ", "}
              <Link href={`/admin/artists/${x.id}`}>{x.name}</Link>
            </span>
          ))}
        </p>
      )}
      {sets.length > 0 && (
        <p className="esub plain">
          Also plays back to back as{" "}
          {sets.map((x, i) => (
            <span key={x.id}>
              {i > 0 && ", "}
              <Link href={`/admin/artists/${x.id}`}>{x.name}</Link>
            </span>
          ))}
        </p>
      )}
      <div className="split">
        <section className="card">
          <ArtistForm
            artist={artist}
            memberNames={members.map((m) => m.name)}
            mainName={main?.name ?? ""}
            hasAlterEgos={aliases.length > 0}
            eventCount={events.length}
          />
        </section>
        <aside>
          <section className={`card k-${artist.kind}`}>
            <h2>Photo</h2>
            <PhotoField artistId={artist.id} name={artist.name} photo={artist.photo} />
          </section>
        </aside>
      </div>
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
                    {e.as.id !== artist.id && ` · as ${e.as.name}`}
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

import { AppNav } from "@/components/AppNav";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { Avatar, firstName } from "@/components/Avatar";
import { addMonths, formatDay, formatMonth, formatShort, monthKey, monthName, parseISODate, todayISO } from "@/lib/dates";
import { getRecap, leader, recapPeriods, type Period } from "@/lib/recap";
import { getMe } from "@/lib/session";
import { TYPE_COUNT, type EventType } from "@/lib/types";
import { RecapWent } from "./RecapWent";
import { ShareRecap } from "./ShareRecap";

export const metadata: Metadata = { title: "Your recap · Outside" };

const MONTH_LETTERS = "JFMAMJJASOND";

export default function RecapPage({ searchParams }: PageProps<"/recap">) {
  return (
    <>
      <AppNav current="recap" />
      <main className="page recap">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <Recap searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Recap({ searchParams }: Pick<PageProps<"/recap">, "searchParams">) {
  await connection();
  const [sp, me] = await Promise.all([searchParams, getMe()]);
  if (!me) {
    return (
      <section className="card">
        <h1>Your recap</h1>
        <p className="muted">Sign in to see your nights out, the crews you followed and the artists you caught.</p>
        <form action={signInWithGoogle} className="actions">
          <input type="hidden" name="redirectTo" value="/recap" />
          <button className="pill pri big">Sign in with Google</button>
        </form>
      </section>
    );
  }

  const today = todayISO();
  const { months, years } = await recapPeriods(me, today);
  const y = typeof sp.y === "string" && /^\d{4}$/.test(sp.y) ? sp.y : null;
  const m = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : null;
  const cur = monthKey(today);
  const prev = addMonths(cur, -1);
  const period: Period = y
    ? { kind: "year", key: y }
    : {
        kind: "month",
        key:
          m ?? (Number(today.slice(8, 10)) <= 10 && months.includes(prev) ? prev : months.includes(cur) ? cur : (months[0] ?? cur)),
      };
  const r = await getRecap(me, period, today);
  const title = period.kind === "month" ? monthName(period.key) : period.key;
  const label = period.kind === "month" ? formatMonth(period.key) : period.key;
  const first = firstName(me.name);
  const maxBar = Math.max(1, ...r.busiest.map((b) => b.count));
  const busiest = [...r.busiest].sort((a, b) => b.count - a.count)[0];
  // Only crown a community or artist when they're clearly ahead; "on repeat" needs 2+ sets.
  const topCommunity = leader(r.communities);
  const topDJ = leader(r.djs, 2);
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const more = (shown: number, total: number) => (total > shown ? ` and ${total - shown} more` : "");
  const typeLine = Object.entries(r.types)
    .sort((a, b) => b[1] - a[1])
    .map(([t, n]) => `${n} ${TYPE_COUNT[t as EventType][n === 1 ? 0 : 1]}`)
    .join(" · ");

  return (
    <>
      <nav className="periods" aria-label="Recap period">
        {months.slice(0, 12).map((mk) => (
          <Link key={mk} className={`pill ${period.kind === "month" && period.key === mk ? "on" : ""}`} href={`/recap?m=${mk}`}>
            {monthName(mk).slice(0, 3)} {mk.slice(2, 4)}
          </Link>
        ))}
        {years.map((yk) => (
          <Link key={yk} className={`pill ${period.kind === "year" && period.key === yk ? "on" : ""}`} href={`/recap?y=${yk}`}>
            All of {yk}
          </Link>
        ))}
      </nav>

      <RecapWent events={r.unanswered} />

      {r.nights === 0 ? (
        <section className="rcard r-dark">
          <p className="rlabel">{label}</p>
          <h1 className="rhead">
            Nothing yet<em>.</em>
          </h1>
          <p className="rsub">
            Pick events and mark them <b>Went</b> after the night, and your recap fills itself in.
          </p>
        </section>
      ) : (
        <>
          <section className="rcard r-lime">
            <p className="rlabel">{label}</p>
            <h1 className="rhead">
              {first}&rsquo;s {title}
              <br />
              outside<em>.</em>
            </h1>
            <p className="rbig">{r.nights}</p>
            <p className="rbigl">{r.nights === 1 ? "night out" : "nights out"}</p>
            <p className="rsub">
              {r.events.length} {r.events.length === 1 ? "event" : "events"}
              {typeLine && ` · ${typeLine}`}
            </p>
          </section>

          {r.first && (
            <section className="rcard r-dark rfirst">
              <p className="rlabel">{r.nights === 1 ? "Your night out" : "First night out"}</p>
              <div className="rfirstrow">
                {r.first.flyer && (
                  // eslint-disable-next-line @next/next/no-img-element -- served from our own /img route
                  <img src={r.first.flyer.url} alt="" width={r.first.flyer.width} height={r.first.flyer.height} />
                )}
                <div>
                  <p className="rwhen">{formatDay(r.first.date)}</p>
                  <h2>{r.first.name}</h2>
                  {(r.first.venue || r.first.communities.length > 0) && (
                    <p className="rsub">{r.first.venue || r.first.communities.join(" × ")}</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {r.communities.length > 0 && (
            <section className="rcard r-purple">
              <p className="rlabel">Your people</p>
              <h2 className="rhead">{topCommunity?.name ?? plural(r.communityCount, "community", "communities")}</h2>
              <ul className="rlist">
                {r.communities.map((c) => (
                  <li key={c.name}>
                    {c.name} <span>{c.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {topDJ ? (
            <section className="rcard r-pink">
              <p className="rlabel">On repeat</p>
              <h2 className="rhead">{topDJ.name}</h2>
              <p className="rsub">
                Your most-seen artist · {topDJ.count} sets · {r.sets} sets caught
              </p>
              {r.djs.length > 1 && (
                <p className="rsub">
                  Also caught: {r.djs
                    .slice(1)
                    .map((d) => d.name)
                    .join(" / ")}
                  {more(r.djs.length, r.djCount)}
                </p>
              )}
            </section>
          ) : (
            r.djs.length > 0 && (
              <section className="rcard r-pink">
                <p className="rlabel">Who you caught</p>
                <h2 className="rhead">{r.djCount === 1 ? r.djs[0].name : plural(r.djCount, "artist", "artists")}</h2>
                <p className="rsub">
                  {r.djCount === 1
                    ? plural(r.sets, "set", "sets")
                    : `${r.djs.map((d) => d.name).join(" / ")}${more(r.djs.length, r.djCount)}`}
                </p>
              </section>
            )
          )}

          {r.busiest.length > 1 && busiest && (
            <section className="rcard r-dark">
              <p className="rlabel">{period.kind === "year" ? "Busiest month" : "Busiest week"}</p>
              <h2 className="rhead">
                {period.kind === "year"
                  ? monthName(busiest.label)
                  : `${formatShort(parseISODate(busiest.label))} week`}
              </h2>
              <p className="rsub">
                {busiest.count} {busiest.count === 1 ? "event" : "events"}
              </p>
              <div className="rbars" aria-hidden>
                {r.busiest.map((b) => (
                  <div key={b.label} className="rbar">
                    <i style={{ height: `${(b.count / maxBar) * 100}%` }} className={b === busiest ? "top" : ""} />
                    <span>
                      {period.kind === "year"
                        ? MONTH_LETTERS[Number(b.label.slice(5, 7)) - 1]
                        : formatShort(parseISODate(b.label)).split(" ")[0]}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {r.friends.length > 0 && (
            <section className="rcard r-dark">
              <p className="rlabel">Went with</p>
              <ul className="rfriends">
                {r.friends.map((f) => (
                  <li key={f.id}>
                    <Avatar person={f} size="lg" />
                    <span className="nm">{f.name}</span>
                    <span>
                      {f.count} {f.count === 1 ? "night" : "nights"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="actions rshare">
            <ShareRecap
              data={{
                title,
                label: label.toUpperCase(),
                nights: r.nights,
                events: r.events.length,
                communities: r.communityCount,
                people: topCommunity ? topCommunity.name : r.communities.slice(0, 3).map((c) => c.name).join(", "),
                topDJ,
                djs: r.djs.slice(0, 3).map((d) => d.name),
                sets: r.sets,
                friends: r.friends.map((f) => firstName(f.name)),
              }}
            />
          </div>

          <section className="card">
            <h2>Everything you went to</h2>
            <ul className="people">
              {r.events.map((e) => (
                <li key={e.id}>
                  <span className="nm">
                    <Link href={`/e/${e.id}`}>{e.name}</Link>
                    <small>
                      {formatDay(e.date)}
                      {e.communities.length > 0 && ` · ${e.communities.join(" × ")}`}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}

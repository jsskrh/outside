import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { AppNav } from "@/components/AppNav";
import { Avatar } from "@/components/Avatar";
import { Glyph, TypeIcon } from "@/components/icons";
import { ShareCardButton, ShareEvent } from "@/components/ShareEvent";
import { Lineup } from "@/components/Lineup";
import { SignInNote } from "@/components/SignInNote";
import { getEventDetails, getFriendsGoing, type EventDetails } from "@/lib/data";
import { formatDay, formatTimeRange, todayISO } from "@/lib/dates";
import { instagramHandle, safeUrl } from "@/lib/links";
import { getMe } from "@/lib/session";
import { TYPE_LABEL } from "@/lib/types";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** "Fri 11 Dec · 10pm – 6am · Next Thought Studios" */
function when(e: EventDetails) {
  return [formatDay(e.date, e.date.slice(0, 4) !== todayISO().slice(0, 4)), formatTimeRange(e.startTime, e.endTime), e.venue]
    .filter(Boolean)
    .join(" · ");
}

/** The link preview (WhatsApp, iMessage, X): flyer, name, date, time, venue
 *  and who runs it. */
export async function generateMetadata({ params }: PageProps<"/e/[id]">): Promise<Metadata> {
  await connection(); // read from the database at request time, not while prerendering
  const e = await getEventDetails((await params).id);
  if (!e) return { title: "Event not found · Outside" };
  const status = e.status === "cancelled" ? "Cancelled. " : e.status === "postponed" ? "Postponed. " : "";
  const by = e.communities.length ? ` · ${TYPE_LABEL[e.type]} by ${e.communities.map((c) => c.name).join(" × ")}` : "";
  const lineup = e.djs.length ? ` · ${e.djs.slice(0, 4).map((d) => d.name).join(", ")}${e.djs.length > 4 ? " and more" : ""}` : "";
  const description = `${status}${when(e)}${by}${lineup}. See who's going on Outside.`;
  const image = e.flyer
    ? { url: e.flyer.url, width: e.flyer.width, height: e.flyer.height, alt: `Flyer for ${e.name}` }
    : { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Outside" };
  return {
    title: `${e.name} · Outside`,
    description,
    openGraph: { title: e.name, description, siteName: "Outside", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title: e.name, description },
  };
}

export default function EventPage({ params }: PageProps<"/e/[id]">) {
  return (
    <>
      <AppNav />
      <main className="page eventpage">
        <Link className="iconbtn" href="/discover" aria-label="Back to Discover">
          <Glyph name="prev" width={2.4} />
        </Link>
        <Suspense fallback={<EventSkeleton />}>
          <Event params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Event({ params }: Pick<PageProps<"/e/[id]">, "params">) {
  await connection();
  const [{ id }, me] = await Promise.all([params, getMe()]);
  const e = await getEventDetails(id);
  if (!e) {
    return (
      <section className="center">
        <h1>Not on Outside anymore</h1>
        <div className="actions">
          <Link className="pill pri big" href="/discover">
            Back to Discover
          </Link>
        </div>
      </section>
    );
  }
  const friends = me ? await getFriendsGoing(me, e.id) : [];
  const ticket = safeUrl(e.ticketUrl);
  const insta = safeUrl(e.instagramUrl);
  const open = `/discover?e=${e.id}`;

  const info = (
    <>
        <Lineup artists={e.djs} />

        {e.communities.length > 0 && (
          <section className="dsec">
            <h5>Run by</h5>
            <ul className="dlist">
              {e.communities.map((c) => {
                const ig = safeUrl(c.instagramUrl);
                return (
                  <li key={c.id}>
                    <span className="nm">{c.name}</span>
                    {ig && (
                      <a className="pill" href={ig} {...ext}>
                        {instagramHandle(ig) ?? "Instagram"} ↗
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
    </>
  );

  return (
    <article>
      {e.flyer && (
        <a className="eflyer" href={e.flyer.url} {...ext}>
          {/* eslint-disable-next-line @next/next/no-img-element -- served from our own /img route */}
          <img src={e.flyer.url} alt={`Flyer for ${e.name}`} width={e.flyer.width} height={e.flyer.height} />
        </a>
      )}
      <p className={`kindchip t-${e.type}`}>
        <TypeIcon type={e.type} size={14} /> {TYPE_LABEL[e.type]}
      </p>
      <h1>{e.name}</h1>
      <ul className="facts">
        <li>
          <Glyph name="calendar" />
          <span>
            {formatDay(e.date, e.date.slice(0, 4) !== todayISO().slice(0, 4))}
            {e.startTime && <small>{formatTimeRange(e.startTime, e.endTime)}</small>}
          </span>
        </li>
        {e.venue && (
          <li>
            <Glyph name="pin" />
            <span>{e.venue}</span>
          </li>
        )}
      </ul>
      {e.status && (
        <p className={`dstatus st-${e.status}`}>
          {e.status === "cancelled"
            ? "Cancelled. This one isn’t happening."
            : "Postponed. The new date hasn’t been announced yet."}
        </p>
      )}

      {(ticket || insta) && (
        <div className="actions">
          {ticket && (
            <a className="pill pri big" href={ticket} {...ext}>
              Get tickets ↗
            </a>
          )}
          {insta && (
            <a className="pill big" href={insta} {...ext}>
              {instagramHandle(insta) ?? "Instagram"} ↗
            </a>
          )}
        </div>
      )}

      {friends.length > 0 ? (
        // Radios, so the tabs work without any script.
        <div className="etabs">
          <input type="radio" name="etab" id="tab-going" defaultChecked />
          <label htmlFor="tab-going">{e.date < todayISO() ? "Went" : "Going"} · {friends.length}</label>
          <input type="radio" name="etab" id="tab-info" />
          <label htmlFor="tab-info">Info</label>
          <ul className="dlist pane-going">
            {friends.map((f) => (
              <li key={f.id}>
                <Avatar person={f} size="lg" />
                <span className="nm">{f.name}</span>
                <span className={`st ${f.status}`}>{f.status === "ticket" ? "Got ticket" : "Want to go"}</span>
              </li>
            ))}
          </ul>
          <div className="pane-info">
            {info}
          </div>
        </div>
      ) : (
        info
      )}

      <div className="actions" style={{ marginTop: 22 }}>
        <Link className="pill pri big" href={open}>
          {me ? "Open in my calendar" : "See it in the calendar"}
        </Link>
        <ShareEvent eventId={e.id} title={e.name} text={`${e.name} · ${formatDay(e.date)}`} className="pill big" />
        <ShareCardButton eventId={e.id} className="pill big" />
      </div>

      {!me && (
        <section className="card">
          <p className="muted" style={{ marginTop: 0 }}>
            Sign in to save this to your plans and see which of your friends are going.
          </p>
          <form action={signInWithGoogle} className="actions">
            <input type="hidden" name="redirectTo" value={open} />
            <button className="pill pri big">Sign in with Google</button>
          </form>
          <p className="muted fine">
            <SignInNote />
          </p>
        </section>
      )}
    </article>
  );
}

function EventSkeleton() {
  return (
    <div className="skel" aria-busy="true" aria-label="Loading">
      <i style={{ height: 260 }} />
      <i style={{ height: 34, width: "70%" }} />
      <i style={{ height: 20, width: "45%" }} />
      <i style={{ height: 48 }} />
    </div>
  );
}

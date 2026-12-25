import { AppNav } from "@/components/AppNav";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  createCalendarLink,
  createShareLink,
  deleteAccount,
  resetCalendarLink,
  stopCalendarLink,
  removeViewer,
  resetShareLink,
  shareBack,
  signInWithGoogle,
  signOutAction,
  stopViewing,
  unfollowCommunity,
} from "@/app/actions";
import { Avatar, firstName } from "@/components/Avatar";
import { ConfirmButton } from "@/components/ConfirmButton";
import { SignInNote } from "@/components/SignInNote";
import { getConnections, getFollowedCommunities, toPerson } from "@/lib/data";
import { safeUrl, instagramHandle } from "@/lib/links";
import { getMe } from "@/lib/session";
import { CalendarSync } from "./CalendarSync";
import { ShareLink } from "./ShareLink";

export const metadata: Metadata = { title: "Friends · Outside" };

export default function FriendsPage() {
  return (
    <>
      <AppNav current="friends" />
      <main className="page">
        <h1>Friends</h1>
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <Friends />
        </Suspense>
      </main>
    </>
  );
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function Friends() {
  await connection();
  const meDoc = await getMe();
  if (!meDoc) {
    return (
      <section className="card">
        <h2>Sign in first</h2>
        <p className="muted">
          Sign in to share your calendar and see your friends&rsquo; plans.
        </p>
        <form action={signInWithGoogle} className="actions">
          <input type="hidden" name="redirectTo" value="/friends" />
          <button className="pill pri big">Sign in with Google</button>
        </form>
        <p className="muted fine">
          <SignInNote />
        </p>
      </section>
    );
  }

  const me = toPerson(meDoc);
  const [{ viewers, canSee }, base, following] = await Promise.all([
    getConnections(meDoc),
    origin(),
    getFollowedCommunities(meDoc),
  ]);
  const link = meDoc.shareToken ? `${base}/s/${meDoc.shareToken}` : null;
  const feedUrl = meDoc.calendarToken ? `${base}/cal/${meDoc.calendarToken}.ics` : null;

  return (
    <>
      <section className="card">
        <h2>Share your calendar</h2>
        <p className="muted">
          Nobody can see your picks until you send them your link. Anyone who opens it and signs in can see your
          calendar.
        </p>
        {link ? (
          <>
            <ShareLink url={link} name={firstName(me.name)} />
            <form action={resetShareLink} className="actions">
              <ConfirmButton
                className="pill ghost"
                message="Reset your link? The old link will stop working for anyone who hasn't opened it yet. People who can already see your calendar keep access."
              >
                Reset link
              </ConfirmButton>
            </form>
          </>
        ) : (
          <form action={createShareLink} className="actions">
            <button className="pill pri big">Create my share link</button>
          </form>
        )}
      </section>

      <section className="card">
        <h2>Who can see your calendar</h2>
        {viewers.length ? (
          <>
            <ul className="people">
              {viewers.map((v) => (
                <li key={v.id}>
                  <Avatar person={v} size="lg" />
                  <span className="nm">{v.name}</span>
                  <form action={removeViewer}>
                    <input type="hidden" name="userId" value={v.id} />
                    <ConfirmButton className="pill ghost bad" message={`Stop sharing your calendar with ${v.name}?`}>
                      Remove
                    </ConfirmButton>
                  </form>
                </li>
              ))}
            </ul>
            <p className="muted">
              {link
                ? "Someone you remove can get back in with your current link. Reset the link to stop that."
                : "Someone you remove can only get back in if you send them a new link."}
            </p>
          </>
        ) : (
          <p className="muted">No one yet.</p>
        )}
      </section>

      <section className="card">
        <h2>Calendars you can see</h2>
        {canSee.length ? (
          <ul className="people">
            {canSee.map((p) => (
              <li key={p.id}>
                <Avatar person={p} size="lg" />
                <span className="nm">
                  {p.name}
                  <small>{p.sharesBack ? "Can see yours too" : "Can't see yours"}</small>
                </span>
                <Link className="pill" href={`/discover?view=${p.id}`}>
                  View
                </Link>
                {!p.sharesBack && (
                  <form action={shareBack}>
                    <input type="hidden" name="userId" value={p.id} />
                    <input type="hidden" name="back" value="/friends" />
                    <button className="pill">Share mine back</button>
                  </form>
                )}
                <form action={stopViewing}>
                  <input type="hidden" name="userId" value={p.id} />
                  <ConfirmButton
                    className="pill ghost"
                    message={`Hide ${p.name}'s calendar? You'll need their link again to see it.`}
                  >
                    Hide
                  </ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">When a friend sends you their link and you open it, they&rsquo;ll show up here.</p>
        )}
      </section>

      <section className="card">
        <h2>Communities you follow</h2>
        {following.length ? (
          <ul className="people">
            {following.map((c) => {
              const ig = safeUrl(c.instagramUrl);
              return (
                <li key={c.id}>
                  <span className="nm">
                    {c.name}
                    {ig && (
                      <small>
                        <a href={ig} target="_blank" rel="noopener noreferrer">
                          {instagramHandle(ig) ?? "Instagram"}
                        </a>
                      </small>
                    )}
                  </span>
                  <form action={unfollowCommunity}>
                    <input type="hidden" name="communityId" value={c.id} />
                    <button className="pill ghost">Unfollow</button>
                  </form>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">
            None yet. Tap ⓘ on an event and <b>Follow</b> the crews behind it to see their events at a glance, with new
            ones marked.
          </p>
        )}
      </section>

      <section className="card" id="sync">
        <h2>Add to your calendar</h2>
        <p className="muted">
          Your picks show up in your phone&rsquo;s calendar with their times and venues, and stay up to date as you
          change them. Events you&rsquo;ve got a ticket for show as busy. Apple Calendar checks for changes about
          every hour; Google can take up to a day.
        </p>
        {feedUrl ? (
          <>
            <CalendarSync feedUrl={feedUrl} />
            <p className="muted fine">
              Anyone with this link can see your picks, so don&rsquo;t post it anywhere.
            </p>
            <div className="actions">
              <form action={resetCalendarLink}>
                <ConfirmButton
                  className="pill ghost"
                  message="Get a new calendar link? Calendars using the old one stop updating, so you'll need to add it again."
                >
                  Reset link
                </ConfirmButton>
              </form>
              <form action={stopCalendarLink}>
                <ConfirmButton
                  className="pill ghost bad"
                  message="Turn off calendar sync? Calendars using this link stop updating. Remove the calendar from your phone too."
                >
                  Turn off
                </ConfirmButton>
              </form>
            </div>
          </>
        ) : (
          <form action={createCalendarLink} className="actions">
            <button className="pill pri big">Turn on calendar sync</button>
          </form>
        )}
      </section>

      <section className="card">
        <h2>Your data</h2>
        <p className="muted">
          Outside keeps your name, email, photo, picks, who you share with and any events you suggest. See the{" "}
          <Link href="/privacy">privacy policy</Link> for who can see what, and the <Link href="/terms">terms</Link>.
        </p>
        <form action={deleteAccount} className="actions">
          <ConfirmButton
            className="pill ghost bad"
            message="Delete your account? This removes all your picks, your share link and everyone you share with. It can't be undone."
          >
            Delete my account
          </ConfirmButton>
        </form>
      </section>

      <form action={signOutAction} className="signedin">
        <Avatar person={me} />
        <span>
          Signed in as <b>{me.name}</b>
        </span>
        <button className="pill ghost">Sign out</button>
      </form>
    </>
  );
}

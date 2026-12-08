import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { getCommunities, getEvents } from "@/lib/data";
import { formatDay, formatMonth, monthKey, todayISO, windowStart } from "@/lib/dates";
import { getMe, isAdmin } from "@/lib/session";
import { CommunityEventsForm } from "../../CommunityEventsForm";
import { CommunityForm } from "../../CommunityForm";

export const metadata: Metadata = { title: "Community · Outside" };

export default function CommunityPage({ params }: PageProps<"/admin/communities/[id]">) {
  return (
    <main className="page wide">
      <Link className="back" href="/admin/communities">
        ← All communities
      </Link>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Community params={params} />
      </Suspense>
    </main>
  );
}

async function Community({ params }: Pick<PageProps<"/admin/communities/[id]">, "params">) {
  await connection();
  const [{ id }, me] = await Promise.all([params, getMe()]);
  if (!me) {
    return (
      <form action={signInWithGoogle} className="actions">
        <input type="hidden" name="redirectTo" value={`/admin/communities/${id}`} />
        <button className="pill pri big">Sign in with Google</button>
      </form>
    );
  }
  if (!(await isAdmin(me))) return <p className="muted">Only admins can edit communities.</p>;

  const today = todayISO();
  const [all, events] = await Promise.all([getCommunities(), getEvents(windowStart(today))]);
  const community = all.find((c) => c.id === id);
  if (!community) {
    return (
      <>
        <h1>Not found</h1>
        <p className="muted">That community was deleted.</p>
      </>
    );
  }
  const hasChildren = all.some((c) => c.parentId === community.id);
  const count = events.filter((e) => e.communityIds.includes(community.id)).length;

  return (
    <>
      <h1>{community.name}</h1>
      <section className="card">
        <CommunityForm
          community={community}
          all={all}
          eventCount={count}
          hasChildren={hasChildren}
          showPickLink={false}
        />
      </section>
      <h2 className="mhead" style={{ marginTop: 26 }}>
        Events
      </h2>
      <p className="muted">
        Tick every event {community.name} runs or curates, then save. Shows events from the start of last month on.
      </p>
      <CommunityEventsForm
        communityId={community.id}
        events={events.map((e) => ({
          id: e.id,
          name: e.name,
          day: formatDay(e.date),
          month: formatMonth(monthKey(e.date)),
          past: e.date < today,
          checked: e.communityIds.includes(community.id),
        }))}
      />
    </>
  );
}

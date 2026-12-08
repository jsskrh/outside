import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { getCommunities, getCommunityEventCounts } from "@/lib/data";
import { getMe, isAdmin } from "@/lib/session";
import { CommunityForm } from "../CommunityForm";

export const metadata: Metadata = { title: "Communities · Outside" };

export default function CommunitiesPage() {
  return (
    <main className="page wide">
      <Link className="back" href="/admin">
        ← Back to events
      </Link>
      <h1>Communities</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Communities />
      </Suspense>
    </main>
  );
}

async function Communities() {
  await connection();
  const me = await getMe();
  if (!me) {
    return (
      <form action={signInWithGoogle} className="actions">
        <input type="hidden" name="redirectTo" value="/admin/communities" />
        <button className="pill pri big">Sign in with Google</button>
      </form>
    );
  }
  if (!(await isAdmin(me))) return <p className="muted">Only admins can edit communities.</p>;

  const [all, counts] = await Promise.all([getCommunities(), getCommunityEventCounts()]);
  const parentIds = new Set(all.map((c) => c.parentId).filter(Boolean));
  // Top-level communities, each followed by the ones under it.
  const ordered = all
    .filter((c) => !c.parentId)
    .flatMap((top) => [top, ...all.filter((c) => c.parentId === top.id)]);

  return (
    <>
      <p className="muted">
        The crews, brands and collectives behind events. Tick them on an event to show who runs it. A community can be
        part of a bigger one, like a crew under the collective that runs it.
      </p>
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>Add a community</h2>
        <CommunityForm all={all} />
      </section>
      {ordered.map((c) => (
        <div className={`card ${c.parentId ? "sub" : ""}`} key={c.id}>
          <CommunityForm community={c} all={all} eventCount={counts[c.id] ?? 0} hasChildren={parentIds.has(c.id)} />
        </div>
      ))}
    </>
  );
}

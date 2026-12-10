import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { getDJEventCounts, getDJs } from "@/lib/data";
import { getMe, isAdmin } from "@/lib/session";
import { DJForm } from "../DJForm";

export const metadata: Metadata = { title: "Artists · Outside" };

export default function DJsPage() {
  return (
    <main className="page wide">
      <Link className="back" href="/admin">
        ← Back to events
      </Link>
      <h1>Artists</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Artists />
      </Suspense>
    </main>
  );
}

async function Artists() {
  await connection();
  const me = await getMe();
  if (!me) {
    return (
      <form action={signInWithGoogle} className="actions">
        <input type="hidden" name="redirectTo" value="/admin/artists" />
        <button className="pill pri big">Sign in with Google</button>
      </form>
    );
  }
  if (!(await isAdmin(me))) return <p className="muted">Only admins can edit artists.</p>;
  const [djs, counts] = await Promise.all([getDJs(), getDJEventCounts()]);

  return (
    <>
      <p className="muted">
        Artists (DJs, singers, anyone on a lineup) show in event lineups. Typing a new name into an event&rsquo;s lineup adds them here automatically, so this
        page is mostly for adding Instagram links and fixing names.
      </p>
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>Add an artist</h2>
        <DJForm />
      </section>
      {djs.map((d) => (
        <div className="card" key={d.id}>
          <DJForm dj={d} eventCount={counts[d.id] ?? 0} />
        </div>
      ))}
      {!djs.length && <p className="empty">No artists yet.</p>}
    </>
  );
}

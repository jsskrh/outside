import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { getSuggestions } from "@/lib/data";
import { formatAgo, formatDay } from "@/lib/dates";
import { getMe, isAdmin } from "@/lib/session";
import { SuggestionReview } from "../SuggestionReview";

export const metadata: Metadata = { title: "Suggestions · Outside" };

export default function SuggestionsPage() {
  return (
    <main className="page wide">
      <Link className="back" href="/admin">
        ← Back to events
      </Link>
      <h1>Suggestions</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Suggestions />
      </Suspense>
    </main>
  );
}

async function Suggestions() {
  await connection();
  const me = await getMe();
  if (!me) {
    return (
      <form action={signInWithGoogle} className="actions">
        <input type="hidden" name="redirectTo" value="/admin/suggestions" />
        <button className="pill pri big">Sign in with Google</button>
      </form>
    );
  }
  if (!(await isAdmin(me))) return <p className="muted">Only admins can see suggestions.</p>;

  const [pending, handled] = await Promise.all([getSuggestions("pending"), getSuggestions("handled", 15)]);

  return (
    <>
      <p className="muted">
        Events members sent in. Fix anything that&rsquo;s off, then add it to the calendar. You can add the time,
        venue and communities afterwards on Edit events.
      </p>
      {pending.length ? (
        pending.map((s) => (
          <section className="card" key={s.id}>
            <SuggestionReview s={s} />
          </section>
        ))
      ) : (
        <p className="empty">Nothing waiting.</p>
      )}
      {handled.length > 0 && (
        <section className="card">
          <h2>Recently handled</h2>
          <ul className="people">
            {handled.map((s) => (
              <li key={s.id}>
                <span className="nm">
                  {s.name}
                  <small>
                    {formatDay(s.date, true)} · from {s.by} · {s.status === "added" ? "added" : "dismissed"}{" "}
                    {formatAgo(s.handled ?? s.created)}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { SignInNote } from "@/components/SignInNote";
import { getMySuggestions } from "@/lib/data";
import { formatDay } from "@/lib/dates";
import { getMe } from "@/lib/session";
import { SuggestForm } from "./SuggestForm";

export const metadata: Metadata = { title: "Suggest an event · Outside" };

const STATUS_TEXT = { pending: "Waiting for an admin", added: "Added to the calendar", dismissed: "Not added" } as const;

export default function SuggestPage() {
  return (
    <main className="page">
      <Link className="back" href="/">
        ← Back to calendar
      </Link>
      <h1>Suggest an event</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Suggest />
      </Suspense>
    </main>
  );
}

async function Suggest() {
  await connection();
  const me = await getMe();
  if (!me) {
    return (
      <section className="card">
        <p className="muted">Sign in to suggest a rave, party or festival that&rsquo;s missing from the calendar.</p>
        <form action={signInWithGoogle} className="actions">
          <input type="hidden" name="redirectTo" value="/suggest" />
          <button className="pill pri big">Sign in with Google</button>
        </form>
        <p className="muted fine">
          <SignInNote />
        </p>
      </section>
    );
  }
  const mine = await getMySuggestions(me._id);

  return (
    <>
      <p className="muted">
        Know something that&rsquo;s missing? Send it in and an admin will check it and add it to the calendar.
      </p>
      <section className="card">
        <SuggestForm />
      </section>
      {mine.length > 0 && (
        <section className="card">
          <h2>Your suggestions</h2>
          <ul className="people">
            {mine.map((s) => (
              <li key={s.id}>
                <span className="nm">
                  {s.name}
                  <small>
                    {formatDay(s.date, true)} · {STATUS_TEXT[s.status]}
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

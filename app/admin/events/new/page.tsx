import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCommunities, getDJs } from "@/lib/data";
import { getAdmin } from "@/lib/session";
import { EventForm } from "../../EventForm";

export const metadata: Metadata = { title: "New event · Outside admin" };

export default function NewEventPage() {
  return (
    <>
      <Link className="back" href="/admin">
        ← Events
      </Link>
      <h1>New event</h1>
      <p className="muted">It shows up for everyone as soon as you add it. The flyer goes on the next page.</p>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <NewEvent />
      </Suspense>
    </>
  );
}

async function NewEvent() {
  await connection();
  if (!(await getAdmin())) return null;
  const [communities, djs] = await Promise.all([getCommunities(), getDJs()]);
  return (
    <section className="card">
      <EventForm communities={communities} djs={djs} />
    </section>
  );
}

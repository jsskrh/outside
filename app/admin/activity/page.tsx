import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getActivity } from "@/lib/data";
import { TIME_ZONE } from "@/lib/dates";
import { getMe, isAdmin, isOwner } from "@/lib/session";

export const metadata: Metadata = { title: "Activity · Outside" };

const AREA_LABEL: Record<string, string> = {
  events: "Event",
  communities: "Community",
  djs: "Artist",
  suggestions: "Suggestion",
  people: "People",
};

const dayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true });

export default function ActivityPage() {
  return (
    <>
      <h1>Activity</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Activity />
      </Suspense>
    </>
  );
}

async function Activity() {
  await connection();
  const me = await getMe();
  if (!me) return null;
  if (!(await isAdmin(me))) return null;

  const owner = isOwner(me);
  const entries = await getActivity(owner);
  const days = new Map<string, typeof entries>();
  for (const e of entries) {
    const day = dayFmt.format(new Date(e.at));
    days.set(day, [...(days.get(day) ?? []), e]);
  }

  return (
    <>
      <p className="muted">
        Every change admins make, newest first, kept for six months.
        {owner ? " Changes to people (admins, members, blocks) are only shown to owners." : ""}
      </p>
      {!entries.length && <p className="empty">Nothing yet.</p>}
      {[...days].map(([day, list]) => (
        <section key={day} className="activity">
          <h2 className="mhead">{day}</h2>
          <ul>
            {list.map((e) => (
              <li key={e.id}>
                <span className="when">{timeFmt.format(new Date(e.at))}</span>
                <span className={`area a-${e.area}`}>{AREA_LABEL[e.area] ?? e.area}</span>
                <span className="what">
                  <b>{e.who}</b> {e.text}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

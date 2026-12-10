import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCommunities, getCommunityEventCounts } from "@/lib/data";
import { instagramHandle } from "@/lib/links";
import { getAdmin } from "@/lib/session";
import { CommunityForm } from "../CommunityForm";

export const metadata: Metadata = { title: "Communities · Outside admin" };

export default function CommunitiesPage() {
  return (
    <>
      <h1>Communities</h1>
      <p className="muted">
        The crews, brands and collectives behind events. A community can be part of a bigger one, like a crew under
        the collective that runs it. Open one to edit it or pick its events.
      </p>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Communities />
      </Suspense>
    </>
  );
}

async function Communities() {
  await connection();
  if (!(await getAdmin())) return null;

  const [all, counts] = await Promise.all([getCommunities(), getCommunityEventCounts()]);
  // Top-level communities, each followed by the ones under it.
  const ordered = all
    .filter((c) => !c.parentId)
    .flatMap((top) => [top, ...all.filter((c) => c.parentId === top.id)]);

  return (
    <>
      <details className="card addbox">
        <summary>
          <span className="pill pri">+ Add a community</span>
        </summary>
        <CommunityForm all={all} />
      </details>
      <ul className="rows">
        {ordered.map((c) => {
          const n = counts[c.id] ?? 0;
          const handle = c.instagramUrl ? (instagramHandle(c.instagramUrl) ?? "Instagram") : null;
          return (
            <li key={c.id} className={`row ${c.parentId ? "child" : ""}`}>
              <Link className="row-main" href={`/admin/communities/${c.id}`}>
                <b>{c.name}</b>
                <small>
                  {handle ?? <span className="miss">No Instagram</span>} · {n} {n === 1 ? "event" : "events"}
                </small>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDJEventCounts, getDJs } from "@/lib/data";
import { getAdmin } from "@/lib/session";
import { ArtistForm } from "../ArtistForm";
import { ArtistList } from "./ArtistList";

export const metadata: Metadata = { title: "Artists · Outside admin" };

export default function ArtistsPage() {
  return (
    <>
      <h1>Artists</h1>
      <p className="muted">
        Everyone on a lineup: DJs, live acts (singers, rappers, bands), comedians and hosts. A new name typed into a
        lineup is added here on its own, as a comedian on comedy shows and a DJ everywhere else, so check new ones.
      </p>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Artists />
      </Suspense>
    </>
  );
}

async function Artists() {
  await connection();
  if (!(await getAdmin())) return null;
  const [artists, counts] = await Promise.all([getDJs(), getDJEventCounts()]);

  return (
    <>
      <details className="card addbox">
        <summary>
          <span className="pill pri">+ Add an artist</span>
        </summary>
        <ArtistForm />
      </details>
      <ArtistList artists={artists} counts={counts} />
    </>
  );
}

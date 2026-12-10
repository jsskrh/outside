"use client";

import Link from "next/link";
import { startTransition, useState } from "react";
import { setArtistKind } from "@/app/actions";
import { instagramHandle } from "@/lib/links";
import { ARTIST_KIND_LABEL, ARTIST_KIND_PLURAL, ARTIST_KINDS, type ArtistKind, type DJ } from "@/lib/types";

type Filter = ArtistKind | "all" | "noig";

/** Every artist, filterable by kind, with what they do changeable right in
 *  the list. Everything else is on each artist's own page. */
export function ArtistList({ artists, counts }: { artists: DJ[]; counts: Record<string, number> }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  // Kinds changed here, ahead of the server.
  const [kinds, setKinds] = useState<Record<string, ArtistKind>>({});
  const [error, setError] = useState("");
  const kindOf = (a: DJ) => kinds[a.id] ?? a.kind;

  const changeKind = (a: DJ, kind: ArtistKind) => {
    const was = kindOf(a);
    setKinds((k) => ({ ...k, [a.id]: kind }));
    setError("");
    startTransition(async () => {
      const r = await setArtistKind(a.id, kind);
      if (r && !r.ok) {
        setKinds((k) => ({ ...k, [a.id]: was }));
        setError(r.error);
      }
    });
  };

  const q = query.trim().toLowerCase();
  const shown = artists.filter(
    (a) =>
      (filter === "all" || (filter === "noig" ? !a.instagramUrl : kindOf(a) === filter)) &&
      (!q || a.name.toLowerCase().includes(q)),
  );
  const count = (f: Filter) =>
    f === "all" ? artists.length : f === "noig" ? artists.filter((a) => !a.instagramUrl).length : artists.filter((a) => kindOf(a) === f).length;
  const tab = (f: Filter, label: string) => (
    <button
      key={f}
      type="button"
      className={`pill ${filter === f ? "on" : ""}`}
      onClick={() => setFilter(f)}
      aria-pressed={filter === f}
    >
      {f !== "all" && f !== "noig" && <i className={`kdot k-${f}`} aria-hidden />}
      {label} <small>{count(f)}</small>
    </button>
  );

  return (
    <>
      <div className="listtools">
        <input
          type="search"
          className="lsearch"
          placeholder="Search artists"
          aria-label="Search artists"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="ltabs" role="group" aria-label="Show">
          {tab("all", "All")}
          {ARTIST_KINDS.map((k) => tab(k, ARTIST_KIND_PLURAL[k]))}
          {tab("noig", "No Instagram")}
        </div>
      </div>
      {error && <p className="err">{error}</p>}
      {shown.length ? (
        <ul className="rows">
          {shown.map((a) => {
            const kind = kindOf(a);
            const n = counts[a.id] ?? 0;
            const handle = a.instagramUrl ? (instagramHandle(a.instagramUrl) ?? "Instagram") : null;
            return (
              <li key={a.id} className="row">
                <Link className="row-main" href={`/admin/artists/${a.id}`}>
                  <b>{a.name}</b>
                  <small>
                    {handle ?? <span className="miss">No Instagram</span>} · {n} {n === 1 ? "event" : "events"}
                  </small>
                </Link>
                <select
                  className={`kind k-${kind}`}
                  value={kind}
                  onChange={(e) => changeKind(a, e.target.value as ArtistKind)}
                  aria-label={`What ${a.name} does`}
                >
                  {ARTIST_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {ARTIST_KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">{q ? `No artists match “${query.trim()}”.` : "No artists here yet."}</p>
      )}
    </>
  );
}

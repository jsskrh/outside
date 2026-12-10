"use client";

import Link from "next/link";
import { startTransition, useState } from "react";
import { setArtistKind } from "@/app/actions";
import { actName, connector, hasNickname } from "@/lib/lineup";
import { instagramHandle } from "@/lib/links";
import { ARTIST_KIND_LABEL, ARTIST_KIND_PLURAL, ARTIST_KINDS, type ArtistKind, type DJ } from "@/lib/types";
import { initials } from "../PhotoField";

type Filter = ArtistKind | "all" | "sets" | "nophoto" | "noig";

const EXTRA: [Filter, string][] = [
  ["sets", "b2b & b3b"],
  ["nophoto", "No photo"],
  ["noig", "No Instagram"],
];

/** Every artist as a grid of photos, filterable by kind, with what they do
 *  changeable right on the card. Everything else is on each artist's page. */
export function ArtistList({ artists, counts }: { artists: DJ[]; counts: Record<string, number> }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  // Kinds changed here, ahead of the server.
  const [kinds, setKinds] = useState<Record<string, ArtistKind>>({});
  const [error, setError] = useState("");
  const byId = new Map(artists.map((a) => [a.id, a]));
  const kindOf = (a: DJ) => kinds[a.id] ?? a.kind;
  const membersOf = (a: DJ) => a.members.map((m) => byId.get(m)).filter((m): m is DJ => !!m);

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

  const matches = (a: DJ, f: Filter) =>
    f === "all" ||
    (f === "sets" ? a.members.length > 1 : f === "nophoto" ? !a.photo : f === "noig" ? !a.instagramUrl : kindOf(a) === f);
  const q = query.trim().toLowerCase();
  const shown = artists.filter(
    (a) =>
      matches(a, filter) &&
      (!q || [a.name, ...membersOf(a).map((m) => m.name)].some((n) => n.toLowerCase().includes(q))),
  );
  const tab = (f: Filter, label: string) => (
    <button
      key={f}
      type="button"
      className={`pill ${filter === f ? "on" : ""}`}
      onClick={() => setFilter(f)}
      aria-pressed={filter === f}
    >
      {(ARTIST_KINDS as readonly string[]).includes(f) && <i className={`kdot k-${f}`} aria-hidden />}
      {label} <small>{artists.filter((a) => matches(a, f)).length}</small>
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
          {EXTRA.map(([f, label]) => tab(f, label))}
        </div>
      </div>
      {error && <p className="err">{error}</p>}
      {shown.length ? (
        <ul className="agrid">
          {shown.map((a) => {
            const kind = kindOf(a);
            const n = counts[a.id] ?? 0;
            const members = membersOf(a);
            const isSet = members.length > 1;
            const handle = a.instagramUrl ? (instagramHandle(a.instagramUrl) ?? "Instagram") : null;
            return (
              <li key={a.id} className={`acard k-${kind}`}>
                <Link className="acard-main" href={`/admin/artists/${a.id}`}>
                  <Photo artist={a} members={members} />
                  <b>{a.name}</b>
                  <small>
                    {isSet
                      ? hasNickname(a.name, members.map((m) => m.name))
                        ? actName(members.map((m) => m.name))
                        : `${connector(members.length)} set`
                      : a.aliasOf && byId.get(a.aliasOf)
                        ? `Alter ego of ${byId.get(a.aliasOf)!.name}`
                        : (handle ?? <span className="miss">No Instagram</span>)}
                  </small>
                  <small>
                    {n} {n === 1 ? "event" : "events"}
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

/** Their photo; for a set without one, its members' photos side by side;
 *  otherwise their initials. */
function Photo({ artist, members }: { artist: DJ; members: DJ[] }) {
  if (artist.photo) {
    return (
      <span className="aphoto">
        {/* eslint-disable-next-line @next/next/no-img-element -- served from our own /img route */}
        <img src={artist.photo} alt="" loading="lazy" />
      </span>
    );
  }
  if (members.length > 1) {
    return (
      <span className="aphoto split" style={{ gridTemplateColumns: `repeat(${members.length}, 1fr)` }}>
        {members.map((m) =>
          m.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- served from our own /img route
            <img key={m.id} src={m.photo} alt="" loading="lazy" />
          ) : (
            <span key={m.id} className="initials">
              {initials(m.name)}
            </span>
          ),
        )}
      </span>
    );
  }
  return (
    <span className="aphoto">
      <span className="initials">{initials(artist.name)}</span>
    </span>
  );
}

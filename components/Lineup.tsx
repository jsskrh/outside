import { safeUrl } from "@/lib/links";
import { ARTIST_KIND_PLURAL, type ArtistKind, type DJ } from "@/lib/types";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** An event's lineup, in running order. When it mixes kinds (a festival with
 *  DJs and live acts, a comedy show with a host), each kind gets its own
 *  heading, in the order they first appear. */
export function Lineup({ artists }: { artists: DJ[] }) {
  if (!artists.length) return null;
  const groups = new Map<ArtistKind, DJ[]>();
  for (const a of artists) groups.set(a.kind, [...(groups.get(a.kind) ?? []), a]);
  const mixed = groups.size > 1;

  return (
    <section className="dsec">
      <h5>Lineup</h5>
      {[...groups].map(([kind, list]) => (
        <p className="lineup" key={kind}>
          {mixed && <span className="lkind">{ARTIST_KIND_PLURAL[kind]}</span>}
          {list.map((d, i) => {
            const ig = safeUrl(d.instagramUrl);
            return (
              <span key={d.id}>
                {i > 0 && <span className="sep"> · </span>}
                {ig ? (
                  <a href={ig} {...ext}>
                    {d.name}
                  </a>
                ) : (
                  d.name
                )}
              </span>
            );
          })}
        </p>
      ))}
    </section>
  );
}

import { Fragment } from "react";
import { connector, hasNickname } from "@/lib/lineup";
import { safeUrl } from "@/lib/links";
import { ARTIST_KIND_PLURAL, type Act, type ArtistKind, type DJ } from "@/lib/types";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

function Name({ d }: { d: DJ }) {
  const ig = safeUrl(d.instagramUrl);
  return ig ? (
    <a href={ig} {...ext}>
      {d.name}
    </a>
  ) : (
    <>{d.name}</>
  );
}

/** "A b2b B", each name linked; or "Nickname (A b2b B)" for a set with a
 *  name of its own. */
export function ActName({ act }: { act: Act }) {
  if (act.with.length < 2) return <Name d={act} />;
  const members = act.with.map((m, i) => (
    <Fragment key={m.id}>
      {i > 0 && <span className="b2b"> {connector(act.with.length)} </span>}
      <Name d={m} />
    </Fragment>
  ));
  if (!hasNickname(act.name, act.with.map((m) => m.name))) return <>{members}</>;
  return (
    <>
      <Name d={act} /> <span className="with">({members})</span>
    </>
  );
}

/** An event's lineup, in running order. When it mixes kinds (a festival with
 *  DJs and live acts, a comedy show with a host), each kind gets its own
 *  heading, in the order they first appear. */
export function Lineup({ artists }: { artists: Act[] }) {
  if (!artists.length) return null;
  const groups = new Map<ArtistKind, Act[]>();
  for (const a of artists) groups.set(a.kind, [...(groups.get(a.kind) ?? []), a]);
  const mixed = groups.size > 1;

  return (
    <section className="dsec">
      <h5>Lineup</h5>
      {[...groups].map(([kind, list]) => (
        <p className="lineup" key={kind}>
          {mixed && <span className="lkind">{ARTIST_KIND_PLURAL[kind]}</span>}
          {list.map((a, i) => (
            <span key={a.id}>
              {i > 0 && <span className="sep"> · </span>}
              <ActName act={a} />
            </span>
          ))}
        </p>
      ))}
    </section>
  );
}

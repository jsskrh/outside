"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addDJ, deleteDJ, saveDJ } from "@/app/actions";
import { submitTo } from "@/components/submitForm";
import { actName, hasNickname, parseMembers } from "@/lib/lineup";
import { ARTIST_KIND_LABEL, ARTIST_KINDS, type ArtistKind, type DJ } from "@/lib/types";

/** Add an artist (no `artist`) or edit one. A b2b or b3b set says who's in
 *  it, and can have a nickname; any artist can be made into a set. */
export function ArtistForm({
  artist,
  memberNames = [],
  mainName = "",
  hasAlterEgos = false,
  eventCount = 0,
}: {
  artist?: DJ;
  memberNames?: string[];
  mainName?: string; // for an alter ego, the main artist's name
  hasAlterEgos?: boolean; // a main artist can't be someone's alter ego too
  eventCount?: number;
}) {
  const [state, action, pending] = useActionState(artist ? saveDJ : addDJ, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && !artist) formRef.current?.reset();
  }, [state, artist]);
  const wasSet = memberNames.length > 1;
  const [showMembers, setShowMembers] = useState(wasSet);
  const [members, setMembers] = useState(memberNames.join(", "));
  const names = parseMembers(members);
  const isSet = showMembers && names.length > 1;
  const [showMain, setShowMain] = useState(!!mainName);

  return (
    <form ref={formRef} className="aform" action={action} onSubmit={submitTo(action)}>
      {artist && <input type="hidden" name="id" value={artist.id} />}
      {showMembers && (
        <label className="field">
          <span>Who&rsquo;s in it</span>
          <input
            name="members"
            value={members}
            onChange={(e) => setMembers(e.target.value)}
            placeholder="e.g. Jamie Black, Sigag Lauren, Calix"
            autoComplete="off"
          />
          <small className="hint">
            Two or more artists in billing order, separated by commas. New names are added as artists. Empty it to
            make them one artist.
          </small>
        </label>
      )}
      <label className="field">
        <span>{isSet ? "Nickname" : "Name"}</span>
        <input
          name="name"
          defaultValue={artist ? (wasSet && !hasNickname(artist.name, memberNames) ? "" : artist.name) : ""}
          placeholder={isSet ? actName(names) : "e.g. Kenny Blaq"}
          required={!isSet}
          maxLength={60}
        />
        {isSet ? (
          <small className="hint">
            What they go by together, like Powerpuff Girls. Lineups show it with who&rsquo;s in it. Leave it empty
            and they show as &ldquo;{actName(names)}&rdquo;.
          </small>
        ) : (
          !artist && <small className="hint">For a b2b or b3b set, type &ldquo;A b2b B&rdquo;.</small>
        )}
      </label>
      <KindPicker defaultValue={artist?.kind ?? "dj"} />
      <label className="field">
        <span>Instagram</span>
        <input
          name="instagramUrl"
          type="text"
          inputMode="url"
          autoComplete="off"
          defaultValue={artist?.instagramUrl ?? ""}
          placeholder="instagram.com/…"
        />
      </label>
      {artist && showMain && !isSet && (
        <label className="field">
          <span>Alter ego of</span>
          <input name="aliasOf" defaultValue={mainName} placeholder="e.g. Sigag Lauren" autoComplete="off" />
          <small className="hint">
            Their main artist name, if this is an alter ego (like Funsyde for Sigag Lauren). Empty it to make them
            their own artist.
          </small>
        </label>
      )}
      {artist && (!showMembers || !showMain) && (
        <div className="btns">
          {!showMembers && !mainName && (
            <button type="button" className="linkish" onClick={() => setShowMembers(true)}>
              + Make this a b2b or b3b set
            </button>
          )}
          {!showMain && !wasSet && !hasAlterEgos && (
            <button type="button" className="linkish" onClick={() => setShowMain(true)}>
              + This is someone&rsquo;s alter ego
            </button>
          )}
        </div>
      )}
      <div className="btns">
        <button className="pill pri" data-main disabled={pending}>
          {pending ? "Saving…" : artist ? "Save" : "Add artist"}
        </button>
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
        {artist && (
          <button
            className="pill ghost bad end"
            formAction={deleteDJ}
            formNoValidate
            onClick={(e) => {
              const extra = wasSet
                ? " The artists in it stay."
                : eventCount
                  ? ` They come off ${eventCount} ${eventCount === 1 ? "lineup" : "lineups"}.`
                  : "";
              if (!window.confirm(`Delete ${artist.name}?${extra}`)) e.preventDefault();
            }}
          >
            Delete artist
          </button>
        )}
      </div>
    </form>
  );
}

function KindPicker({ defaultValue }: { defaultValue: ArtistKind }) {
  return (
    <fieldset className="chips kinds">
      <legend>What they do</legend>
      {ARTIST_KINDS.map((k) => (
        <label key={k}>
          <input type="radio" name="kind" value={k} defaultChecked={k === defaultValue} />
          <span className={`k-${k}`}>{ARTIST_KIND_LABEL[k]}</span>
        </label>
      ))}
    </fieldset>
  );
}

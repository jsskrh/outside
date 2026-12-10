"use client";

import { useActionState, useEffect, useRef } from "react";
import { addDJ, deleteDJ, saveDJ } from "@/app/actions";
import { submitTo } from "@/components/submitForm";
import { ARTIST_KIND_LABEL, ARTIST_KINDS, type ArtistKind, type DJ } from "@/lib/types";

/** Add an artist (no `artist`) or edit one. */
export function ArtistForm({ artist, eventCount = 0 }: { artist?: DJ; eventCount?: number }) {
  const [state, action, pending] = useActionState(artist ? saveDJ : addDJ, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && !artist) formRef.current?.reset();
  }, [state, artist]);

  return (
    <form ref={formRef} className="aform" action={action} onSubmit={submitTo(action)}>
      {artist && <input type="hidden" name="id" value={artist.id} />}
      <label className="field">
        <span>Name</span>
        <input name="name" defaultValue={artist?.name ?? ""} placeholder="e.g. Kenny Blaq" required maxLength={60} />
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
              const extra = eventCount ? ` They come off ${eventCount} ${eventCount === 1 ? "lineup" : "lineups"}.` : "";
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

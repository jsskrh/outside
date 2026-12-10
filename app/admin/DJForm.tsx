"use client";

import { useActionState, useEffect, useRef } from "react";
import { addDJ, deleteDJ, saveDJ } from "@/app/actions";
import { submitTo } from "@/components/submitForm";
import type { DJ } from "@/lib/types";

export function DJForm({ dj, eventCount = 0 }: { dj?: DJ; eventCount?: number }) {
  const [state, action, pending] = useActionState(dj ? saveDJ : addDJ, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && !dj) formRef.current?.reset();
  }, [state, dj]);

  return (
    <form ref={formRef} className="cform djform" action={action} onSubmit={submitTo(action)}>
      {dj && <input type="hidden" name="id" value={dj.id} />}
      <input name="name" defaultValue={dj?.name ?? ""} placeholder="Artist name" required maxLength={60} aria-label="Artist name" />
      <input
        name="instagramUrl"
        type="text"
        inputMode="url"
        autoComplete="off"
        defaultValue={dj?.instagramUrl ?? ""}
        placeholder="Instagram link"
        aria-label="Instagram link"
      />
      <div className="btns">
        <button className="pill pri" data-main disabled={pending}>
          {pending ? "Saving…" : dj ? "Save" : "Add artist"}
        </button>
        {dj && (
          <button
            className="pill ghost bad"
            formAction={deleteDJ}
            formNoValidate
            onClick={(e) => {
              const extra = eventCount ? ` They come off ${eventCount} ${eventCount === 1 ? "lineup" : "lineups"}.` : "";
              if (!window.confirm(`Delete ${dj.name}?${extra}`)) e.preventDefault();
            }}
          >
            Delete
          </button>
        )}
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
        {dj && (
          <span className="count">
            {eventCount} {eventCount === 1 ? "event" : "events"}
          </span>
        )}
      </div>
    </form>
  );
}

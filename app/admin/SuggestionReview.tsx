"use client";

import { useActionState } from "react";
import { addSuggestion, dismissSuggestion } from "@/app/actions";
import { submitTo } from "@/components/submitForm";
import type { Suggestion } from "@/lib/data";
import { EVENT_TYPES, TYPE_LABEL } from "@/lib/types";

/** One pending suggestion, editable before it's added. */
export function SuggestionReview({ s }: { s: Suggestion }) {
  const [state, action, pending] = useActionState(addSuggestion, null);

  return (
    <form className="sform" action={action} onSubmit={submitTo(action)}>
      <input type="hidden" name="id" value={s.id} />
      <p className="muted by">
        From <b>{s.by}</b>
        {s.note && <> · &ldquo;{s.note}&rdquo;</>}
      </p>
      <input name="note" type="hidden" value={s.note} />
      <input name="name" required maxLength={120} defaultValue={s.name} aria-label="Event name" />
      <input name="date" type="date" required defaultValue={s.date} aria-label="Date" />
      <select name="type" defaultValue={s.type} aria-label="Type">
        {EVENT_TYPES.map((t) => (
          <option key={t} value={t}>
            {TYPE_LABEL[t]}
          </option>
        ))}
      </select>
      <input
        name="url"
        type="text"
        inputMode="url"
        autoComplete="off"
        defaultValue={s.url}
        placeholder="Instagram or ticket link"
        aria-label="Link"
      />
      <div className="btns">
        <button className="pill pri" data-main disabled={pending}>
          {pending ? "Adding…" : "Add to calendar"}
        </button>
        <button className="pill ghost bad" formAction={dismissSuggestion} formNoValidate>
          Dismiss
        </button>
        {s.url && (
          <a className="pill ghost" href={s.url} target="_blank" rel="noopener noreferrer">
            Open link ↗
          </a>
        )}
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
      </div>
    </form>
  );
}

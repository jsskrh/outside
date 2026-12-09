"use client";

import { useActionState, useEffect, useRef } from "react";
import { suggestEvent } from "@/app/actions";
import { submitTo } from "@/components/submitForm";
import { EVENT_TYPES, TYPE_LABEL } from "@/lib/types";

export function SuggestForm() {
  const [state, action, pending] = useActionState(suggestEvent, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} className="sform" action={action} onSubmit={submitTo(action)}>
      <input name="name" required maxLength={120} placeholder="Event name" aria-label="Event name" />
      <input name="date" type="date" required aria-label="Date" />
      <select name="type" defaultValue="rave" aria-label="Type">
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
        placeholder="Instagram or ticket link (optional)"
        aria-label="Instagram or ticket link"
      />
      <textarea name="note" maxLength={300} rows={2} placeholder="Anything else? Who's running it, time, venue…" aria-label="Note" />
      <div className="btns">
        <button className="pill pri big" data-main disabled={pending}>
          {pending ? "Sending…" : "Suggest it"}
        </button>
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
      </div>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { addEvent, deleteEvent, saveEvent } from "@/app/actions";
import { EVENT_TYPES, TYPE_LABEL, type PlannerEvent } from "@/lib/types";

export function EventForm({ event, going = 0 }: { event?: PlannerEvent; going?: number }) {
  const [state, action, pending] = useActionState(event ? saveEvent : addEvent, null);

  return (
    <form action={action} className="evform">
      {event && <input type="hidden" name="id" value={event.id} />}
      <input type="date" name="date" defaultValue={event?.date ?? ""} required aria-label="Date" />
      <input
        className="nm"
        name="name"
        defaultValue={event?.name ?? ""}
        placeholder="Event name"
        required
        maxLength={120}
        aria-label="Event name"
      />
      <select name="type" defaultValue={event?.type ?? "rave"} aria-label="Type">
        {EVENT_TYPES.map((t) => (
          <option key={t} value={t}>
            {TYPE_LABEL[t]}
          </option>
        ))}
      </select>
      <input
        className="url"
        name="url"
        type="text"
        inputMode="url"
        autoComplete="off"
        defaultValue={event?.url ?? ""}
        placeholder="Tickets or info link (Instagram, ticket page…)"
        aria-label="Tickets or info link"
      />
      <div className="btns">
        <button className="pill pri" disabled={pending}>
          {pending ? "Saving…" : event ? "Save" : "Add event"}
        </button>
        {event && (
          <button
            className="pill ghost bad"
            formAction={deleteEvent}
            formNoValidate
            onClick={(e) => {
              const extra = going ? ` ${going} ${going === 1 ? "person has" : "people have"} it marked; their picks for it go too.` : "";
              if (!window.confirm(`Delete "${event.name}"?${extra}`)) e.preventDefault();
            }}
          >
            Delete
          </button>
        )}
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
        {event && <span className="count">{going} going</span>}
      </div>
    </form>
  );
}

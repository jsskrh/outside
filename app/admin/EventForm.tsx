"use client";

import { useActionState } from "react";
import { addEvent, deleteEvent, saveEvent } from "@/app/actions";
import { EVENT_TYPES, TYPE_LABEL, type Community, type PlannerEvent } from "@/lib/types";

export function EventForm({
  event,
  going = 0,
  communities,
}: {
  event?: PlannerEvent;
  going?: number;
  communities: Community[];
}) {
  const [state, action, pending] = useActionState(event ? saveEvent : addEvent, null);
  const byId = new Map(communities.map((c) => [c.id, c]));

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
        name="ticketUrl"
        type="text"
        inputMode="url"
        autoComplete="off"
        defaultValue={event?.ticketUrl ?? ""}
        placeholder="Ticket link (tix.africa, etc.)"
        aria-label="Ticket link"
      />
      <input
        className="url"
        name="instagramUrl"
        type="text"
        inputMode="url"
        autoComplete="off"
        defaultValue={event?.instagramUrl ?? ""}
        placeholder="Event's Instagram (if it has its own)"
        aria-label="Event's Instagram link"
      />
      {communities.length > 0 && (
        <fieldset className="chips">
          <legend>Run by</legend>
          {communities.map((c) => {
            const parent = c.parentId ? byId.get(c.parentId) : null;
            return (
              <label key={c.id}>
                <input
                  type="checkbox"
                  name="communityIds"
                  value={c.id}
                  defaultChecked={event?.communityIds.includes(c.id)}
                />
                <span>
                  {c.name}
                  {parent && <small> · {parent.name}</small>}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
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

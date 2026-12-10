"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitTo } from "@/components/submitForm";
import { FlyerField } from "./FlyerField";
import { addEvent, deleteEvent, deleteSeriesFrom, saveEvent } from "@/app/actions";
import {
  EVENT_STATUS_LABEL,
  EVENT_STATUSES,
  EVENT_TYPES,
  TYPE_LABEL,
  type Community,
  type DJ,
  type PlannerEvent,
} from "@/lib/types";

export function EventForm({
  event,
  going = 0,
  communities,
  djs,
}: {
  event?: PlannerEvent;
  going?: number;
  communities: Community[];
  djs: DJ[];
}) {
  const [state, action, pending] = useActionState(event ? saveEvent : addEvent, null);
  const [repeat, setRepeat] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // The add form clears after a successful add; edit forms keep their values.
  useEffect(() => {
    if (state?.ok && !event) formRef.current?.reset();
  }, [state, event]);
  const byId = new Map(communities.map((c) => [c.id, c]));
  const djName = new Map(djs.map((d) => [d.id, d.name]));
  const lineup = (event?.lineup ?? []).map((id) => djName.get(id)).filter(Boolean).join(", ");

  return (
    <>
      <form ref={formRef} className="evform" action={action} onSubmit={submitTo(action)} onReset={() => setRepeat("")}>
        {event && <input type="hidden" name="id" value={event.id} />}
        <input
          className="f-date"
          type="date"
          name="date"
          defaultValue={event?.date ?? ""}
          required
          aria-label={event ? "Date" : "Date (first one, if it repeats)"}
        />
        <input
          className="f-name"
          name="name"
          defaultValue={event?.name ?? ""}
          placeholder="Event name"
          required
          maxLength={120}
          aria-label="Event name"
        />
        <select className="f-type" name="type" defaultValue={event?.type ?? "rave"} aria-label="Type">
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </select>
        <label className="f-start tfield">
          <span>Starts</span>
          <input type="time" name="startTime" defaultValue={event?.startTime ?? ""} />
        </label>
        <label className="f-end tfield">
          <span>Ends</span>
          <input type="time" name="endTime" defaultValue={event?.endTime ?? ""} />
        </label>
        <input
          className="f-venue"
          name="venue"
          defaultValue={event?.venue ?? ""}
          placeholder="Venue"
          maxLength={100}
          aria-label="Venue"
        />
        <input
          className="f-ticket"
          name="ticketUrl"
          type="text"
          inputMode="url"
          autoComplete="off"
          defaultValue={event?.ticketUrl ?? ""}
          placeholder="Ticket link (tix.africa, etc.)"
          aria-label="Ticket link"
        />
        <input
          className="f-insta"
          name="instagramUrl"
          type="text"
          inputMode="url"
          autoComplete="off"
          defaultValue={event?.instagramUrl ?? ""}
          placeholder="Event's Instagram (if it has its own)"
          aria-label="Event's Instagram link"
        />
        {event && (
          <label className="f-status tfield">
            <span>Status</span>
            <select name="status" defaultValue={event.status} className={event.status ? `st-${event.status}` : ""}>
              {EVENT_STATUSES.map((s) => (
                <option key={s || "on"} value={s}>
                  {EVENT_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
        )}
        <textarea
          className="f-lineup"
          name="lineup"
          rows={1}
          defaultValue={lineup}
          placeholder="Lineup: artist names, separated by commas or new lines"
          aria-label="Lineup"
        />
        {!event && (
          <div className="f-repeat">
            <select name="repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)} aria-label="Repeats">
              <option value="">Doesn&rsquo;t repeat</option>
              <option value="weekly">Repeats every week</option>
              <option value="fortnightly">Repeats every 2 weeks</option>
            </select>
            {repeat && (
              <label className="tfield">
                <span>until</span>
                <input type="date" name="repeatUntil" required aria-label="Last date" />
              </label>
            )}
          </div>
        )}
        {communities.length > 0 && (
          <fieldset className="chips f-chips">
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
        <div className="btns f-btns">
          <button className="pill pri" data-main disabled={pending}>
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
          {event?.seriesId && (
            <button
              className="pill ghost bad"
              formAction={deleteSeriesFrom}
              formNoValidate
              onClick={(e) => {
                if (!window.confirm(`Delete "${event.name}" on this date and every later repeat? Earlier ones stay.`)) {
                  e.preventDefault();
                }
              }}
            >
              Delete this and later repeats
            </button>
          )}
          {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
          {event && <span className="count">{going} going</span>}
        </div>
      </form>
      {event && <FlyerField eventId={event.id} flyer={event.flyer} />}
    </>
  );
}

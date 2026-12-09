"use client";

import { useActionState, useState } from "react";
import { setCommunityEvents } from "@/app/actions";
import { submitTo } from "@/components/submitForm";

export type PickableEvent = {
  id: string;
  name: string;
  /** "Sat 12 Dec" */
  day: string;
  /** "December 2026", for the month headings */
  month: string;
  past: boolean;
  checked: boolean;
};

/** Every event in the calendar's range with a tickbox. Saving gives the
 *  community to the ticked events and takes it off the unticked ones. */
export function CommunityEventsForm({ communityId, events }: { communityId: string; events: PickableEvent[] }) {
  const [state, action, pending] = useActionState(setCommunityEvents, null);
  const [query, setQuery] = useState("");
  const [ticked, setTicked] = useState(() => new Set(events.filter((e) => e.checked).map((e) => e.id)));
  const q = query.trim().toLowerCase();

  const toggle = (id: string) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    // Not `action={...}`: React would reset the form after saving, flipping
    // the tickboxes back to how they first loaded while `ticked` kept the
    // real state.
    <form className="pickform" action={action} onSubmit={submitTo(action)}>
      <input type="hidden" name="id" value={communityId} />
      <div className="pickbar">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search events"
          aria-label="Search events"
        />
        <span className="muted">{ticked.size} ticked</span>
      </div>
      {events.map((e, i) => {
        const hidden = !!q && !e.name.toLowerCase().includes(q) && !ticked.has(e.id);
        const newMonth = i === 0 || events[i - 1].month !== e.month;
        return (
          <div key={e.id} hidden={hidden}>
            {newMonth && !q && <h2 className="mhead">{e.month}</h2>}
            {/* Every listed event is sent, so unticking one removes it. */}
            <input type="hidden" name="shownIds" value={e.id} />
            <label className={`pickrow ${e.past ? "past" : ""}`}>
              <input
                type="checkbox"
                name="eventIds"
                value={e.id}
                checked={ticked.has(e.id)}
                onChange={() => toggle(e.id)}
              />
              <span className="pday">{e.day}</span>
              <span className="pname">{e.name}</span>
            </label>
          </div>
        );
      })}
      <div className="pickfoot">
        <button className="pill pri big" data-main disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
      </div>
    </form>
  );
}

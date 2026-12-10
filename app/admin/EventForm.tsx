"use client";

import { useActionState, useState } from "react";
import { submitTo } from "@/components/submitForm";
import { addEvent, deleteEvent, deleteSeriesFrom, saveEvent } from "@/app/actions";
import {
  ARTIST_KIND_LABEL,
  EVENT_STATUS_LABEL,
  EVENT_STATUSES,
  EVENT_TYPES,
  TYPE_LABEL,
  guessArtistKind,
  type ArtistKind,
  type Community,
  type DJ,
  type EventType,
  type PlannerEvent,
} from "@/lib/types";
import { actLabel, actName, communityKey, connector, parseLineup } from "@/lib/lineup";

/** Add an event (no `event`), or edit one. Adding one goes on to its page. */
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
  const [type, setType] = useState<EventType>(event?.type ?? "rave");
  const djName = new Map(djs.map((d) => [d.id, d.name]));
  const lineup = (event?.lineup ?? []).map((id) => djName.get(id)).filter(Boolean).join(", ");

  return (
    <form className="evform" action={action} onSubmit={submitTo(action)}>
      {event && <input type="hidden" name="id" value={event.id} />}

      <div className="fgrid">
        <label className={`field ${event ? "span2" : "span3"}`}>
          <span>Name</span>
          <input name="name" defaultValue={event?.name ?? ""} placeholder="e.g. Klub Aniko" required maxLength={120} />
        </label>
        <label className="field">
          <span>Type</span>
          <select name="type" value={type} onChange={(e) => setType(e.target.value as EventType)}>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </label>
        {event && (
          <label className="field">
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

        <label className="field">
          <span>{event ? "Date" : "Date (first one, if it repeats)"}</span>
          <input type="date" name="date" defaultValue={event?.date ?? ""} required />
        </label>
        <label className="field">
          <span>Starts</span>
          <input type="time" name="startTime" defaultValue={event?.startTime ?? ""} />
        </label>
        <label className="field">
          <span>Ends</span>
          <input type="time" name="endTime" defaultValue={event?.endTime ?? ""} />
        </label>
        <label className="field">
          <span>Venue</span>
          <input name="venue" defaultValue={event?.venue ?? ""} placeholder="e.g. Hard Rock Café" maxLength={100} />
        </label>

        {!event && (
          <div className="field span4 repeat">
            <span>Repeats</span>
            <div>
              <select name="repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
                <option value="">Doesn&rsquo;t repeat</option>
                <option value="weekly">Every week</option>
                <option value="fortnightly">Every 2 weeks</option>
              </select>
              {repeat && (
                <label className="tfield">
                  <span>until</span>
                  <input type="date" name="repeatUntil" required aria-label="Last date" />
                </label>
              )}
            </div>
          </div>
        )}

        <label className="field span2">
          <span>Ticket link</span>
          <input
            name="ticketUrl"
            type="text"
            inputMode="url"
            autoComplete="off"
            defaultValue={event?.ticketUrl ?? ""}
            placeholder="tix.africa/…"
          />
        </label>
        <label className="field span2">
          <span>Event&rsquo;s own Instagram</span>
          <input
            name="instagramUrl"
            type="text"
            inputMode="url"
            autoComplete="off"
            defaultValue={event?.instagramUrl ?? ""}
            placeholder="Only if it has one apart from who runs it"
          />
        </label>

        <LineupField defaultValue={lineup} djs={djs} type={type} />
        <CommunityPicker communities={communities} defaultIds={event?.communityIds ?? []} />
      </div>

      <div className="btns">
        <button className="pill pri big" data-main disabled={pending}>
          {pending ? "Saving…" : event ? "Save changes" : "Add event"}
        </button>
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
        {event && (
          <span className="end">
            <button
              className="pill ghost bad"
              formAction={deleteEvent}
              formNoValidate
              onClick={(e) => {
                const extra = going
                  ? ` ${going} ${going === 1 ? "person has" : "people have"} it marked; their picks for it go too.`
                  : "";
                if (!window.confirm(`Delete "${event.name}"?${extra}`)) e.preventDefault();
              }}
            >
              Delete
            </button>
            {event.seriesId && (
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
          </span>
        )}
      </div>
    </form>
  );
}

type Preview = { key: string; label: string; kind: ArtistKind; note: string };

/** What one lineup slot will be once saved: an existing act, or a new artist
 *  or b2b set (and which names in it are new). */
function preview(names: string[], djs: DJ[], newKind: ArtistKind): Preview {
  const byKey = new Map(djs.map((d) => [communityKey(d.name), d]));
  const byId = new Map(djs.map((d) => [d.id, d]));
  const nameOf = (id: string) => byId.get(id)?.name ?? "";
  const key = names.map(communityKey).join(" + ");
  const found = names.map((n) => byKey.get(communityKey(n)));

  if (names.length === 1) {
    const d = found[0];
    if (!d) return { key, label: names[0], kind: newKind, note: `new ${ARTIST_KIND_LABEL[newKind]}` };
    return { key, label: actLabel(d.name, d.members.map(nameOf)), kind: d.kind, note: "" };
  }
  if (found.every(Boolean)) {
    // A set named inside a set stands for its members, as on the server.
    const ids = [...new Set(found.flatMap((d) => (d!.members.length ? d!.members : [d!.id])))];
    const set = djs.find((d) => d.members.length === ids.length && ids.every((id) => d.members.includes(id)));
    if (set) return { key, label: actLabel(set.name, set.members.map(nameOf)), kind: set.kind, note: "" };
    return { key, label: actName(ids.map(nameOf)), kind: found[0]!.kind, note: `new ${connector(ids.length)}` };
  }
  const fresh = names.filter((_, i) => !found[i]);
  return {
    key,
    label: actName(names),
    kind: found.find(Boolean)?.kind ?? newKind,
    note: `new ${connector(names.length)} · ${fresh.join(", ")} new`,
  };
}

/** The lineup as typed, with a preview of who it matches, and which names
 *  are new (and what they'll be added as), so typos don't quietly become
 *  new artists. "A b2b B" (or b3b) is a set of A and B. */
function LineupField({ defaultValue, djs, type }: { defaultValue: string; djs: DJ[]; type: EventType }) {
  const [raw, setRaw] = useState(defaultValue);
  const acts = parseLineup(raw).map((names) => preview(names, djs, guessArtistKind(type)));

  return (
    <div className="field span4">
      <label htmlFor="lineup">Lineup</label>
      <textarea
        id="lineup"
        name="lineup"
        rows={2}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder="Artist names in running order, separated by commas or new lines. Back to back: “A b2b B”."
      />
      {acts.length > 0 && (
        <ul className="lpreview" aria-label="Lineup preview">
          {acts.map((a) => (
            <li key={a.key} className={a.note ? "new" : ""} title={ARTIST_KIND_LABEL[a.kind]}>
              <i className={`kdot k-${a.kind}`} aria-hidden />
              {a.label} {a.note && <small>{a.note}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Who runs the event: the ones picked, plus a search to add more. */
function CommunityPicker({ communities, defaultIds }: { communities: Community[]; defaultIds: string[] }) {
  const [ids, setIds] = useState(defaultIds);
  const [query, setQuery] = useState("");
  const byId = new Map(communities.map((c) => [c.id, c]));
  const label = (c: Community) => {
    const parent = c.parentId ? byId.get(c.parentId) : null;
    return (
      <>
        {c.name}
        {parent && <small> · {parent.name}</small>}
      </>
    );
  };
  const q = query.trim().toLowerCase();
  const matches = q
    ? communities.filter((c) => !ids.includes(c.id) && c.name.toLowerCase().includes(q)).slice(0, 8)
    : [];
  const add = (id: string) => {
    setIds((x) => [...x, id]);
    setQuery("");
  };

  return (
    <div className="field span4">
      <label htmlFor="runby">Run by</label>
      <div className="picker">
        {ids.map((id) => {
          const c = byId.get(id);
          if (!c) return null;
          return (
            <span key={id} className="picked">
              <input type="hidden" name="communityIds" value={id} />
              {label(c)}
              <button type="button" onClick={() => setIds((x) => x.filter((y) => y !== id))} aria-label={`Remove ${c.name}`}>
                ×
              </button>
            </span>
          );
        })}
        <input
          id="runby"
          type="text"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (matches[0]) add(matches[0].id);
            } else if (e.key === "Backspace" && !query && ids.length) {
              setIds((x) => x.slice(0, -1));
            }
          }}
          placeholder={ids.length ? "Add another…" : "Search communities…"}
        />
      </div>
      {q && (
        <div className="pmatches">
          {matches.length ? (
            matches.map((c) => (
              <button type="button" key={c.id} className="pill" onClick={() => add(c.id)}>
                + {label(c)}
              </button>
            ))
          ) : (
            <span className="muted">No community called that. Add it under Communities first.</span>
          )}
        </div>
      )}
    </div>
  );
}

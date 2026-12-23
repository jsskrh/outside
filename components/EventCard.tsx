import { Avatar, firstName } from "@/components/Avatar";
import { Glyph, TypeIcon } from "@/components/icons";
import { formatTime } from "@/lib/dates";
import { EVENT_STATUS_LABEL, TYPE_LABEL, type Friend, type PlannerEvent, type Status } from "@/lib/types";

/** One event in a day's list. The whole card opens the details; the button on
 *  the right saves it, or shows that you've got a ticket. */
export function EventCard({
  event,
  status,
  isNew,
  by,
  going,
  onOpen,
  onStar,
}: {
  event: PlannerEvent;
  status: Status | undefined;
  isNew: boolean;
  by: string;
  going: { friend: Friend; status: Status }[];
  onOpen: () => void;
  onStar: () => void;
}) {
  const names = going.slice(0, 2).map((g) => firstName(g.friend.name)).join(", ");
  const off = event.status;
  return (
    <article className={`ev t-${event.type} ${status ?? ""} ${off ? `st-${off}` : ""}`}>
      <div className={`tm ${event.startTime ? "" : "na"}`}>{event.startTime ? formatTime(event.startTime) : "TBA"}</div>
      <div className="evbody">
        <div className="evkind">
          <TypeIcon type={event.type} size={14} />
          <span>{TYPE_LABEL[event.type] ?? event.type}</span>
          {by && <span className="by">· {by}</span>}
        </div>
        <button type="button" className="nm" onClick={onOpen}>
          {event.name}
        </button>
        {isNew && <span className="evnew">New</span>}
        {off && <span className="evst">{EVENT_STATUS_LABEL[off]}</span>}
        {going.length > 0 && (
          <div className="evfr">
            <span className="faces">
              {going.slice(0, 3).map((g) => (
                <Avatar key={g.friend.id} person={g.friend} />
              ))}
            </span>
            <span className="who-going">
              {names}
              {going.length > 2 && ` +${going.length - 2}`} going
            </span>
          </div>
        )}
      </div>
      <button
        type="button"
        className="sv"
        onClick={onStar}
        aria-pressed={!!status}
        aria-label={status === "ticket" ? "Got ticket" : "Want to go"}
      >
        <Glyph name={status === "ticket" ? "ticket" : "star"} size={22} />
      </button>
    </article>
  );
}

export const EVENT_TYPES = ["rave", "party", "fest", "movie", "comedy"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const TYPE_LABEL: Record<EventType, string> = {
  rave: "Rave",
  party: "Party",
  fest: "Festival",
  movie: "Movie",
  comedy: "Comedy",
};

/** "2 raves", "1 comedy show": for counts like the recap's. */
export const TYPE_COUNT: Record<EventType, [string, string]> = {
  rave: ["rave", "raves"],
  party: ["party", "parties"],
  fest: ["festival", "festivals"],
  movie: ["movie", "movies"],
  comedy: ["comedy show", "comedy shows"],
};

export type Status = "want" | "ticket";

/** Whether an event is still happening. "" means it's on. */
export type EventStatus = "" | "postponed" | "cancelled";
export const EVENT_STATUSES: EventStatus[] = ["", "postponed", "cancelled"];
export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  "": "On",
  postponed: "Postponed",
  cancelled: "Cancelled",
};
export const STATUSES: Status[] = ["want", "ticket"];

export type PlannerEvent = {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  type: EventType;
  ticketUrl: string; // "" when there isn't one
  instagramUrl: string; // the event's own Instagram, if it has one
  communityIds: string[]; // who runs or curates it
  startTime: string; // "22:00", or "" if not known
  endTime: string; // "06:30", or ""
  venue: string; // "" if not known
  seriesId: string | null; // set on events created together as repeats
  status: EventStatus;
  flyer: Flyer | null;
  lineup: string[]; // DJ ids, in order
  added: string; // ISO timestamp the event was added
  order: number;
};

/** What an artist does on a lineup. "Artist" is the word for all of them. */
export const ARTIST_KINDS = ["dj", "live", "comedian", "host"] as const;
export type ArtistKind = (typeof ARTIST_KINDS)[number];

export const ARTIST_KIND_LABEL: Record<ArtistKind, string> = {
  dj: "DJ",
  live: "Live act",
  comedian: "Comedian",
  host: "Host / MC",
};

/** Plural headings, for admin filters and lineups that mix kinds. */
export const ARTIST_KIND_PLURAL: Record<ArtistKind, string> = {
  dj: "DJs",
  live: "Live acts",
  comedian: "Comedians",
  host: "Hosts",
};

/** The kind a new name typed into a lineup gets: comedy shows book
 *  comedians, everything else defaults to DJ. Admins fix the rest. */
export const guessArtistKind = (type: EventType): ArtistKind => (type === "comedy" ? "comedian" : "dj");

/** An artist (DJ, live act, comedian or host), shown in event lineups. A
 *  b2b or b3b set is an artist too, with the ids of the artists in it as
 *  `members` (empty for everyone else), so it can have a nickname. */
export type DJ = {
  id: string;
  name: string;
  instagramUrl: string;
  kind: ArtistKind;
  members: string[];
  photo: string | null; // a square image's URL
};

/** A lineup act with its set's members looked up (none for a solo act). */
export type Act = DJ & { with: DJ[] };

/** Lineup ids → acts, skipping any that were deleted. */
export function toActs(ids: string[], byId: Map<string, DJ>): Act[] {
  return ids.flatMap((id) => {
    const d = byId.get(id);
    if (!d) return [];
    return [{ ...d, with: d.members.map((m) => byId.get(m)).filter((m): m is DJ => !!m) }];
  });
}

/** A community someone follows, and when they started (ISO). */
export type Follow = { id: string; since: string };

/** An event flyer: where to load it and its size. */
export type Flyer = { url: string; width: number; height: number };

export const flyerUrl = (id: string) => `/img/${id}.jpg`;

/** A crew, brand or collective that runs events, e.g. Group Therapy. A
 *  community can sit under one parent, e.g. a crew under a bigger collective. */
export type Community = {
  id: string;
  name: string;
  instagramUrl: string;
  parentId: string | null;
};

export type Picks = Record<string, Status>; // eventId -> status

export type Person = {
  id: string;
  name: string;
  image: string | null;
};

export type Friend = Person & { picks: Picks };

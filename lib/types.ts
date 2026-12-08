export const EVENT_TYPES = ["rave", "party", "fest", "movie"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const TYPE_LABEL: Record<EventType, string> = {
  rave: "Rave",
  party: "Party",
  fest: "Festival",
  movie: "Movie",
};

export type Status = "want" | "ticket";
export const STATUSES: Status[] = ["want", "ticket"];

export type PlannerEvent = {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  type: EventType;
  url: string;
  order: number;
};

export type Picks = Record<string, Status>; // eventId -> status

export type Person = {
  id: string;
  name: string;
  image: string | null;
};

export type Friend = Person & { picks: Picks };

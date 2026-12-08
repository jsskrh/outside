import type { EventType } from "./types";

// Communities loaded once into the database, with the events they run. Events
// are matched by exact name, and a ticket link is only filled in if the event
// doesn't have one yet. An event with `add` is created if no event has that
// name yet. Parents must come before their children.
export type SeedCommunity = {
  name: string;
  instagramUrl?: string;
  parent?: string;
  events?: { name: string; ticketUrl?: string; add?: { date: string; type: EventType } }[];
};

export const SEED_COMMUNITIES: SeedCommunity[] = [
  {
    name: "Group Therapy",
    instagramUrl: "https://www.instagram.com/our.grouptherapy/",
    events: [
      { name: "Klub Aniko", ticketUrl: "https://tix.africa/discover/klub-aniko" },
      { name: "GT December", ticketUrl: "https://tix.africa/discover/gt-december" },
    ],
  },
  { name: "Group Collective", instagramUrl: "https://www.instagram.com/thegroupcollective_/" },
  { name: "V8", parent: "Group Collective", events: [{ name: "V8 (Evening)" }, { name: "V8 (Morning)" }] },
  {
    name: "One Room",
    parent: "Group Collective",
    events: [{ name: "One Room: Chapter Two", add: { date: "2026-12-12", type: "rave" } }],
  },
  { name: "Void House", parent: "Group Collective" },
  {
    name: "Raveoween",
    instagramUrl: "https://www.instagram.com/raveoweenexperience/",
    events: [
      // Blind Rave II on their flyer; already in the starting list as "Blind Rave".
      { name: "Blind Rave" },
      { name: "Kolours Extended II", add: { date: "2026-12-28", type: "rave" } },
    ],
  },
];

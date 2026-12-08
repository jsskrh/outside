import type { EventType } from "./types";

// Communities loaded into the database, with the events they run. Each batch
// runs once. Events are matched by exact name. Instagram and ticket links are
// only filled in where they're still empty, so nothing set by hand is
// overwritten. An event with `add` is created if no event has that name yet.
// Parents must come before their children. An entry with `mergeInto` is
// removed instead, and its events move to the community named there.
export type SeedCommunity = {
  name: string;
  instagramUrl?: string;
  parent?: string;
  mergeInto?: string;
  events?: { name: string; ticketUrl?: string; add?: { date: string; type: EventType } }[];
};

export const SEED_COMMUNITIES_1: SeedCommunity[] = [
  {
    name: "Group Therapy",
    instagramUrl: "https://www.instagram.com/our.grouptherapy/",
    events: [
      { name: "Klub Aniko", ticketUrl: "https://tix.africa/discover/klub-aniko" },
      { name: "GT December", ticketUrl: "https://tix.africa/discover/gt-december" },
    ],
  },
  {
    // Runs V8, One Room and Void House.
    name: "Group Collective",
    instagramUrl: "https://www.instagram.com/thegroupcollective_/",
    events: [
      { name: "V8 (Evening)" },
      { name: "V8 (Morning)" },
      { name: "One Room: Chapter Two", add: { date: "2026-12-12", type: "rave" } },
    ],
  },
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

export const SEED_COMMUNITIES_2: SeedCommunity[] = [
  // An earlier version added these as separate communities under Group
  // Collective. They're its event series, so fold them back in.
  { name: "V8", mergeInto: "Group Collective" },
  { name: "One Room", mergeInto: "Group Collective" },
  { name: "Void House", mergeInto: "Group Collective" },
  {
    name: "Dance Èkó",
    instagramUrl: "https://www.instagram.com/dance.eko/",
    events: [
      { name: "Dance Èkó (Day 1)" },
      { name: "Dance Èkó (Day 2)" },
      { name: "Groove Station: Dance Èkó Welcome Groove" },
      { name: "Groove Station: Èkó Afters (5am to 10am)" },
    ],
  },
  {
    name: "House Arrest",
    instagramUrl: "https://www.instagram.com/housearrest.hq/",
    events: [{ name: "House Arrest" }],
  },
  {
    name: "Rave on the Beach",
    instagramUrl: "https://www.instagram.com/raveonthebeachlagosexperience/",
    events: [{ name: "Rave on the Beach" }],
  },
  {
    name: "Monochroma",
    instagramUrl: "https://www.instagram.com/monochroma.live/",
    events: [{ name: "Monochroma on the Mainland" }],
  },
  {
    name: "Mainland House",
    instagramUrl: "https://www.instagram.com/mainlandhouse/",
    // Monochroma on the Mainland was a collaboration with Monochroma.
    events: [{ name: "Monochroma on the Mainland" }, { name: "Mainland House" }],
  },
  {
    // The "… Service" series, mostly on Sundays.
    name: "Sunday Service",
    instagramUrl: "https://www.instagram.com/sunservice.ig/",
    events: [
      { name: "Sunday Service" },
      { name: "Mainland Service" },
      { name: "Runway Service" },
      { name: "Headslicer Service" },
      { name: "Gravity Service" },
      { name: "Crossover Service" },
      { name: "Thanksgiving Service" },
    ],
  },
  {
    name: "Mi Casa",
    instagramUrl: "https://www.instagram.com/micasasmusic/",
    events: [{ name: "Runway Service" }],
  },
];

export const SEED_COMMUNITIES_3: SeedCommunity[] = [
  {
    name: "PM2AM",
    instagramUrl: "https://www.instagram.com/pm.2am/",
    events: [
      { name: "PM2AM x AfroFete: Tropicana Homecoming" },
      { name: "PM2AM x AfroVerified: Sweet & Reckless" },
      { name: "PM2AM: The Last Dance" },
    ],
  },
  {
    // The weekly party; every event with this name.
    name: "South Social",
    instagramUrl: "https://www.instagram.com/south_social/",
    events: [{ name: "South Social" }],
  },
];

export const SEED_COMMUNITIES_4: SeedCommunity[] = [
  { name: "303", instagramUrl: "https://www.instagram.com/303garage.ng/", events: [{ name: "303" }] },
];

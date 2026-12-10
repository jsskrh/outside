import type { ArtistKind, EventType } from "./types";

// Communities loaded into the database, with the events they run. Each batch
// runs once. Events are matched by exact name. Instagram and ticket links are
// only filled in where they're still empty, so nothing set by hand is
// overwritten. An event with `add` is created if no event has that name yet.
// Parents must come before their children. An entry with `mergeInto` is
// removed instead, and its events move to the community named there. An event
// with `moveDate` moves to a new date, but only if it's still on the old one.
// An event with `renameFrom` gets its new name if it still has the old one.
export type SeedCommunity = {
  name: string;
  instagramUrl?: string;
  parent?: string;
  mergeInto?: string;
  events?: {
    name: string;
    ticketUrl?: string;
    /** The event's own Instagram, if it has one apart from the community's. */
    instagramUrl?: string;
    add?: { date: string; type: EventType };
    moveDate?: { from: string; to: string };
    renameFrom?: string;
  }[];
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

export const SEED_COMMUNITIES_5: SeedCommunity[] = [
  {
    name: "Restless Society",
    instagramUrl: "https://www.instagram.com/the.restless.society/",
    events: [
      { name: "Restless December", ticketUrl: "https://restlesssociety.xyz/event/zSdp3rQXM3rT9cBMeXfL" },
    ],
  },
  {
    name: "Rooftop House",
    instagramUrl: "https://www.instagram.com/rooftophouselagos/",
    events: [
      {
        // Their 3-year anniversary is on 15 December, not the 30th.
        name: "Rooftop House Anniversary",
        ticketUrl: "https://vegazapp.com/events/rooftop-house-lagos-3-year-anniversary",
        moveDate: { from: "2026-12-30", to: "2026-12-15" },
      },
    ],
  },
];

export const SEED_COMMUNITIES_6: SeedCommunity[] = [
  {
    // Runs Ardour, which has its own Instagram.
    name: "Our Safe Haven",
    instagramUrl: "https://www.instagram.com/oursafehavennn/",
    events: [{ name: "Ardour", instagramUrl: "https://www.instagram.com/ardourrrrrr/" }],
  },
];

export const SEED_COMMUNITIES_7: SeedCommunity[] = [
  {
    // Gravity Service is Sunday Service in partnership with Zero Gravity.
    name: "Zero Gravity",
    instagramUrl: "https://www.instagram.com/zerogravitylagos/",
    events: [{ name: "Gravity Service" }],
  },
];

export const SEED_COMMUNITIES_8: SeedCommunity[] = [
  {
    name: "Kora House",
    instagramUrl: "https://www.instagram.com/kora.house.africa/",
    events: [{ name: "Kora House" }],
  },
];

export const SEED_COMMUNITIES_9: SeedCommunity[] = [
  {
    name: "Amapiano District",
    instagramUrl: "https://www.instagram.com/amapianodistrict/",
    events: [
      {
        name: "Amapiano Therapy",
        renameFrom: "Piano Therapy (Aniko)",
        ticketUrl: "https://faaji.app/party/detty1?aid=linktree",
      },
      { name: "Groove District", ticketUrl: "https://faaji.app/party/detty2?aid=linktree" },
      { name: "Woza District", ticketUrl: "https://faaji.app/party/detty3?aid=linktree" },
    ],
  },
  {
    name: "Blac Haus",
    instagramUrl: "https://www.instagram.com/blachausngr/",
    events: [{ name: "Blac Haus" }],
  },
];

export const SEED_COMMUNITIES_10: SeedCommunity[] = [
  {
    name: "Spektrum",
    instagramUrl: "https://www.instagram.com/spektrumng/",
    events: [{ name: "Element House" }, { name: "Gods of House" }],
  },
  // Mainland Service was Sunday Service with Mainland House.
  { name: "Mainland House", events: [{ name: "Mainland Service" }] },
  // Monochroma on the Mainland was Monochroma, Mainland House and Dance Èkó.
  { name: "Dance Èkó", events: [{ name: "Monochroma on the Mainland" }] },
];

const INSERT_NITES_IG = "https://www.instagram.com/inserts.wts/";

export const SEED_COMMUNITIES_11: SeedCommunity[] = [
  {
    // Runs Insert Nites, which has its own Instagram, and all three Litmas
    // nights post from it.
    name: "WeTalkSound",
    instagramUrl: "https://www.instagram.com/wetalksound/",
    events: [
      { name: "Café Riddim", instagramUrl: INSERT_NITES_IG },
      { name: "House of Assembly", instagramUrl: INSERT_NITES_IG },
      { name: "Insert Nights: Litmas", instagramUrl: INSERT_NITES_IG },
    ],
  },
];

export const SEED_COMMUNITIES_12: SeedCommunity[] = [
  {
    name: "Love In The Boulevard",
    events: [
      {
        name: "Love In The Boulevard: 2nd Anniversary",
        ticketUrl: "https://www.loveintheboulevard.com/",
        add: { date: "2026-12-29", type: "party" },
      },
    ],
  },
];

const FUTURE_FEST_TICKETS = "https://app.futurefest.live/";

// FutureFest '26 (Lagos, 11 to 20 December): shows at The Oasis.
export const SEED_COMMUNITIES_13: SeedCommunity[] = [
  {
    name: "FutureFest",
    events: [
      { name: "BLUR: Convergence", ticketUrl: FUTURE_FEST_TICKETS, add: { date: "2026-12-13", type: "fest" } },
      { name: "YBNL: The Reunion", ticketUrl: FUTURE_FEST_TICKETS, add: { date: "2026-12-18", type: "fest" } },
      { name: "M$NEY in Lagos", ticketUrl: FUTURE_FEST_TICKETS, add: { date: "2026-12-20", type: "fest" } },
    ],
  },
];

/** Details for events, matched by name. Each batch runs once and only fills
 *  in fields that are still empty. Times are "HH:MM". */
export type SeedEventLinks = {
  name: string;
  ticketUrl?: string;
  instagramUrl?: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
};

export const SEED_EVENT_LINKS_1: SeedEventLinks[] = [
  { name: "Blak Dave & Friends", instagramUrl: "https://www.instagram.com/blak_dave/" },
];

const LITMAS_TICKETS = "https://www.litmasfest.com/#tickets";

// Litmas 2.0 (23-24 Dec): one ticket page for all three nights.
export const SEED_EVENT_LINKS_2: SeedEventLinks[] = [
  { name: "Café Riddim", ticketUrl: LITMAS_TICKETS },
  { name: "House of Assembly", ticketUrl: LITMAS_TICKETS },
  { name: "Insert Nights: Litmas", ticketUrl: LITMAS_TICKETS },
];

export const SEED_EVENT_LINKS_3: SeedEventLinks[] = [
  { name: "Rave on the Beach", ticketUrl: "https://www.eventporte.com/rotb" },
];

// Times and venues from the flyers, and from event names that include them.
export const SEED_EVENT_LINKS_4: SeedEventLinks[] = [
  { name: "One Room: Chapter Two", startTime: "22:00", endTime: "06:30", venue: "Next Thought Studios" },
  { name: "Blind Rave", startTime: "22:00" },
  { name: "Kolours Extended II", startTime: "21:00" },
  { name: "Groove Station: New Year Groove (12am to 6am)", startTime: "00:00", endTime: "06:00" },
  { name: "Groove Station: Èkó Afters (5am to 10am)", startTime: "05:00", endTime: "10:00" },
];

export const SEED_EVENT_LINKS_5: SeedEventLinks[] = [
  {
    name: "Love In The Boulevard: 2nd Anniversary",
    startTime: "16:00",
    endTime: "04:00",
    venue: "Sol Beach, Elegushi Private Beach Gate 2",
  },
];

export const SEED_EVENT_LINKS_6: SeedEventLinks[] = [
  { name: "BLUR: Convergence", venue: "The Oasis" },
  { name: "YBNL: The Reunion", venue: "The Oasis" },
  { name: "M$NEY in Lagos", venue: "The Oasis" },
];

/** Lineups, in order, for events that don't have one yet. */
/** `date` limits it to one night when several share the event's name. */
export type SeedLineup = { event: string; date?: string; lineup: string[] };

export const SEED_LINEUPS_1: SeedLineup[] = [
  { event: "BLUR: Convergence", lineup: ["Kaytranada"] },
  { event: "YBNL: The Reunion", lineup: ["Olamide", "Fireboy", "Pheelz", "Young Jonn", "Adekunle Gold"] },
  {
    event: "Klub Aniko",
    lineup: [
      "Que DJ",
      "General C'Mamane",
      "J Gadget",
      "WeAreAllChemicals",
      "Axara",
      "Sunrise",
      "IDKTITO",
      "Davina.Sed",
      "Spirals",
    ],
  },
];

// Blak Dave runs Blak Dave & Friends. He's a DJ too, but not confirmed on its lineup.
export const BLAK_DAVE_IG = "https://www.instagram.com/blak_dave/";

export const SEED_COMMUNITIES_14: SeedCommunity[] = [
  { name: "Blak Dave", instagramUrl: BLAK_DAVE_IG, events: [{ name: "Blak Dave & Friends" }] },
];

export const SEED_EVENT_LINKS_7: SeedEventLinks[] = [
  { name: "Latitude and Friends", instagramUrl: "https://www.instagram.com/latitudenfrenns/" },
];

/** Events that aren't run by a community in the app, added if no event has
 *  that name yet. Details (venue, links) are filled in where empty. */
export type SeedNewEvent = SeedEventLinks & { date: string; type: EventType; lineup?: string[] };

// Comedy shows (from Arise News' December guide).
export const SEED_NEW_EVENTS_1: SeedNewEvent[] = [
  {
    date: "2026-12-12",
    name: "Kennyblaq Reckless Musicomedy Festival",
    type: "comedy",
    venue: "Mobolaji Johnson Arena, TBS",
    lineup: ["Kenny Blaq"],
  },
  {
    date: "2026-12-13",
    name: "Punchline Live 5.0",
    type: "comedy",
    venue: "Alliance Française (Mike Adenuga Centre), Ikoyi",
    lineup: ["Punchline Amund", "Cobhams Asuquo", "Kenny Blaq", "Omobaba No. 1"],
  },
];

/** An event on one date, renamed (if it still has its old name) and given
 *  details where they're empty. For repeats that share a name but differ by day;
 *  `name` can equal `from` to only fill in details. */
export type SeedDatedEvent = SeedEventLinks & { date: string; from: string };

// Soak-a-thon is three Mondays, each at a different venue with its own tickets.
// They keep the one name.
export const SEED_DATED_EVENTS_1: SeedDatedEvent[] = [
  {
    date: "2026-12-14",
    from: "Soak-a-thon",
    name: "Soak-a-thon",
    ticketUrl: "https://soakers.cc/soaka-thon-day-1",
    startTime: "20:00",
    venue: "Ikeja City Mall",
  },
  {
    date: "2026-12-21",
    from: "Soak-a-thon",
    name: "Soak-a-thon",
    ticketUrl: "https://soakers.cc/soaka-thon-day-2",
    startTime: "20:00",
    venue: "Queens Park Event Centre, Oniru",
  },
  {
    date: "2026-12-28",
    from: "Soak-a-thon",
    name: "Soak-a-thon",
    ticketUrl: "https://soakers.cc/soaka-thon-day-3",
    startTime: "20:00",
    venue: "Glitz Event Centre, Lekki",
  },
];

export const SEED_COMMUNITIES_15: SeedCommunity[] = [
  {
    name: "Soakers",
    events: [{ name: "Soak-a-thon" }],
  },
  {
    name: "Sweat It Out",
    instagramUrl: "https://www.instagram.com/sweatitoutlagos/",
    // Their 50th: SIO XXXXX.
    events: [{ name: "Sweat It Out XXXXX", renameFrom: "Sweat-it-out" }],
  },
];

export const SEED_EVENT_LINKS_8: SeedEventLinks[] = [
  { name: "Sweat It Out XXXXX", startTime: "22:30", venue: "Nexthought Creative Hub, Elegushi Beach, Lekki" },
];

export const SEED_LINEUPS_2: SeedLineup[] = [
  {
    event: "Sweat It Out XXXXX",
    // Room 1, then Room 2.
    lineup: ["Sons of Ubuntu", "Jarlight", "Ayòfáwo", "DJ Tomce / Dr Love", "Captain Starbird", "IDKTITO"],
  },
];

// Dance Èkó Festival 2026 at Orange Island. The first-wave lineup doesn't say
// which day each act plays, so both days get it for now.
const DANCE_EKO_FIRST_WAVE = ["Heavy-K", "Phaphane", "Aniko", "Blak Dave", "Soundsoface"];

export const SEED_EVENT_LINKS_9: SeedEventLinks[] = [
  { name: "Dance Èkó (Day 1)", venue: "Orange Island", ticketUrl: "https://www.danceeko.com/" },
  { name: "Dance Èkó (Day 2)", venue: "Orange Island", ticketUrl: "https://www.danceeko.com/" },
];

export const SEED_LINEUPS_3: SeedLineup[] = [
  { event: "Dance Èkó (Day 1)", lineup: DANCE_EKO_FIRST_WAVE },
  { event: "Dance Èkó (Day 2)", lineup: DANCE_EKO_FIRST_WAVE },
];

// An earlier version named them "Soak-a-thon Day 1" to "Day 3"; put the plain name back.
export const SEED_COMMUNITIES_16: SeedCommunity[] = [
  {
    name: "Soakers",
    events: [1, 2, 3].map((n) => ({ name: "Soak-a-thon", renameFrom: `Soak-a-thon Day ${n}` })),
  },
];

// Blak Dave & Friends national tour: 18 Dec is in Ibadan, 25 Dec in Lagos.
// Lineup for the 18th so far.
export const SEED_EVENT_LINKS_10: SeedEventLinks[] = [{ name: "Blak Dave & Friends", ticketUrl: "https://www.bdaf.live/" }];

export const SEED_DATED_EVENTS_2: SeedDatedEvent[] = [
  { date: "2026-12-18", from: "Blak Dave & Friends", name: "Blak Dave & Friends", venue: "Ibadan" },
];

export const SEED_LINEUPS_4: SeedLineup[] = [
  { event: "Blak Dave & Friends", date: "2026-12-18", lineup: ["Sunrise", "Naija House Mafia"] },
];

// Lineups from the flyers. b2b pairs stay together as one entry, as in the admin form.
const GC_ANNIVERSARY = [
  "Abiodun",
  "AFTRS b2b KOD",
  "Axara b2b Billysroom b2b Sunrise",
  "Bigfootinyourface b2b Osagie",
  "Blak Dave",
  "Blackseid",
  "Dada",
  "DAM!",
  "Damie",
  "DJ Latitude",
  "DJ Wafa",
  "Gr8nes Voke",
  "MSSNGR",
  "Muri Thunder b2b Oko Madam",
  "Nasty Mane",
  "Syefyee",
];

export const SEED_LINEUPS_5: SeedLineup[] = [
  {
    event: "One Room: Chapter Two",
    lineup: ["Blackseid", "Bigfootinyourface b2b Osagie", "Doghousetv", "Funsyde", "Earthsurfing", "Damie", "Nasty Mane"],
  },
  // Group Collective's 2nd anniversary (Euphoria), 3pm on the 5th to 1pm on the 6th.
  { event: "V8 (Evening)", lineup: GC_ANNIVERSARY },
  { event: "V8 (Morning)", lineup: GC_ANNIVERSARY },
  {
    event: "Rooftop House Anniversary",
    lineup: [
      "IMJ b2b Axara",
      "Yosa",
      "Yanfssss",
      "Earthsurfing",
      "Banz",
      "DMLR b2b CTRLK",
      "Jujuofthe234",
      "The Hause",
      "Don Paapi",
    ],
  },
  // So far.
  { event: "House Arrest", lineup: ["State Offf"] },
  { event: "Rave on the Beach", lineup: ["Akiid"] },
  // In set order, 7pm to 3am.
  {
    event: "Blac Haus",
    lineup: [
      "Fabiyo",
      "KND (King Nonso Duke)",
      "Sunrise",
      "Tobzy",
      "Kikelomo b2b WeAreAllChemicals",
      "Maze b2b Mxtreme",
      "Azzi On The Beat",
    ],
  },
];

export const SEED_EVENT_LINKS_11: SeedEventLinks[] = [
  { name: "V8 (Evening)", startTime: "15:00" },
  { name: "V8 (Morning)", endTime: "13:00" },
  { name: "Rooftop House Anniversary", startTime: "21:00", endTime: "06:00" },
  { name: "Rave on the Beach", startTime: "18:00", endTime: "06:00" },
  {
    name: "Blac Haus",
    startTime: "19:00",
    endTime: "03:00",
    venue: "Muri Okunola Park",
    ticketUrl: "https://theblachaus.com/",
  },
];

// Gods of House, Element House's 11th anniversary.
export const SEED_LINEUPS_6: SeedLineup[] = [
  {
    event: "Gods of House",
    lineup: [
      "Shimza",
      "Sofiya Nzau",
      "Skillz",
      "Aniko",
      "Pa Ngu",
      "Sons of Ubuntu",
      "Tobi Peter",
      "Kevin LNDN",
      "KND (King Nonso Duke)",
      "Kolors",
      "AFTRS",
      "Ayotee",
      "Esoterica",
      "Moononearth",
    ],
  },
];

export const SEED_EVENT_LINKS_12: SeedEventLinks[] = [
  {
    name: "Gods of House",
    startTime: "18:00",
    venue: "White Stone Event Centre, Oniru",
    ticketUrl: "https://goh.spektrum.live/",
  },
];

/** Artists renamed after they were added. If an artist already has the new
 *  name, the old one is merged into it. */
export type SeedArtistRename = { from: string; to: string };

// King Nonso Duke goes by KND; the first lineup that had him called him "King Nonso".
export const SEED_ARTIST_RENAMES_1: SeedArtistRename[] = [{ from: "King Nonso", to: "KND (King Nonso Duke)" }];

/** Names added to a lineup that already has acts, if they aren't on it yet.
 *  `at: "start"` puts them first (headliners), in the order given. */
export type SeedLineupAdd = { event: string; date?: string; names: string[]; at: "start" | "end" };

// Dance Èkó Day 1 headliners, announced after the first wave.
export const SEED_LINEUP_ADDS_1: SeedLineupAdd[] = [
  { event: "Dance Èkó (Day 1)", date: "2026-12-19", names: ["Bun Xapa", "JNR SA"], at: "start" },
];

// Monochroma on the Mainland (28 Nov): Room 1, then Room 2, each in set order.
export const SEED_LINEUPS_7: SeedLineup[] = [
  {
    event: "Monochroma on the Mainland",
    lineup: [
      "Thrpy Hrse",
      "Banz",
      "Faëm",
      "Blak Dave",
      "Proton b2b Partyboy",
      "Yanfssss",
      "KND b2b Icey",
      "KOD",
      "Marquay",
      "Syefyee b2b Shoklate",
      "Soundsoface",
      "Finding Alli",
    ],
  },
];

export const SEED_EVENT_LINKS_13: SeedEventLinks[] = [
  {
    name: "Monochroma on the Mainland",
    startTime: "21:00",
    endTime: "06:00",
    venue: "Euphoria 360 Hub, Ikeja",
    ticketUrl: "https://www.monochroma.live/",
  },
];

/** Artists' Instagram links, filled in only where an artist has none yet (so an
 *  admin's edit wins). Adds the artist if they aren't in the app yet. `kind`
 *  replaces the default "dj" (an admin's other choice stays). */
export type SeedArtistLink = { name: string; instagramUrl?: string; kind?: ArtistKind };

export const SEED_ARTIST_LINKS_1: SeedArtistLink[] = [
  { name: "KND", instagramUrl: "https://www.instagram.com/kingnonsoduke/" },
  { name: "Aniko", instagramUrl: "https://www.instagram.com/aniko.xyz/" },
  // WAAC.
  { name: "WeAreAllChemicals", instagramUrl: "https://www.instagram.com/blessing_ewona/" },
  { name: "Yosa", instagramUrl: "https://www.instagram.com/yosa.jpeg/" },
  // Plays b2b with Partyboy as "Proton b2b Partyboy".
  { name: "Proton", instagramUrl: "https://www.instagram.com/being__proton/" },
  { name: "Finding Alli", instagramUrl: "https://www.instagram.com/findingalli_/" },
  { name: "Nasty Mane", instagramUrl: "https://www.instagram.com/nm_mp3/" },
  // Plays b2b with Osagie.
  { name: "Bigfootinyourface", instagramUrl: "https://www.instagram.com/bigfootinyourface/" },
  // Plays b2b with Proton.
  { name: "Partyboy", instagramUrl: "https://www.instagram.com/partyboydafe/" },
  { name: "KOD", instagramUrl: "https://www.instagram.com/livewith_kod/" },
  { name: "Abiodun", instagramUrl: "https://www.instagram.com/abiodun__/" },
  { name: "Blackseid", instagramUrl: "https://www.instagram.com/blackseidthedj/" },
  { name: "Shimza", instagramUrl: "https://www.instagram.com/shimza.dj/" },
  { name: "Pa Ngu", instagramUrl: "https://www.instagram.com/pa_ngu_official/" },
  { name: "Sons of Ubuntu", instagramUrl: "https://www.instagram.com/sonsofubuntu/" },
  { name: "Tobi Peter", instagramUrl: "https://www.instagram.com/tobipeter8/" },
  { name: "Kevin LNDN", instagramUrl: "https://www.instagram.com/kevinlndn_beats/" },
  { name: "AFTRS", instagramUrl: "https://www.instagram.com/__aftrs/" },
  { name: "Ayotee", instagramUrl: "https://www.instagram.com/ayoteerocks/", kind: "live" },
  { name: "Marquay", instagramUrl: "https://www.instagram.com/iam.marquay/" },
  { name: "Banz", instagramUrl: "https://www.instagram.com/banz_gram/" },
  { name: "Soundsoface", instagramUrl: "https://www.instagram.com/soundsoface/" },
  // Plays b2b with Syefyee.
  { name: "Shoklate", instagramUrl: "https://www.instagram.com/_tallglassofchocolate/" },
  { name: "Syefyee", instagramUrl: "https://www.instagram.com/syefyee/" },
  { name: "Oko Madam", instagramUrl: "https://www.instagram.com/okomadam.wav/" },
  { name: "Muri Thunder", instagramUrl: "https://www.instagram.com/muri_thunderr/" },
  { name: "IDKTITO", instagramUrl: "https://www.instagram.com/idktito_/" },
  { name: "Doghousetv", instagramUrl: "https://www.instagram.com/doghousetvvv/" },
  // Funsyde is Sigag's alter ego: one artist, under the name they're billed by.
  { name: "Funsyde", instagramUrl: "https://www.instagram.com/sigaglauren/" },
  { name: "Earthsurfing", instagramUrl: "https://www.instagram.com/earthsurfing_/" },
];

// King Nonso Duke goes by KND on flyers, and splitting "KND b2b Icey" into its
// artists makes a "KND". Settle on that name, merging the longer one into it
// (runs after the b2b split, so it catches the "KND" the split adds).
// Sigag and Funsyde are the same person; any "Sigag" folds into Funsyde.
export const SEED_ARTIST_RENAMES_2: SeedArtistRename[] = [
  { from: "KND (King Nonso Duke)", to: "KND" },
  { from: "Sigag", to: "Funsyde" },
];

// Handles tagged in the flyers' captions: Rooftop House's anniversary, Sweat It
// Out XXXXX, Rave on the Beach, and House Arrest's post.
export const SEED_ARTIST_LINKS_2: SeedArtistLink[] = [
  { name: "IMJ", instagramUrl: "https://www.instagram.com/imj.ish/" },
  { name: "Axara", instagramUrl: "https://www.instagram.com/axarathedj/" },
  { name: "Yanfssss", instagramUrl: "https://www.instagram.com/ayanfe.ol/" },
  { name: "DMLR", instagramUrl: "https://www.instagram.com/dmlr.wav/" },
  { name: "CTRLK", instagramUrl: "https://www.instagram.com/ctrlk.dj/" },
  { name: "Jujuofthe234", instagramUrl: "https://www.instagram.com/jujuofthe234/" },
  { name: "The Hause", instagramUrl: "https://www.instagram.com/thehausehold/" },
  { name: "Don Paapi", instagramUrl: "https://www.instagram.com/officialdonpaapi/" },
  { name: "DJ Tomce / Dr Love", instagramUrl: "https://www.instagram.com/sio_dj_tomce_dr_love/" },
  { name: "Ayòfáwo", instagramUrl: "https://www.instagram.com/ayofawo/" },
  { name: "Captain Starbird", instagramUrl: "https://www.instagram.com/captain.starbird/" },
  { name: "Akiid", instagramUrl: "https://www.instagram.com/akiidmusiq_sa/" },
  { name: "State Offf", instagramUrl: "https://www.instagram.com/stateofff___/" },
];

/** Communities renamed after they were added. Keeps the community (its id,
 *  followers and events) and only changes the name; if one already has the new
 *  name, the old one is merged into it. */
export type SeedCommunityRename = { from: string; to: string };

export const SEED_COMMUNITY_RENAMES_1: SeedCommunityRename[] = [{ from: "303", to: "303 Garage" }];

const SUNDAY_SERVICE_TICKETS = "https://www.sundayservice.live/";

export const SEED_COMMUNITIES_17: SeedCommunity[] = [
  // Their first midweek service, with Sons of Ubuntu and friends.
  { name: "Sunday Service", events: [{ name: "Midweek Service", add: { date: "2026-12-09", type: "rave" } }] },
  {
    // Groove Station runs its own nights; its site has the Welcome Groove on Fri 18 Dec.
    name: "Groove Station",
    events: [
      { name: "Groove Station: Ke Dezemba" },
      { name: "Groove District" },
      { name: "Groove Station: Dance Èkó Welcome Groove", moveDate: { from: "2026-12-17", to: "2026-12-18" } },
      { name: "Groove Station: Èkó Afters (5am to 10am)" },
      { name: "Groove Station: Christmas Groove", add: { date: "2026-12-24", type: "rave" } },
      { name: "Groove Station: New Year Groove (12am to 6am)" },
    ],
  },
  // Christmas Groove is an Insert Nights takeover.
  { name: "WeTalkSound", events: [{ name: "Groove Station: Christmas Groove" }] },
  { name: "Mutual Friends", instagramUrl: "https://www.instagram.com/mutualfriendsx/", events: [{ name: "Mutual Friends" }] },
  {
    name: "303 Garage",
    instagramUrl: "https://www.instagram.com/303garage.ng/",
    events: [
      // Their 24 Dec night is Mainland Garage (Reset V: Aurora).
      { name: "Mainland Garage", renameFrom: "303" },
      { name: "Alli's Room", ticketUrl: "https://www.allisroom.com/", add: { date: "2026-12-13", type: "rave" } },
      { name: "WAC People x 303", add: { date: "2026-12-29", type: "rave" } },
      { name: "303 Garage: Experiment XVII", add: { date: "2026-11-26", type: "rave" } },
    ],
  },
  // Mainland Garage is a collaboration with Mainland House.
  { name: "Mainland House", events: [{ name: "Mainland Garage" }] },
  {
    name: "HouseHouseHouse",
    instagramUrl: "https://www.instagram.com/housexhousexhouse/",
    events: [{ name: "House House House: Lagos", add: { date: "2026-12-19", type: "rave" } }],
  },
  { name: "Group Therapy", events: [{ name: "Group Therapy XV", add: { date: "2026-11-06", type: "rave" } }] },
  // The Last Dance is on the 28th (their flyer), not the 27th.
  { name: "PM2AM", events: [{ name: "PM2AM: The Last Dance", moveDate: { from: "2026-12-27", to: "2026-12-28" } }] },
  // Void House is Group Collective's; Vol. III was with AFTRHRS.
  {
    name: "Group Collective",
    events: [{ name: "Void House Vol. III", ticketUrl: "https://void-house.tikka.cloud/", add: { date: "2026-11-07", type: "rave" } }],
  },
  { name: "AFTRHRS", instagramUrl: "https://www.instagram.com/aftrhrs.ng/", events: [{ name: "Void House Vol. III" }] },
  {
    // Ardour on 13 Nov; their December night is the one called just "Ardour".
    name: "Our Safe Haven",
    events: [
      {
        name: "Ardour: The Ones Who Set the Pulse",
        instagramUrl: "https://www.instagram.com/ardourrrrrr/",
        ticketUrl: "https://ardour.ink/",
        add: { date: "2026-11-13", type: "rave" },
      },
    ],
  },
  {
    name: "AfroFete",
    instagramUrl: "https://www.instagram.com/afrofete_/",
    events: [{ name: "PM2AM x AfroFete: Tropicana Homecoming" }],
  },
  {
    name: "Afroverified",
    instagramUrl: "https://www.instagram.com/afroverified/",
    events: [{ name: "PM2AM x AfroVerified: Sweet & Reckless" }],
  },
];

/** A link replaced only if it's still the one seeded before, so an admin's
 *  own change stays. */
export type SeedLinkReplace = { name: string; field: "ticketUrl" | "instagramUrl"; from: string; to: string };

export const SEED_LINK_REPLACES_1: SeedLinkReplace[] = [
  {
    name: "Groove District",
    field: "ticketUrl",
    from: "https://faaji.app/party/detty2?aid=linktree",
    to: "https://faaji.app/party/pay/6afb15c8c4c3dc001510d854",
  },
  { name: "Dance Èkó (Day 1)", field: "ticketUrl", from: "https://www.danceeko.com/", to: "https://danceeko.com/tickets#tickets" },
  { name: "Dance Èkó (Day 2)", field: "ticketUrl", from: "https://www.danceeko.com/", to: "https://danceeko.com/tickets#tickets" },
];

export const SEED_EVENT_LINKS_14: SeedEventLinks[] = [
  { name: "Runway Service", startTime: "18:00", venue: "Shiro, Landmark Village, Oniru", ticketUrl: SUNDAY_SERVICE_TICKETS },
  { name: "Midweek Service", startTime: "18:00", venue: "Auto Haus, Lekki Phase 1", ticketUrl: "https://eventporte.com/midweek" },
  { name: "Mainland Service", startTime: "16:00", venue: "Triple C Event Center, Sabo, Yaba", ticketUrl: SUNDAY_SERVICE_TICKETS },
  { name: "Mutual Friends", startTime: "21:00", endTime: "05:00", venue: "The Good Village, Lekki" },
  { name: "Alli's Room", startTime: "16:00", endTime: "23:00" },
  { name: "303 Garage: Experiment XVII", startTime: "21:00", venue: "Adrenaline Lounge, Akoka, Yaba" },
  {
    name: "Latitude and Friends",
    startTime: "19:00",
    endTime: "05:00",
    venue: "Sixty by Chef Lu, Yaba",
    ticketUrl: "https://www.pv.rsvp/latitude-and-friends",
  },
  { name: "Element House", venue: "White Stone Event Centre, Oniru", ticketUrl: "https://www.spektrum.live/" },
  { name: "PM2AM x AfroVerified: Sweet & Reckless", startTime: "22:00", venue: "Casa 45, Victoria Island" },
  { name: "PM2AM x AfroFete: Tropicana Homecoming", startTime: "19:00", endTime: "06:00", venue: "Voda Beach Club" },
  {
    name: "PM2AM: The Last Dance",
    startTime: "21:00",
    endTime: "05:00",
    venue: "Casa 45, Victoria Island",
    ticketUrl: "https://www.pm2amgang.com/",
  },
  { name: "House House House: Lagos", startTime: "22:00", venue: "Secret location (guest list)" },
  { name: "Groove District", startTime: "21:00", venue: "Casa 45, Victoria Island" },
  { name: "Amapiano Therapy", startTime: "21:00", venue: "Casa 45, Victoria Island" },
  { name: "Ardour: The Ones Who Set the Pulse", venue: "Glitz Event Centre, Lekki" },
  { name: "Void House Vol. III", startTime: "21:00", endTime: "06:00", venue: "Pop Landmark, Oniru" },
];

// South Social runs most Fridays; this flyer is for the 4th.
export const SEED_DATED_EVENTS_3: SeedDatedEvent[] = [
  {
    date: "2026-12-04",
    from: "South Social",
    name: "South Social",
    startTime: "20:00",
    venue: "Curate Lagos, Oniru",
    ticketUrl: "https://thechibyverse.com/",
  },
];

export const SEED_LINEUPS_8: SeedLineup[] = [
  {
    event: "Runway Service",
    lineup: ["Chidera", "Shewolf", "Revibe", "Kevin LNDN", "Icey", "Jamie Black", "Special Stanley"],
  },
  { event: "Midweek Service", lineup: ["Sons of Ubuntu", "Bigfootinyourface", "Chidera", "Revibe"] },
  {
    event: "Mainland Service",
    lineup: ["Chidera", "King", "Marquay", "Revibe", "Pa Ngu", "Kiss", "KND", "Azzi On The Beat", "Banz"],
  },
  {
    event: "Group Therapy XV",
    lineup: [
      "Jamie",
      "Eunice Beckmann",
      "Aniko",
      "WeAreAllChemicals",
      "Black Elektronika",
      "Naija House Mafia",
      "Monicashflow",
      // Same pair as on Group Collective's anniversary lineup.
      "Muri Thunder b2b Oko Madam",
    ],
  },
  {
    event: "Mutual Friends",
    lineup: ["WeAreAllChemicals", "KND", "DMLR", "Deja Vu", "Ify", "Muri Thunder", "Dcon", "Marquay"],
  },
  { event: "303 Garage: Experiment XVII", lineup: ["Duub", "Visky Beat", "Kleros", "Fatimagbo", "Messengr", "King"] },
  {
    event: "South Social",
    date: "2026-12-04",
    lineup: ["DJ Tohbahd", "DJ Peejaay", "Farati", "Etee", "Rola", "DJ Naffy", "Seyi Millez", "Ibeh"],
  },
  { event: "Element House", lineup: ["Desiree", "Laolu", "Tefo Foxx", "S Fly"] },
  {
    // DJs, then MCs. Uncle Peejaay is DJ Peejaay (same Instagram).
    event: "PM2AM x AfroVerified: Sweet & Reckless",
    lineup: ["DJ Azeez", "Dynamiite", "Ezetimestwo", "OKP", "Pampam", "Phia", "DJ Peejaay", "Adelz", "Ibeh"],
  },
  {
    // Al Xapo headlines; Nino b2b Frvky is the Groove Station takeover; Bala and Active Boy are hype.
    event: "Groove District",
    lineup: ["Al Xapo", "Rad", "Duretti", "Smeez & D3an", "Nino b2b Frvky", "Neezybeats", "Csta", "Bala", "Active Boy"],
  },
  {
    // Aniko headlines; then the hype men.
    event: "Amapiano Therapy",
    lineup: ["Aniko", "Ify", "DJ Rabbit", "Smeez & D3an", "Bonamax", "Nino", "Dai", "Active Boy", "Bala", "Collins of Hype"],
  },
  {
    event: "Ardour: The Ones Who Set the Pulse",
    lineup: ["Yosa", "Tosar", "Jujuofthe234", "Kiss b2b Axara", "Azzi On The Beat", "KND", "Oko Madam"],
  },
  {
    event: "Void House Vol. III",
    lineup: [
      "DJ Tee",
      "Azzi On The Beat",
      "IDKTITO",
      "Momentum",
      "Nasty Mane b2b Finding Alli",
      "Sunrise",
      "Six7even",
      "Bigfootinyourface b2b Osagie",
    ],
  },
  // So far; Captain Lulaz hosts.
  { event: "PM2AM x AfroFete: Tropicana Homecoming", lineup: ["Ms Lani", "DJ Azeez", "Captain Lulaz"] },
  {
    // DJs, then the UduRoom live cypher.
    event: "House House House: Lagos",
    lineup: [
      "Funky Blackman",
      "Ayòfáwo",
      "Gr8nes Voke",
      "G.rizo",
      "Jarlight",
      "JimiDek",
      "Beelove",
      "Finn",
      "Idaya",
      "Nebbie",
      "Ovye",
      "Raldie",
      "RONR",
      "Yan'kin",
    ],
  },
];

const ig = (handle: string) => `https://www.instagram.com/${handle}/`;

// Handles tagged in these flyers' captions, plus the hosts and live acts.
export const SEED_ARTIST_LINKS_3: SeedArtistLink[] = [
  { name: "Chidera", instagramUrl: ig("this_is_chidera") },
  { name: "Shewolf", instagramUrl: ig("shewolfdj") },
  { name: "Revibe", instagramUrl: ig("234revibe") },
  { name: "Icey", instagramUrl: ig("icey.wav") },
  { name: "Jamie Black", instagramUrl: ig("jamieblack.wav") },
  { name: "Special Stanley", instagramUrl: ig("specialstanley") },
  { name: "King", instagramUrl: ig("kingthedj.1") },
  { name: "Kiss", instagramUrl: ig("kiss.haus") },
  { name: "Azzi On The Beat", instagramUrl: ig("azzi_onthebeat") },
  { name: "Jamie", instagramUrl: ig("this_is_jamiie") },
  { name: "Eunice Beckmann", instagramUrl: ig("eunicebeckmann") },
  { name: "Black Elektronika", instagramUrl: ig("blackelektronika") },
  { name: "Naija House Mafia", instagramUrl: ig("naijahousemafia") },
  { name: "Monicashflow", instagramUrl: ig("monicashflow") },
  { name: "Deja Vu", instagramUrl: ig("maybe_dejavu") },
  { name: "Dcon", instagramUrl: ig("dcon.trolroom") },
  { name: "Ify", instagramUrl: ig("5starr_ify") },
  { name: "DJ Tohbahd", instagramUrl: ig("djtohbahd") },
  { name: "DJ Peejaay", instagramUrl: ig("dj_peejaay") },
  { name: "Farati", instagramUrl: ig("farati.fm") },
  { name: "Etee", instagramUrl: ig("whoisetee") },
  { name: "Rola", instagramUrl: ig("officialrola._") },
  { name: "DJ Naffy", instagramUrl: ig("naffythedeejay") },
  { name: "Seyi Millez", instagramUrl: ig("seyimillez"), kind: "host" },
  { name: "Ibeh", instagramUrl: ig("ebuka_ib"), kind: "host" },
  { name: "DJ Latitude", instagramUrl: ig("dj_latitude") },
  { name: "Desiree", instagramUrl: ig("desiree_rsa") },
  { name: "DJ Azeez", instagramUrl: ig("azeezkasumu") },
  { name: "Dynamiite", instagramUrl: ig("djdynamiite") },
  { name: "Ezetimestwo", instagramUrl: ig("ezetimestwo") },
  { name: "OKP", instagramUrl: ig("dj_okp") },
  { name: "Pampam", instagramUrl: ig("_djpampam") },
  { name: "Phia", instagramUrl: ig("sophiaobi_") },
  { name: "Adelz", instagramUrl: ig("adelz.jor"), kind: "host" },
  { name: "Ms Lani", instagramUrl: ig("ms._lani") },
  { name: "Captain Lulaz", instagramUrl: ig("captainlulaz"), kind: "host" },
  { name: "DJ Tee", instagramUrl: ig("iam_teevibes") },
  { name: "Momentum", instagramUrl: ig("the.momentumm") },
  { name: "Six7even", instagramUrl: ig("djsix7even") },
  // Sunrise is Munachi Abii.
  { name: "Sunrise", instagramUrl: ig("munachiabii") },
  { name: "Osagie", instagramUrl: ig("osag.iele") },
  ...["Bala", "Active Boy", "Collins of Hype"].map((name): SeedArtistLink => ({ name, kind: "host" })),
  ...["Beelove", "Finn", "Idaya", "Nebbie", "Ovye", "Raldie", "RONR", "Yan'kin"].map(
    (name): SeedArtistLink => ({ name, kind: "live" }),
  ),
];

/** An event listed twice: `from` is folded into `into` (picks, communities and
 *  any details `into` is missing), then removed. */
export type SeedEventMerge = { from: { name: string; date: string }; into: { name: string; date: string } };

// "Mainland House" on 24 Dec was the same night as Mainland Garage.
export const SEED_EVENT_MERGES_1: SeedEventMerge[] = [
  { from: { name: "Mainland House", date: "2026-12-24" }, into: { name: "Mainland Garage", date: "2026-12-24" } },
];

/** Events that aren't happening, removed with their picks and flyer. */
export type SeedEventRemoval = { name: string; date: string };

// Not on Groove Station's own list of nights.
export const SEED_EVENT_REMOVALS_1: SeedEventRemoval[] = [{ name: "Groove Station", date: "2026-12-12" }];

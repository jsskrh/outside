import "server-only";
import { MongoClient, MongoServerError, type Binary, type Db, type ObjectId } from "mongodb";
import { renameInSets, resolveLineup, splitBackToBacks } from "./acts";
import { communityKey, splitAct } from "./lineup";
import { isInstagram } from "./links";
import {
  SEED_COMMUNITIES_1,
  SEED_COMMUNITIES_2,
  SEED_COMMUNITIES_3,
  SEED_COMMUNITIES_4,
  SEED_COMMUNITIES_5,
  SEED_COMMUNITIES_6,
  SEED_COMMUNITIES_7,
  SEED_COMMUNITIES_8,
  SEED_COMMUNITIES_9,
  SEED_COMMUNITIES_10,
  SEED_COMMUNITIES_11,
  SEED_COMMUNITIES_12,
  SEED_COMMUNITIES_13,
  SEED_COMMUNITIES_14,
  SEED_COMMUNITIES_15,
  SEED_COMMUNITIES_16,
  SEED_DATED_EVENTS_1,
  SEED_DATED_EVENTS_2,
  BLAK_DAVE_IG,
  SEED_EVENT_LINKS_1,
  SEED_EVENT_LINKS_2,
  SEED_EVENT_LINKS_3,
  SEED_EVENT_LINKS_4,
  SEED_EVENT_LINKS_5,
  SEED_EVENT_LINKS_6,
  SEED_EVENT_LINKS_7,
  SEED_EVENT_LINKS_8,
  SEED_EVENT_LINKS_9,
  SEED_EVENT_LINKS_10,
  SEED_EVENT_LINKS_11,
  SEED_EVENT_LINKS_12,
  SEED_NEW_EVENTS_1,
  SEED_LINEUPS_1,
  SEED_LINEUPS_2,
  SEED_LINEUPS_3,
  SEED_LINEUPS_4,
  SEED_LINEUPS_5,
  SEED_LINEUPS_6,
  SEED_ARTIST_RENAMES_1,
  SEED_ARTIST_RENAMES_2,
  SEED_LINEUP_ADDS_1,
  SEED_LINEUPS_7,
  SEED_EVENT_LINKS_13,
  SEED_ARTIST_LINKS_1,
  SEED_ARTIST_LINKS_2,
  SEED_ARTIST_LINKS_3,
  SEED_COMMUNITY_RENAMES_1,
  SEED_COMMUNITIES_17,
  SEED_LINK_REPLACES_1,
  SEED_EVENT_LINKS_14,
  SEED_DATED_EVENTS_3,
  SEED_LINEUPS_8,
  SEED_EVENT_MERGES_1,
  SEED_EVENT_REMOVALS_1,
  type SeedArtistLink,
  type SeedArtistRename,
  type SeedCommunity,
  type SeedCommunityRename,
  type SeedEventMerge,
  type SeedEventRemoval,
  type SeedLinkReplace,
  type SeedDatedEvent,
  type SeedLineup,
  type SeedLineupAdd,
  type SeedNewEvent,
  type SeedEventLinks,
} from "./seed-communities";
import { SEED_EVENTS } from "./seed-events";
import { guessArtistKind, type ArtistKind, type EventStatus, type EventType, type Status } from "./types";

export type UserDoc = {
  _id: ObjectId;
  googleId: string;
  email: string;
  name: string;
  image: string | null;
  shareToken?: string;
  /** Secret part of their private calendar feed link, if they turned it on. */
  calendarToken?: string;
  /** Communities they follow, and since when (events added after that count
   *  as new for them). */
  follows?: { id: ObjectId; since: Date }[];
  createdAt: Date;
  lastSignInAt: Date;
  /** Updated at most once an hour while they use the app. */
  lastSeenAt?: Date;
};

/** Someone given admin rights in the app, by email, so they can be added
 *  before they first sign in. Owners (ADMIN_EMAILS) aren't stored here. */
export type AdminDoc = {
  _id: ObjectId;
  email: string; // lower case
  addedBy: ObjectId;
  createdAt: Date;
};

export type SuggestionStatus = "pending" | "added" | "dismissed";

/** An event a member suggested, waiting for an admin. */
export type SuggestionDoc = {
  _id: ObjectId;
  userId: ObjectId;
  name: string;
  date: string; // YYYY-MM-DD
  type: EventType;
  url: string;
  note: string;
  status: SuggestionStatus;
  eventId?: ObjectId; // the event it became, once added
  handledBy?: ObjectId;
  handledAt?: Date;
  createdAt: Date;
};

/** An artist on event lineups: a DJ, live act, comedian or host. */
export type DJDoc = {
  _id: ObjectId;
  name: string;
  /** Lower-case name, unique, so lineups reuse the same DJ. */
  nameKey: string;
  instagramUrl: string;
  /** Missing on artists added before kinds existed; read as "dj". */
  kind?: ArtistKind;
  /** Set on a b2b or b3b set: the artists in it, in billing order. The set
   *  is an artist of its own so it can have a nickname and an Instagram. */
  members?: ObjectId[];
  /** Their photo: a square image in `images`. */
  photo?: { id: ObjectId; width: number; height: number } | null;
  /** Set on an alter ego: the artist's main name (Funsyde → Sigag Lauren). */
  aliasOf?: ObjectId;
  createdAt: Date;
};

/** An uploaded image (event flyers). Never changed once stored: a new flyer
 *  is a new image, so it can be cached forever. */
export type ImageDoc = {
  _id: ObjectId;
  data: Binary;
  contentType: string;
  width: number;
  height: number;
  bytes: number;
  createdBy: ObjectId;
  createdAt: Date;
};

/** What an admin or owner changed. "people" entries (admins, members,
 *  blocks) are shown to owners only. Kept for six months. */
export type ActivityDoc = {
  _id: ObjectId;
  at: Date;
  actorId: ObjectId;
  actorName: string;
  area: "events" | "communities" | "djs" | "suggestions" | "people";
  text: string; // e.g. "cancelled Klub Aniko (Fri 11 Dec)"
};

/** Someone an owner removed and blocked from signing in again. */
export type BlockDoc = {
  _id: ObjectId;
  googleId: string;
  email: string;
  name: string;
  blockedBy: ObjectId;
  createdAt: Date;
};

export type EventDoc = {
  _id: ObjectId;
  date: string; // YYYY-MM-DD
  name: string;
  type: EventType;
  ticketUrl?: string;
  instagramUrl?: string;
  communityIds?: ObjectId[];
  startTime?: string; // "HH:MM"
  endTime?: string; // "HH:MM"
  venue?: string;
  /** Shared by events created together as weekly repeats. */
  seriesId?: ObjectId | null;
  /** Missing or "" means it's on. */
  status?: EventStatus;
  /** Acts playing, in running order: artists, or b2b/b3b sets of them. */
  lineup?: ObjectId[];
  /** The event's flyer: an image in `images`, and its size. */
  flyer?: { id: ObjectId; width: number; height: number } | null;
  /** Old single link, moved into ticketUrl or instagramUrl on startup. */
  url?: string;
  order: number;
  createdAt: Date;
};

export type CommunityDoc = {
  _id: ObjectId;
  name: string;
  /** Lower-case name, kept unique so "Group Therapy" can't be added twice. */
  nameKey: string;
  instagramUrl: string;
  parentId: ObjectId | null;
  createdAt: Date;
};

export type PickDoc = {
  _id: ObjectId;
  userId: ObjectId;
  eventId: ObjectId;
  status: Status;
  /** After the event: did they actually go? Missing until they say. */
  went?: boolean;
  updatedAt: Date;
};

// ownerId lets viewerId see their calendar.
export type ShareDoc = {
  _id: ObjectId;
  ownerId: ObjectId;
  viewerId: ObjectId;
  createdAt: Date;
};

type MetaDoc = { _id: string; at: Date };

// Reuse one client across hot reloads and warm serverless invocations.
const g = globalThis as unknown as {
  _mongoClient?: Promise<MongoClient>;
  _mongoSetup?: Promise<void>;
};

function getClient(): Promise<MongoClient> {
  if (!g._mongoClient) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (and to Vercel).");
    g._mongoClient = new MongoClient(uri, { maxPoolSize: 10 })
      .connect()
      .catch((e) => {
        g._mongoClient = undefined;
        throw e;
      });
  }
  return g._mongoClient;
}

export async function db(): Promise<Db> {
  const client = await getClient();
  const d = client.db(process.env.MONGODB_DB || "outside");
  if (!g._mongoSetup) {
    g._mongoSetup = setup(d).catch((e) => {
      g._mongoSetup = undefined;
      throw e;
    });
  }
  await g._mongoSetup;
  return d;
}

export async function collections() {
  const d = await db();
  return {
    users: d.collection<UserDoc>("users"),
    events: d.collection<EventDoc>("events"),
    picks: d.collection<PickDoc>("picks"),
    shares: d.collection<ShareDoc>("shares"),
    communities: d.collection<CommunityDoc>("communities"),
    admins: d.collection<AdminDoc>("admins"),
    suggestions: d.collection<SuggestionDoc>("suggestions"),
    blocks: d.collection<BlockDoc>("blocks"),
    images: d.collection<ImageDoc>("images"),
    activity: d.collection<ActivityDoc>("activity"),
    djs: d.collection<DJDoc>("djs"),
  };
}

export const isDuplicateKey = (e: unknown) => e instanceof MongoServerError && e.code === 11000;

export { communityKey };

// Indexes, a one-time load of the starting events, and one-time data updates.
// `meta` markers make sure each load runs once, so deleting events later
// won't bring the originals back.
async function setup(d: Db) {
  await Promise.all([
    d.collection("users").createIndex({ googleId: 1 }, { unique: true }),
    d.collection("users").createIndex({ shareToken: 1 }, { unique: true, sparse: true }),
    d.collection("users").createIndex({ calendarToken: 1 }, { unique: true, sparse: true }),
    d.collection("events").createIndex({ date: 1, order: 1 }),
    d.collection("picks").createIndex({ userId: 1, eventId: 1 }, { unique: true }),
    d.collection("picks").createIndex({ eventId: 1 }),
    d.collection("shares").createIndex({ ownerId: 1, viewerId: 1 }, { unique: true }),
    d.collection("shares").createIndex({ viewerId: 1 }),
    d.collection("events").createIndex({ communityIds: 1 }),
    d.collection("communities").createIndex({ nameKey: 1 }, { unique: true }),
    d.collection("djs").createIndex({ nameKey: 1 }, { unique: true }),
    d.collection("djs").createIndex({ members: 1 }),
    d.collection("events").createIndex({ lineup: 1 }),
    d.collection("admins").createIndex({ email: 1 }, { unique: true }),
    d.collection("suggestions").createIndex({ status: 1, createdAt: -1 }),
    d.collection("suggestions").createIndex({ userId: 1, createdAt: -1 }),
    d.collection("blocks").createIndex({ googleId: 1 }, { unique: true }),
    // Activity entries delete themselves after about six months.
    d.collection("activity").createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 183 }),
  ]);

  await seedEvents(d);
  await runOnce(d, "migrated:event-links", () => splitOldLinks(d));
  await runOnce(d, "seeded:communities-1", () => seedCommunities(d, SEED_COMMUNITIES_1));
  await runOnce(d, "seeded:communities-2", () => seedCommunities(d, SEED_COMMUNITIES_2));
  await runOnce(d, "seeded:communities-3", () => seedCommunities(d, SEED_COMMUNITIES_3));
  await runOnce(d, "seeded:communities-4", () => seedCommunities(d, SEED_COMMUNITIES_4));
  await runOnce(d, "seeded:communities-5", () => seedCommunities(d, SEED_COMMUNITIES_5));
  await runOnce(d, "seeded:communities-6", () => seedCommunities(d, SEED_COMMUNITIES_6));
  await runOnce(d, "seeded:communities-7", () => seedCommunities(d, SEED_COMMUNITIES_7));
  await runOnce(d, "seeded:communities-8", () => seedCommunities(d, SEED_COMMUNITIES_8));
  await runOnce(d, "seeded:event-links-1", () => seedEventLinks(d, SEED_EVENT_LINKS_1));
  await runOnce(d, "seeded:communities-9", () => seedCommunities(d, SEED_COMMUNITIES_9));
  await runOnce(d, "seeded:communities-10", () => seedCommunities(d, SEED_COMMUNITIES_10));
  await runOnce(d, "seeded:communities-11", () => seedCommunities(d, SEED_COMMUNITIES_11));
  await runOnce(d, "seeded:event-links-2", () => seedEventLinks(d, SEED_EVENT_LINKS_2));
  await runOnce(d, "seeded:event-links-3", () => seedEventLinks(d, SEED_EVENT_LINKS_3));
  await runOnce(d, "seeded:event-details-1", () => seedEventLinks(d, SEED_EVENT_LINKS_4));
  await runOnce(d, "seeded:communities-12", () => seedCommunities(d, SEED_COMMUNITIES_12));
  await runOnce(d, "seeded:event-details-2", () => seedEventLinks(d, SEED_EVENT_LINKS_5));
  await runOnce(d, "seeded:communities-13", () => seedCommunities(d, SEED_COMMUNITIES_13));
  await runOnce(d, "seeded:event-details-3", () => seedEventLinks(d, SEED_EVENT_LINKS_6));
  await runOnce(d, "seeded:lineups-1", () => seedLineups(d, SEED_LINEUPS_1));
  await runOnce(d, "seeded:communities-14", () => seedCommunities(d, SEED_COMMUNITIES_14));
  await runOnce(d, "fixed:blak-dave-lineup", () => blakDaveRunsHisNights(d));
  await runOnce(d, "seeded:event-links-4", () => seedEventLinks(d, SEED_EVENT_LINKS_7));
  await runOnce(d, "seeded:new-events-1", () => seedNewEvents(d, SEED_NEW_EVENTS_1));
  await runOnce(d, "seeded:dated-events-1", () => seedDatedEvents(d, SEED_DATED_EVENTS_1));
  await runOnce(d, "seeded:communities-15", () => seedCommunities(d, SEED_COMMUNITIES_15));
  await runOnce(d, "seeded:event-details-4", () => seedEventLinks(d, SEED_EVENT_LINKS_8));
  await runOnce(d, "seeded:lineups-2", () => seedLineups(d, SEED_LINEUPS_2));
  await runOnce(d, "seeded:event-details-5", () => seedEventLinks(d, SEED_EVENT_LINKS_9));
  await runOnce(d, "seeded:lineups-3", () => seedLineups(d, SEED_LINEUPS_3));
  await runOnce(d, "seeded:communities-16", () => seedCommunities(d, SEED_COMMUNITIES_16));
  await runOnce(d, "seeded:event-links-5", () => seedEventLinks(d, SEED_EVENT_LINKS_10));
  await runOnce(d, "seeded:dated-events-2", () => seedDatedEvents(d, SEED_DATED_EVENTS_2));
  await runOnce(d, "seeded:lineups-4", () => seedLineups(d, SEED_LINEUPS_4));
  await runOnce(d, "seeded:lineups-5", () => seedLineups(d, SEED_LINEUPS_5));
  await runOnce(d, "seeded:event-details-6", () => seedEventLinks(d, SEED_EVENT_LINKS_11));
  await runOnce(d, "renamed:artists-1", () => renameArtists(d, SEED_ARTIST_RENAMES_1));
  await runOnce(d, "seeded:lineups-6", () => seedLineups(d, SEED_LINEUPS_6));
  await runOnce(d, "seeded:event-details-7", () => seedEventLinks(d, SEED_EVENT_LINKS_12));
  await runOnce(d, "seeded:lineup-adds-1", () => addToLineups(d, SEED_LINEUP_ADDS_1));
  await runOnce(d, "seeded:lineups-7", () => seedLineups(d, SEED_LINEUPS_7));
  await runOnce(d, "seeded:event-details-8", () => seedEventLinks(d, SEED_EVENT_LINKS_13));
  await runOnce(d, "seeded:artist-links-1", () => seedArtistLinks(d, SEED_ARTIST_LINKS_1));
  await runOnce(d, "seeded:artist-links-2", () => seedArtistLinks(d, SEED_ARTIST_LINKS_2));
  await runOnce(d, "renamed:communities-1", () => renameCommunities(d, SEED_COMMUNITY_RENAMES_1));
  await runOnce(d, "seeded:communities-17", () => seedCommunities(d, SEED_COMMUNITIES_17));
  await runOnce(d, "merged:events-1", () => mergeEvents(d, SEED_EVENT_MERGES_1));
  await runOnce(d, "removed:events-1", () => removeEvents(d, SEED_EVENT_REMOVALS_1));
  await runOnce(d, "replaced:links-1", () => replaceLinks(d, SEED_LINK_REPLACES_1));
  await runOnce(d, "seeded:event-details-9", () => seedEventLinks(d, SEED_EVENT_LINKS_14));
  await runOnce(d, "seeded:dated-events-3", () => seedDatedEvents(d, SEED_DATED_EVENTS_3));
  await runOnce(d, "seeded:lineups-8", () => seedLineups(d, SEED_LINEUPS_8));
  await runOnce(d, "seeded:artist-links-3", () => seedArtistLinks(d, SEED_ARTIST_LINKS_3));
  await runOnce(d, "migrated:artist-kinds", () => setArtistKinds(d));
  await runOnce(d, "migrated:b2b-members", () => splitBackToBacks(d.collection<DJDoc>("djs")));
  // After the b2b split, which can add a solo "KND".
  await runOnce(d, "renamed:artists-2", () => renameArtists(d, SEED_ARTIST_RENAMES_2));
}

/** Runs `fn` unless it has already run. `fn` must be safe to repeat, since two
 *  servers starting together can both run it before either marks it done. */
async function runOnce(d: Db, key: string, fn: () => Promise<void>) {
  const meta = d.collection<MetaDoc>("meta");
  if (await meta.findOne({ _id: key })) return;
  await fn();
  try {
    await meta.updateOne({ _id: key }, { $setOnInsert: { at: new Date() } }, { upsert: true });
  } catch (e) {
    if (!isDuplicateKey(e)) throw e;
  }
}

async function seedEvents(d: Db) {
  let firstRun = false;
  try {
    const r = await d
      .collection<MetaDoc>("meta")
      .updateOne({ _id: "seeded" }, { $setOnInsert: { at: new Date() } }, { upsert: true });
    firstRun = r.upsertedCount === 1;
  } catch (e) {
    if (!isDuplicateKey(e)) throw e; // another instance seeded at the same moment
  }
  if (!firstRun) return;

  const now = new Date();
  const perDay: Record<string, number> = {};
  await d.collection("events").insertMany(
    SEED_EVENTS.map(([date, name, type]) => ({
      date,
      name,
      type,
      ticketUrl: "",
      instagramUrl: "",
      communityIds: [],
      order: (perDay[date] = (perDay[date] ?? -1) + 1),
      createdAt: now,
    })),
  );
}

/** Events used to have one `url`. Move it to the Instagram or ticket field. */
async function splitOldLinks(d: Db) {
  const events = d.collection<EventDoc>("events");
  for (const e of await events.find({ url: { $exists: true } }).toArray()) {
    const url = e.url ?? "";
    const field = isInstagram(url) ? "instagramUrl" : "ticketUrl";
    await events.updateOne(
      { _id: e._id },
      url && !e[field] ? { $set: { [field]: url }, $unset: { url: "" } } : { $unset: { url: "" } },
    );
  }
}

/** Adds communities and links them to their events. Only fills in links that
 *  are empty, so it never overwrites anything set by hand. */
async function seedCommunities(d: Db, list: SeedCommunity[]) {
  const communities = d.collection<CommunityDoc>("communities");
  const events = d.collection<EventDoc>("events");
  const now = new Date();
  for (const c of list) {
    if (c.mergeInto) {
      await mergeCommunity(d, c.name, c.mergeInto);
      continue;
    }
    const parent = c.parent ? await communities.findOne({ nameKey: communityKey(c.parent) }) : null;
    const doc = await communities.findOneAndUpdate(
      { nameKey: communityKey(c.name) },
      {
        $setOnInsert: {
          name: c.name,
          nameKey: communityKey(c.name),
          instagramUrl: c.instagramUrl ?? "",
          parentId: parent?._id ?? null,
          createdAt: now,
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    if (!doc) continue;
    if (c.instagramUrl && !doc.instagramUrl) {
      await communities.updateOne({ _id: doc._id }, { $set: { instagramUrl: c.instagramUrl } });
    }
    for (const ev of c.events ?? []) {
      if (ev.renameFrom) {
        await events.updateMany({ name: ev.renameFrom }, { $set: { name: ev.name } });
      }
      if (ev.add && !(await events.findOne({ name: ev.name }))) {
        const last = await events.find({ date: ev.add.date }).sort({ order: -1 }).limit(1).next();
        await events.insertOne({
          date: ev.add.date,
          name: ev.name,
          type: ev.add.type,
          ticketUrl: "",
          instagramUrl: "",
          communityIds: [],
          order: (last?.order ?? -1) + 1,
          createdAt: now,
        } as never);
      }
      if (ev.moveDate) {
        const last = await events.find({ date: ev.moveDate.to }).sort({ order: -1 }).limit(1).next();
        await events.updateOne(
          { name: ev.name, date: ev.moveDate.from },
          { $set: { date: ev.moveDate.to, order: (last?.order ?? -1) + 1 } },
        );
      }
      await events.updateMany({ name: ev.name }, { $addToSet: { communityIds: doc._id } });
      await fillEventLinks(d, ev);
    }
  }
}

/** Moves every event from one community to another, then deletes the first.
 *  Does nothing if either one doesn't exist. */
async function mergeCommunity(d: Db, fromName: string, intoName: string) {
  const communities = d.collection<CommunityDoc>("communities");
  const events = d.collection<EventDoc>("events");
  const [from, into] = await Promise.all([
    communities.findOne({ nameKey: communityKey(fromName) }),
    communities.findOne({ nameKey: communityKey(intoName) }),
  ]);
  if (!from || !into) return;
  await events.updateMany({ communityIds: from._id }, { $addToSet: { communityIds: into._id } });
  await events.updateMany({ communityIds: from._id }, { $pull: { communityIds: from._id } });
  await communities.updateMany({ parentId: from._id }, { $set: { parentId: into._id } });
  await d.collection<UserDoc>("users").updateMany({}, { $pull: { follows: { id: from._id } } });
  await communities.deleteOne({ _id: from._id });
}

/** Renames communities in place (same id, followers and events); merges into a
 *  community that already has the new name. */
async function renameCommunities(d: Db, list: SeedCommunityRename[]) {
  const communities = d.collection<CommunityDoc>("communities");
  for (const r of list) {
    if (await communities.findOne({ nameKey: communityKey(r.to) })) {
      await mergeCommunity(d, r.from, r.to);
    } else {
      await communities.updateOne({ nameKey: communityKey(r.from) }, { $set: { name: r.to, nameKey: communityKey(r.to) } });
    }
  }
}

/** Folds a duplicate event into the real one: moves picks (keeping the stronger
 *  one if someone picked both), adds its communities, fills in details the real
 *  one is missing, then removes it. */
async function mergeEvents(d: Db, list: SeedEventMerge[]) {
  const events = d.collection<EventDoc>("events");
  const picks = d.collection<PickDoc>("picks");
  for (const m of list) {
    const [from, into] = await Promise.all([events.findOne(m.from), events.findOne(m.into)]);
    if (!from || !into || from._id.equals(into._id)) continue;
    for (const p of await picks.find({ eventId: from._id }).toArray()) {
      const theirs = await picks.findOne({ userId: p.userId, eventId: into._id });
      if (!theirs) {
        await picks.updateOne({ _id: p._id }, { $set: { eventId: into._id } });
        continue;
      }
      if (p.status === "ticket" && theirs.status !== "ticket") {
        await picks.updateOne({ _id: theirs._id }, { $set: { status: "ticket" } });
      }
      await picks.deleteOne({ _id: p._id });
    }
    const fill: Partial<EventDoc> = {};
    for (const f of ["ticketUrl", "instagramUrl", "startTime", "endTime", "venue"] as const) {
      if (!into[f] && from[f]) fill[f] = from[f];
    }
    if (!into.lineup?.length && from.lineup?.length) fill.lineup = from.lineup;
    if (!into.flyer && from.flyer) fill.flyer = from.flyer;
    await events.updateOne(
      { _id: into._id },
      { $set: fill, $addToSet: { communityIds: { $each: from.communityIds ?? [] } } },
    );
    if (from.flyer && into.flyer) await d.collection("images").deleteOne({ _id: from.flyer.id });
    await events.deleteOne({ _id: from._id });
  }
}

/** Removes events that aren't happening, with their picks and flyer. */
async function removeEvents(d: Db, list: SeedEventRemoval[]) {
  const events = d.collection<EventDoc>("events");
  for (const r of list) {
    for (const e of await events.find({ name: r.name, date: r.date }).toArray()) {
      await d.collection<PickDoc>("picks").deleteMany({ eventId: e._id });
      if (e.flyer) await d.collection("images").deleteOne({ _id: e.flyer.id });
      await events.deleteOne({ _id: e._id });
    }
  }
}

/** Swaps a link for a newer one, only where it's still the old seeded link. */
async function replaceLinks(d: Db, list: SeedLinkReplace[]) {
  const events = d.collection<EventDoc>("events");
  for (const r of list) {
    await events.updateMany({ name: r.name, [r.field]: r.from }, { $set: { [r.field]: r.to } });
  }
}

/** Fills in an event's links, times and venue (every event with that name),
 *  but only where they're still empty. */
async function fillEventLinks(d: Db, ev: SeedEventLinks, date?: string) {
  const events = d.collection<EventDoc>("events");
  for (const field of ["ticketUrl", "instagramUrl", "startTime", "endTime", "venue"] as const) {
    const value = ev[field];
    if (!value) continue;
    await events.updateMany(
      { name: ev.name, ...(date ? { date } : {}), $or: [{ [field]: { $exists: false } }, { [field]: "" }] },
      { $set: { [field]: value } },
    );
  }
}

async function seedEventLinks(d: Db, list: SeedEventLinks[]) {
  for (const ev of list) await fillEventLinks(d, ev);
}

/** Renames one date's event (if it still has its old name) and fills in its details. */
async function seedDatedEvents(d: Db, list: SeedDatedEvent[]) {
  const events = d.collection<EventDoc>("events");
  for (const ev of list) {
    await events.updateMany({ name: ev.from, date: ev.date }, { $set: { name: ev.name } });
    await fillEventLinks(d, ev, ev.date);
  }
}

/** Sets lineups on events that don't have one yet, adding any new artists
 *  ("A b2b B" becomes a set of A and B). */
async function seedLineups(d: Db, list: SeedLineup[]) {
  const djs = d.collection<DJDoc>("djs");
  const events = d.collection<EventDoc>("events");
  for (const s of list) {
    const match = { name: s.event, ...(s.date ? { date: s.date } : {}) };
    const ev = await events.findOne(match, { projection: { type: 1 } });
    const ids = await resolveLineup(djs, s.lineup.map(splitAct), guessArtistKind(ev?.type ?? "rave"));
    await events.updateMany(
      { ...match, $or: [{ lineup: { $exists: false } }, { lineup: { $size: 0 } }] },
      { $set: { lineup: ids } },
    );
  }
}

/** An earlier seed put Blak Dave on the Blak Dave & Friends lineups, but he runs
 *  them and isn't confirmed to play. He stays an artist (with his Instagram);
 *  he's just taken off those lineups. His community shows his Instagram on the
 *  events, so they don't repeat it. */
async function blakDaveRunsHisNights(d: Db) {
  const djs = d.collection<DJDoc>("djs");
  const events = d.collection<EventDoc>("events");
  await events.updateMany({ name: "Blak Dave & Friends", instagramUrl: BLAK_DAVE_IG }, { $unset: { instagramUrl: "" } });
  const nameKey = communityKey("Blak Dave");
  await djs.updateOne(
    { nameKey },
    { $setOnInsert: { name: "Blak Dave", nameKey, instagramUrl: BLAK_DAVE_IG, createdAt: new Date() } },
    { upsert: true },
  );
  await djs.updateOne({ nameKey, instagramUrl: "" }, { $set: { instagramUrl: BLAK_DAVE_IG } });
  const dj = await djs.findOne({ nameKey });
  if (dj) await events.updateMany({ name: "Blak Dave & Friends" }, { $pull: { lineup: dj._id } });
}

/** Finds each act by name (any capitalisation), adding new ones, in order.
 *  "A b2b B" becomes a set of A and B. */
async function artistIds(d: Db, names: string[]) {
  return resolveLineup(d.collection<DJDoc>("djs"), names.map(splitAct), "dj");
}

/** Adds names to lineups that already have acts, skipping anyone already on them. */
async function addToLineups(d: Db, list: SeedLineupAdd[]) {
  const events = d.collection<EventDoc>("events");
  for (const s of list) {
    const ids = await artistIds(d, s.names);
    for (const e of await events.find({ name: s.event, ...(s.date ? { date: s.date } : {}) }).toArray()) {
      const have = new Set((e.lineup ?? []).map((id) => id.toHexString()));
      const add = ids.filter((id) => !have.has(id.toHexString()));
      if (!add.length) continue;
      await events.updateOne(
        { _id: e._id },
        { $push: { lineup: s.at === "start" ? { $each: add, $position: 0 } : { $each: add } } },
      );
    }
  }
}

/** Gives artists their Instagram where they have none yet, adding any artist who
 *  isn't in the app. */
async function seedArtistLinks(d: Db, list: SeedArtistLink[]) {
  const djs = d.collection<DJDoc>("djs");
  for (const a of list) {
    const nameKey = communityKey(a.name);
    await djs.updateOne(
      { nameKey },
      {
        $setOnInsert: {
          name: a.name,
          nameKey,
          instagramUrl: a.instagramUrl ?? "",
          ...(a.kind ? { kind: a.kind } : {}),
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
    if (a.instagramUrl) {
      await djs.updateOne(
        { nameKey, $or: [{ instagramUrl: "" }, { instagramUrl: { $exists: false } }] },
        { $set: { instagramUrl: a.instagramUrl } },
      );
    }
    if (a.kind) {
      await djs.updateOne({ nameKey, $or: [{ kind: { $exists: false } }, { kind: "dj" }] }, { $set: { kind: a.kind } });
    }
  }
}

/** Renames artists, merging into an artist that already has the new name. */
async function renameArtists(d: Db, list: SeedArtistRename[]) {
  const djs = d.collection<DJDoc>("djs");
  const events = d.collection<EventDoc>("events");
  for (const r of list) {
    const old = await djs.findOne({ nameKey: communityKey(r.from) });
    if (!old) continue;
    const target = await djs.findOne({ nameKey: communityKey(r.to) });
    if (!target) {
      await renameInSets(djs, old._id, r.to);
      await djs.updateOne({ _id: old._id }, { $set: { name: r.to, nameKey: communityKey(r.to) } });
      continue;
    }
    // Point lineups at the existing artist in the old one's place, without listing them twice.
    await events.updateMany({ lineup: { $all: [old._id, target._id] } }, { $pull: { lineup: target._id } });
    await events.updateMany(
      { lineup: old._id },
      { $set: { "lineup.$[x]": target._id } },
      { arrayFilters: [{ x: old._id }] },
    );
    if (old.instagramUrl && !target.instagramUrl) {
      await djs.updateOne({ _id: target._id }, { $set: { instagramUrl: old.instagramUrl } });
    }
    // b2b and b3b sets with the old artist in them get the existing one instead.
    await djs.updateMany({ members: old._id }, { $set: { "members.$[x]": target._id } }, { arrayFilters: [{ x: old._id }] });
    await djs.deleteOne({ _id: old._id });
  }
}

/** Adds events that no community in the app runs, with their details and lineup. */
async function seedNewEvents(d: Db, list: SeedNewEvent[]) {
  const events = d.collection<EventDoc>("events");
  for (const ev of list) {
    if (!(await events.findOne({ name: ev.name }))) {
      const last = await events.find({ date: ev.date }).sort({ order: -1 }).limit(1).next();
      await events.insertOne({
        date: ev.date,
        name: ev.name,
        type: ev.type,
        ticketUrl: "",
        instagramUrl: "",
        communityIds: [],
        order: (last?.order ?? -1) + 1,
        createdAt: new Date(),
      } as never);
    }
    await fillEventLinks(d, ev);
  }
  await seedLineups(
    d,
    list.filter((ev) => ev.lineup?.length).map((ev) => ({ event: ev.name, lineup: ev.lineup! })),
  );
}

// Singers and bands already on lineups. Everyone else on a comedy show's
// lineup is a comedian, and the rest are DJs until an admin says otherwise.
const LIVE_ACTS = ["Olamide", "Fireboy", "Pheelz", "Young Jonn", "Adekunle Gold", "Cobhams Asuquo"];

/** Gives every artist added before kinds existed a kind. It runs before any
 *  admin can pick one, so the only kinds already set are seeds' "dj" default,
 *  which the live acts and comedians here replace. Safe to repeat. */
async function setArtistKinds(d: Db) {
  const djs = d.collection<DJDoc>("djs");
  const events = d.collection<EventDoc>("events");
  const unset = { kind: { $exists: false } };
  const unsetOrDJ = { kind: { $in: [null, "dj"] as ArtistKind[] } };
  const set = (kind: ArtistKind) => ({ $set: { kind } });
  await djs.updateMany({ ...unsetOrDJ, nameKey: { $in: LIVE_ACTS.map(communityKey) } }, set("live"));
  const comedy = (await events.distinct("lineup", { type: "comedy" })).filter((id): id is ObjectId => !!id);
  if (comedy.length) await djs.updateMany({ ...unsetOrDJ, _id: { $in: comedy } }, set("comedian"));
  await djs.updateMany(unset, set("dj"));
}

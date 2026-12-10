import "server-only";
import { ObjectId } from "mongodb";
import { actLabel } from "./lineup";
import {
  collections,
  isDuplicateKey,
  type CommunityDoc,
  type DJDoc,
  type EventDoc,
  type SuggestionStatus,
  type UserDoc,
} from "./mongo";
import {
  flyerUrl,
  type Community,
  toActs,
  type Act,
  type DJ,
  type EventType,
  type Friend,
  type Person,
  type Picks,
  type PlannerEvent,
} from "./types";

export function toEvent(e: EventDoc): PlannerEvent {
  return {
    id: e._id.toHexString(),
    date: e.date,
    name: e.name,
    type: e.type,
    ticketUrl: e.ticketUrl ?? "",
    instagramUrl: e.instagramUrl ?? "",
    communityIds: (e.communityIds ?? []).map((c) => c.toHexString()),
    startTime: e.startTime ?? "",
    endTime: e.endTime ?? "",
    venue: e.venue ?? "",
    seriesId: e.seriesId ? e.seriesId.toHexString() : null,
    status: e.status ?? "",
    flyer: e.flyer
      ? { url: flyerUrl(e.flyer.id.toHexString()), width: e.flyer.width, height: e.flyer.height }
      : null,
    lineup: (e.lineup ?? []).map((d) => d.toHexString()),
    added: (e.createdAt ?? new Date(0)).toISOString(),
    order: e.order ?? 0,
  };
}

export function toCommunity(c: CommunityDoc): Community {
  return {
    id: c._id.toHexString(),
    name: c.name,
    instagramUrl: c.instagramUrl ?? "",
    parentId: c.parentId ? c.parentId.toHexString() : null,
  };
}

export function toDJ(d: DJDoc): DJ {
  return {
    id: d._id.toHexString(),
    name: d.name,
    instagramUrl: d.instagramUrl ?? "",
    kind: d.kind ?? "dj",
    members: (d.members ?? []).map((m) => m.toHexString()),
    photo: d.photo ? flyerUrl(d.photo.id.toHexString()) : null,
    aliasOf: d.aliasOf ? d.aliasOf.toHexString() : null,
  };
}

/** Every artist, A to Z. */
export async function getDJs(): Promise<DJ[]> {
  const { djs } = await collections();
  const docs = await djs.find().sort({ nameKey: 1 }).toArray();
  return docs.map(toDJ);
}

export type ArtistPage = {
  artist: DJ;
  members: DJ[]; // who's in it, for a b2b or b3b set
  sets: DJ[]; // the b2b and b3b sets they (or their other names) are in
  main: DJ | null; // for an alter ego, the main artist
  aliases: DJ[]; // their alter egos
  /** Soonest first, including their sets' and alter egos' events, each with
   *  the act that plays it. */
  events: (PlannerEvent & { as: DJ })[];
};

/** One artist, who's in them or what sets they're in, and every event they
 *  play, or null. */
export async function getArtist(id: string): Promise<ArtistPage | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const { djs, events } = await collections();
  const _id = new ObjectId(id);
  const doc = await djs.findOne({ _id });
  if (!doc) return null;
  const [members, main, aliases] = await Promise.all([
    doc.members?.length ? djs.find({ _id: { $in: doc.members } }).toArray() : Promise.resolve([]),
    doc.aliasOf ? djs.findOne({ _id: doc.aliasOf }) : Promise.resolve(null),
    djs.find({ aliasOf: _id }).sort({ nameKey: 1 }).toArray(),
  ]);
  const selves = [_id, ...aliases.map((a) => a._id)];
  const sets = await djs.find({ members: { $in: selves } }).sort({ nameKey: 1 }).toArray();
  const acts = [doc, ...aliases, ...sets];
  const docs = await events
    .find({ lineup: { $in: acts.map((x) => x._id) } })
    .sort({ date: 1, order: 1 })
    .toArray();
  return {
    artist: toDJ(doc),
    // In billing order.
    members: (doc.members ?? []).flatMap((m) => members.filter((x) => x._id.equals(m)).map(toDJ)),
    sets: sets.map(toDJ),
    main: main ? toDJ(main) : null,
    aliases: aliases.map(toDJ),
    events: docs.map((e) => ({
      ...toEvent(e),
      as: toDJ(acts.find((x) => (e.lineup ?? []).some((id) => id.equals(x._id)))!),
    })),
  };
}

/** One event, or null if it doesn't exist. */
export async function getEvent(id: string): Promise<PlannerEvent | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const { events } = await collections();
  const doc = await events.findOne({ _id: new ObjectId(id) });
  return doc ? toEvent(doc) : null;
}

/** How many events each artist plays, b2b and b3b sets included. */
export async function getDJEventCounts(): Promise<Record<string, number>> {
  const { events, djs } = await collections();
  const [rows, sets] = await Promise.all([
    events
      .aggregate<{ _id: ObjectId; n: number }>([{ $unwind: "$lineup" }, { $group: { _id: "$lineup", n: { $sum: 1 } } }])
      .toArray(),
    djs.find({ "members.0": { $exists: true } }, { projection: { members: 1 } }).toArray(),
  ]);
  const aliases = await djs.find({ aliasOf: { $exists: true } }, { projection: { aliasOf: 1 } }).toArray();
  const counts: Record<string, number> = Object.fromEntries(rows.map((r) => [r._id.toHexString(), r.n]));
  for (const set of sets) {
    const n = counts[set._id.toHexString()] ?? 0;
    for (const m of set.members ?? []) counts[m.toHexString()] = (counts[m.toHexString()] ?? 0) + n;
  }
  // Alter egos' events count for the main artist too.
  for (const a of aliases) {
    const n = counts[a._id.toHexString()] ?? 0;
    const main = a.aliasOf!.toHexString();
    counts[main] = (counts[main] ?? 0) + n;
  }
  return counts;
}

/** Every community, A to Z. There are only ever a handful, so load them all. */
export async function getCommunities(): Promise<Community[]> {
  const { communities } = await collections();
  const docs = await communities.find().sort({ nameKey: 1 }).toArray();
  return docs.map(toCommunity);
}

export function toPerson(u: UserDoc): Person {
  return { id: u._id.toHexString(), name: u.name || "Friend", image: u.image ?? null };
}

const byName = (a: Person, b: Person) => a.name.localeCompare(b.name);

/** Events on or after `from` (YYYY-MM-DD), or every event if it's left out. */
async function findEvents(from?: string) {
  const { events } = await collections();
  return events
    .find(from ? { date: { $gte: from } } : {})
    .sort({ date: 1, order: 1, _id: 1 })
    .toArray();
}

export async function getEvents(from?: string): Promise<PlannerEvent[]> {
  return (await findEvents(from)).map(toEvent);
}

/** Each user's picks, limited to the given events. */
async function picksByUser(userIds: ObjectId[], eventIds: ObjectId[]): Promise<Map<string, Picks>> {
  const { picks } = await collections();
  const docs = eventIds.length
    ? await picks.find({ userId: { $in: userIds }, eventId: { $in: eventIds } }).toArray()
    : [];
  const out = new Map<string, Picks>();
  for (const p of docs) {
    const key = p.userId.toHexString();
    const m = out.get(key) ?? {};
    m[p.eventId.toHexString()] = p.status;
    out.set(key, m);
  }
  return out;
}

/** Everything the calendar page needs from `from` onwards: events, my picks,
 *  and the picks of everyone who has shared their calendar with me (and
 *  nobody else). */
export async function getPlanner(me: UserDoc | null, from: string) {
  const [docs, communities, djs] = await Promise.all([findEvents(from), getCommunities(), getDJs()]);
  const events = docs.map(toEvent);
  if (!me) {
    return { events, communities, djs, myPicks: {} as Picks, myWent: {} as Record<string, boolean>, friends: [] as Friend[] };
  }

  const { users, shares, picks: pickCol } = await collections();
  const incoming = await shares.find({ viewerId: me._id }).toArray();
  const ownerIds = incoming.map((s) => s.ownerId);
  const [owners, picks, answered] = await Promise.all([
    ownerIds.length ? users.find({ _id: { $in: ownerIds } }).toArray() : Promise.resolve([]),
    picksByUser(
      [me._id, ...ownerIds],
      docs.map((d) => d._id),
    ),
    // Which past picks they've said they went to (or didn't).
    pickCol.find({ userId: me._id, eventId: { $in: docs.map((d) => d._id) }, went: { $exists: true } }).toArray(),
  ]);
  const myWent = Object.fromEntries(answered.map((p) => [p.eventId.toHexString(), !!p.went]));
  const friends: Friend[] = owners
    .map((o) => ({ ...toPerson(o), picks: picks.get(o._id.toHexString()) ?? {} }))
    .sort(byName);
  return { events, communities, djs, myPicks: picks.get(me._id.toHexString()) ?? {}, myWent, friends };
}

/** How many events each community is on, past and future. */
export async function getCommunityEventCounts(): Promise<Record<string, number>> {
  const { events } = await collections();
  const rows = await events
    .aggregate<{ _id: ObjectId; n: number }>([
      { $unwind: "$communityIds" },
      { $group: { _id: "$communityIds", n: { $sum: 1 } } },
    ])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id.toHexString(), r.n]));
}

/** Lets `viewerId` see `ownerId`'s calendar. Safe to call more than once. */
export async function followShare(ownerId: ObjectId, viewerId: ObjectId) {
  const { shares } = await collections();
  try {
    await shares.updateOne({ ownerId, viewerId }, { $setOnInsert: { createdAt: new Date() } }, { upsert: true });
  } catch (e) {
    // Two requests at once: the other one already created it.
    if (!isDuplicateKey(e)) throw e;
  }
}

/** Who can see my calendar, and whose calendars I can see. */
export async function getConnections(me: UserDoc) {
  const { users, shares } = await collections();
  const [outgoing, incoming] = await Promise.all([
    shares.find({ ownerId: me._id }).toArray(),
    shares.find({ viewerId: me._id }).toArray(),
  ]);
  const ids = [...outgoing.map((s) => s.viewerId), ...incoming.map((s) => s.ownerId)];
  const people = ids.length ? await users.find({ _id: { $in: ids } }).toArray() : [];
  const byId = new Map(people.map((p) => [p._id.toHexString(), toPerson(p)]));
  const pick = (id: ObjectId) => byId.get(id.toHexString());

  const viewers = outgoing.map((s) => pick(s.viewerId)).filter((p): p is Person => !!p).sort(byName);
  const viewerIds = new Set(viewers.map((v) => v.id));
  const canSee = incoming
    .map((s) => pick(s.ownerId))
    .filter((p): p is Person => !!p)
    .map((p) => ({ ...p, sharesBack: viewerIds.has(p.id) }))
    .sort(byName);
  return { viewers, canSee };
}

/** How many people marked each of these events (want or ticket). */
export async function getGoingCounts(eventIds: string[]): Promise<Record<string, number>> {
  if (!eventIds.length) return {};
  const { picks } = await collections();
  const ids = eventIds.map((id) => new ObjectId(id));
  const rows = await picks
    .aggregate<{ _id: ObjectId; n: number }>([
      { $match: { eventId: { $in: ids } } },
      { $group: { _id: "$eventId", n: { $sum: 1 } } },
    ])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id.toHexString(), r.n]));
}

// ---------- owners: people, admins, blocks ----------

export type Member = Person & {
  email: string;
  joined: string; // ISO timestamp
  lastActive: string; // ISO timestamp
  picks: number;
  /** Whose calendars they can see, and who can see theirs. */
  sees: string[];
  seenBy: string[];
};

/** Everyone who has signed up, newest first, with enough context to spot
 *  someone who shouldn't be here. */
export async function getMembers(): Promise<Member[]> {
  const { users, picks, shares } = await collections();
  const [docs, pickCounts, allShares] = await Promise.all([
    users.find().sort({ createdAt: -1 }).toArray(),
    picks.aggregate<{ _id: ObjectId; n: number }>([{ $group: { _id: "$userId", n: { $sum: 1 } } }]).toArray(),
    shares.find().toArray(),
  ]);
  const name = new Map(docs.map((u) => [u._id.toHexString(), u.name || "Friend"]));
  const count = new Map(pickCounts.map((r) => [r._id.toHexString(), r.n]));
  return docs.map((u) => {
    const id = u._id.toHexString();
    const names = (ids: ObjectId[]) => ids.map((x) => name.get(x.toHexString())).filter((n): n is string => !!n);
    return {
      ...toPerson(u),
      email: u.email,
      joined: u.createdAt.toISOString(),
      lastActive: (u.lastSeenAt ?? u.lastSignInAt ?? u.createdAt).toISOString(),
      picks: count.get(id) ?? 0,
      sees: names(allShares.filter((s) => s.viewerId.equals(u._id)).map((s) => s.ownerId)),
      seenBy: names(allShares.filter((s) => s.ownerId.equals(u._id)).map((s) => s.viewerId)),
    };
  });
}

export type AdminEntry = { email: string; name: string | null; added: string };

export async function getAdmins(): Promise<AdminEntry[]> {
  const { admins, users } = await collections();
  const docs = await admins.find().sort({ createdAt: 1 }).toArray();
  const people = docs.length ? await users.find({ email: { $in: docs.map((a) => a.email) } }).toArray() : [];
  return docs.map((a) => ({
    email: a.email,
    name: people.find((u) => u.email.toLowerCase() === a.email)?.name ?? null,
    added: a.createdAt.toISOString(),
  }));
}

export type BlockEntry = { id: string; name: string; email: string; blocked: string };

export async function getBlocks(): Promise<BlockEntry[]> {
  const { blocks } = await collections();
  const docs = await blocks.find().sort({ createdAt: -1 }).toArray();
  return docs.map((b) => ({ id: b._id.toHexString(), name: b.name, email: b.email, blocked: b.createdAt.toISOString() }));
}

// ---------- suggestions ----------

export type Suggestion = {
  id: string;
  name: string;
  date: string;
  type: EventType;
  url: string;
  note: string;
  status: SuggestionStatus;
  by: string; // suggester's name
  created: string;
  handled: string | null; // when an admin added or dismissed it
  eventId?: string; // the event it became, once added
};

export async function getSuggestions(status: SuggestionStatus | "handled", limit = 50): Promise<Suggestion[]> {
  const { suggestions, users } = await collections();
  const docs = await suggestions
    .find(status === "handled" ? { status: { $ne: "pending" } } : { status })
    .sort(status === "handled" ? { handledAt: -1 } : { createdAt: 1 })
    .limit(limit)
    .toArray();
  const ids = [...new Set(docs.map((d) => d.userId.toHexString()))].map((x) => new ObjectId(x));
  const people = ids.length ? await users.find({ _id: { $in: ids } }).toArray() : [];
  return docs.map((d) => ({
    id: d._id.toHexString(),
    name: d.name,
    date: d.date,
    type: d.type,
    url: d.url,
    note: d.note,
    status: d.status,
    by: people.find((u) => u._id.equals(d.userId))?.name ?? "Someone",
    created: d.createdAt.toISOString(),
    handled: d.handledAt?.toISOString() ?? null,
    eventId: d.eventId?.toHexString(),
  }));
}

export async function countPendingSuggestions(): Promise<number> {
  const { suggestions } = await collections();
  return suggestions.countDocuments({ status: "pending" });
}

/** One member's own suggestions, newest first. */
export async function getMySuggestions(userId: ObjectId): Promise<Suggestion[]> {
  const { suggestions } = await collections();
  const docs = await suggestions.find({ userId }).sort({ createdAt: -1 }).limit(20).toArray();
  return docs.map((d) => ({
    id: d._id.toHexString(),
    name: d.name,
    date: d.date,
    type: d.type,
    url: d.url,
    note: d.note,
    status: d.status,
    by: "",
    created: d.createdAt.toISOString(),
    handled: d.handledAt?.toISOString() ?? null,
  }));
}

// ---------- calendar feed ----------

/** How far back a calendar feed goes, so past nights don't vanish from it. */
const FEED_PAST_DAYS = 120;

/** The owner of a calendar link and the events they've picked, or null if
 *  the link doesn't exist (never made, reset, or the account was deleted). */
export async function getCalendarFeed(token: string) {
  const { users, picks, events, communities } = await collections();
  const user = await users.findOne({ calendarToken: token });
  if (!user) return null;
  const mine = await picks.find({ userId: user._id }).toArray();
  const from = new Date(Date.now() - FEED_PAST_DAYS * 86_400_000).toISOString().slice(0, 10);
  const docs = mine.length
    ? await events
        .find({ _id: { $in: mine.map((p) => p.eventId) }, date: { $gte: from } })
        .sort({ date: 1, order: 1 })
        .toArray()
    : [];
  const byId = new Map((await getDJs()).map((d) => [d.id, d]));
  const ids = [...new Set(docs.flatMap((e) => (e.communityIds ?? []).map((c) => c.toHexString())))];
  const names = new Map(
    ids.length
      ? (await communities.find({ _id: { $in: ids.map((x) => new ObjectId(x)) } }).toArray()).map((c) => [
          c._id.toHexString(),
          c.name,
        ])
      : [],
  );
  const status = new Map(mine.map((p) => [p.eventId.toHexString(), p.status]));
  return {
    name: user.name || "Friend",
    items: docs.map((e) => ({
      id: e._id.toHexString(),
      date: e.date,
      name: e.name,
      startTime: e.startTime ?? "",
      endTime: e.endTime ?? "",
      venue: e.venue ?? "",
      ticketUrl: e.ticketUrl ?? "",
      instagramUrl: e.instagramUrl ?? "",
      communities: (e.communityIds ?? []).map((c) => names.get(c.toHexString())).filter((n): n is string => !!n),
      lineup: toActs((e.lineup ?? []).map((d) => d.toHexString()), byId).map((a) =>
        actLabel(a.name, a.with.map((m) => m.name)),
      ),
      eventStatus: e.status ?? "",
      pick: status.get(e._id.toHexString()) ?? "want",
    })),
  };
}

// ---------- single event ----------

export type EventDetails = PlannerEvent & { communities: Community[]; djs: Act[] };

/** One event with the communities that run it (and their parents), or null
 *  if it doesn't exist. */
export async function getEventDetails(id: string): Promise<EventDetails | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const { events } = await collections();
  const doc = await events.findOne({ _id: new ObjectId(id) });
  if (!doc) return null;
  const [all, allDJs] = await Promise.all([getCommunities(), getDJs()]);
  const event = toEvent(doc);
  const byId = new Map(allDJs.map((d) => [d.id, d]));
  return {
    ...event,
    communities: all.filter((c) => event.communityIds.includes(c.id)),
    djs: toActs(event.lineup, byId),
  };
}

/** Friends of `me` (people who share their calendar with them) who picked
 *  this event. */
export async function getFriendsGoing(me: UserDoc, eventId: string) {
  const { shares, picks, users } = await collections();
  const owners = (await shares.find({ viewerId: me._id }).toArray()).map((s) => s.ownerId);
  if (!owners.length) return [];
  const going = await picks.find({ eventId: new ObjectId(eventId), userId: { $in: owners } }).toArray();
  if (!going.length) return [];
  const people = await users.find({ _id: { $in: going.map((p) => p.userId) } }).toArray();
  return going
    .map((p) => {
      const u = people.find((x) => x._id.equals(p.userId));
      return u ? { ...toPerson(u), status: p.status } : null;
    })
    .filter((x): x is Person & { status: (typeof going)[number]["status"] } => !!x)
    .sort((a, b) => Number(b.status === "ticket") - Number(a.status === "ticket"));
}

/** The communities someone follows, A to Z. */
export async function getFollowedCommunities(me: UserDoc): Promise<Community[]> {
  const ids = (me.follows ?? []).map((f) => f.id.toHexString());
  if (!ids.length) return [];
  return (await getCommunities()).filter((c) => ids.includes(c.id));
}

// ---------- activity log ----------

export type ActivityEntry = { id: string; at: string; who: string; area: string; text: string };

/** Recent admin changes, newest first. People entries only for owners. */
export async function getActivity(includePeople: boolean, limit = 300): Promise<ActivityEntry[]> {
  const { activity } = await collections();
  const docs = await activity
    .find(includePeople ? {} : { area: { $ne: "people" } })
    .sort({ at: -1 })
    .limit(limit)
    .toArray();
  return docs.map((a) => ({ id: a._id.toHexString(), at: a.at.toISOString(), who: a.actorName, area: a.area, text: a.text }));
}

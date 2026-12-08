import "server-only";
import { ObjectId } from "mongodb";
import { collections, isDuplicateKey, type CommunityDoc, type EventDoc, type UserDoc } from "./mongo";
import type { Community, Friend, Person, Picks, PlannerEvent } from "./types";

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
  const [docs, communities] = await Promise.all([findEvents(from), getCommunities()]);
  const events = docs.map(toEvent);
  if (!me) return { events, communities, myPicks: {} as Picks, friends: [] as Friend[] };

  const { users, shares } = await collections();
  const incoming = await shares.find({ viewerId: me._id }).toArray();
  const ownerIds = incoming.map((s) => s.ownerId);
  const [owners, picks] = await Promise.all([
    ownerIds.length ? users.find({ _id: { $in: ownerIds } }).toArray() : Promise.resolve([]),
    picksByUser(
      [me._id, ...ownerIds],
      docs.map((d) => d._id),
    ),
  ]);
  const friends: Friend[] = owners
    .map((o) => ({ ...toPerson(o), picks: picks.get(o._id.toHexString()) ?? {} }))
    .sort(byName);
  return { events, communities, myPicks: picks.get(me._id.toHexString()) ?? {}, friends };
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

import "server-only";
import { ObjectId } from "mongodb";
import { addMonths, monthKey, weekStart } from "./dates";
import { collections, type EventDoc, type UserDoc } from "./mongo";
import { flyerUrl, type EventType, type Flyer, type Person } from "./types";

/** A month ("2026-12") or a whole year ("2026"). */
export type Period = { kind: "month"; key: string } | { kind: "year"; key: string };

export type RecapEvent = {
  id: string;
  date: string;
  name: string;
  type: EventType;
  venue: string;
  flyer: Flyer | null;
  communities: string[];
};

export type Recap = {
  period: Period;
  nights: number;
  events: RecapEvent[]; // attended, in date order
  first: RecapEvent | null;
  types: Partial<Record<EventType, number>>;
  communities: { name: string; count: number }[]; // most attended first (top 6)
  communityCount: number; // all of them
  djs: { name: string; count: number }[]; // most seen first (top 4)
  djCount: number; // all of them
  sets: number; // DJ sets caught (lineup slots across events you went to)
  busiest: { label: string; count: number }[]; // by week (month) or month (year)
  friends: (Person & { count: number })[]; // went to the same events most
  unanswered: RecapEvent[]; // picked, passed, not said whether they went
};

/** The first entry if it's ahead of the rest (and seen at least `min` times), so
 *  a tie never crowns whichever name sorts first. */
export function leader<T extends { count: number }>(list: T[], min = 1): T | null {
  const [a, b] = list;
  return a && a.count >= min && (!b || a.count > b.count) ? a : null;
}

/** Did they go? They said so, or they had a ticket and didn't say otherwise. */
const attended = (p: { status: string; went?: boolean }) => p.went === true || (p.went === undefined && p.status === "ticket");

/** First day of the period, and the first day after it. */
function bounds(period: Period) {
  return period.kind === "month"
    ? { from: `${period.key}-01`, end: `${addMonths(period.key, 1)}-01` }
    : { from: `${period.key}-01-01`, end: `${Number(period.key) + 1}-01-01` };
}

function toRecapEvent(e: EventDoc, communityNames: Map<string, string>): RecapEvent {
  return {
    id: e._id.toHexString(),
    date: e.date,
    name: e.name,
    type: e.type,
    venue: e.venue ?? "",
    flyer: e.flyer ? { url: flyerUrl(e.flyer.id.toHexString()), width: e.flyer.width, height: e.flyer.height } : null,
    communities: (e.communityIds ?? []).map((c) => communityNames.get(c.toHexString())).filter((n): n is string => !!n),
  };
}

const top = (counts: Map<string, number>, n: number) =>
  [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));

/** Months and years someone has past picks in, newest first. */
export async function recapPeriods(me: UserDoc, today: string): Promise<{ months: string[]; years: string[] }> {
  const { picks, events } = await collections();
  const mine = await picks.find({ userId: me._id }, { projection: { eventId: 1 } }).toArray();
  if (!mine.length) return { months: [], years: [] };
  const dates = (
    await events.find({ _id: { $in: mine.map((p) => p.eventId) }, date: { $lte: today } }, { projection: { date: 1 } }).toArray()
  ).map((e) => e.date);
  const months = [...new Set(dates.map(monthKey))].sort().reverse();
  const years = [...new Set(dates.map((d) => d.slice(0, 4)))].sort().reverse();
  return { months, years };
}

export async function getRecap(me: UserDoc, period: Period, today: string): Promise<Recap> {
  const { picks, events, communities, djs, shares } = await collections();
  const { from, end } = bounds(period);

  const mine = await picks.find({ userId: me._id }).toArray();
  const docs = mine.length
    ? await events
        .find({
          _id: { $in: mine.map((p) => p.eventId) },
          date: { $gte: from, $lt: end, $lte: today },
          status: { $ne: "cancelled" },
        })
        .sort({ date: 1, order: 1 })
        .toArray()
    : [];
  const pickOf = new Map(mine.map((p) => [p.eventId.toHexString(), p]));
  const communityNames = new Map((await communities.find().toArray()).map((c) => [c._id.toHexString(), c.name]));
  const allDJs = await djs.find().toArray();
  const djNames = new Map(allDJs.map((d) => [d._id.toHexString(), d.name]));
  // A b2b or b3b set credits each artist in it, and an alter ego credits the
  // main artist.
  const mainOf = new Map(allDJs.map((d) => [d._id.toHexString(), (d.aliasOf ?? d._id).toHexString()]));
  const credited = new Map(
    allDJs.map((d) => [
      d._id.toHexString(),
      (d.members?.length ? d.members : [d._id]).map((m) => mainOf.get(m.toHexString()) ?? m.toHexString()),
    ]),
  );

  const went = docs.filter((e) => attended(pickOf.get(e._id.toHexString())!));
  const unanswered = docs.filter((e) => {
    const p = pickOf.get(e._id.toHexString())!;
    return p.went === undefined && p.status === "want" && e.date < today;
  });

  const types: Recap["types"] = {};
  const byCommunity = new Map<string, number>();
  const byDJ = new Map<string, number>();
  let sets = 0;
  for (const e of went) {
    types[e.type] = (types[e.type] ?? 0) + 1;
    for (const c of e.communityIds ?? []) {
      const n = communityNames.get(c.toHexString());
      if (n) byCommunity.set(n, (byCommunity.get(n) ?? 0) + 1);
    }
    for (const d of e.lineup ?? []) {
      const who = credited.get(d.toHexString());
      if (!who) continue;
      sets++;
      for (const id of who) {
        const n = djNames.get(id);
        if (n) byDJ.set(n, (byDJ.get(n) ?? 0) + 1);
      }
    }
  }

  // Busiest week of the month, or month of the year.
  const buckets = new Map<string, number>();
  if (period.kind === "year") {
    for (let m = 1; m <= 12; m++) buckets.set(`${period.key}-${String(m).padStart(2, "0")}`, 0);
    for (const e of went) buckets.set(monthKey(e.date), (buckets.get(monthKey(e.date)) ?? 0) + 1);
  } else {
    for (const e of went) buckets.set(weekStart(e.date), (buckets.get(weekStart(e.date)) ?? 0) + 1);
  }
  const busiest = [...buckets].sort((a, b) => a[0].localeCompare(b[0])).map(([label, count]) => ({ label, count }));

  // Friends: people who share their calendar with you and went to the same events.
  const owners = (await shares.find({ viewerId: me._id }).toArray()).map((s) => s.ownerId);
  const friendCounts = new Map<string, number>();
  if (owners.length && went.length) {
    const theirs = await picks.find({ userId: { $in: owners }, eventId: { $in: went.map((e) => e._id) } }).toArray();
    for (const p of theirs) if (attended(p)) friendCounts.set(p.userId.toHexString(), (friendCounts.get(p.userId.toHexString()) ?? 0) + 1);
  }
  const { users } = await collections();
  const people = friendCounts.size
    ? await users.find({ _id: { $in: [...friendCounts.keys()].map((x) => new ObjectId(x)) } }).toArray()
    : [];
  const friends = people
    .map((u) => ({ id: u._id.toHexString(), name: u.name || "Friend", image: u.image ?? null, count: friendCounts.get(u._id.toHexString()) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5);

  const recapEvents = went.map((e) => toRecapEvent(e, communityNames));
  return {
    period,
    nights: new Set(went.map((e) => e.date)).size,
    events: recapEvents,
    first: recapEvents[0] ?? null,
    types,
    communities: top(byCommunity, 6),
    communityCount: byCommunity.size,
    djs: top(byDJ, 4),
    djCount: byDJ.size,
    sets,
    busiest,
    friends,
    unanswered: unanswered.map((e) => toRecapEvent(e, communityNames)),
  };
}

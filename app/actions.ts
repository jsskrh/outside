"use server";

// Every function here is callable from the browser, so each one checks who is
// signed in and validates its input before touching the database.

import { randomBytes } from "node:crypto";
import { Binary, MongoServerError, ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import {
  addDays,
  formatDay,
  formatTimeRange,
  isValidISODate,
  isValidTime,
  parseISODate,
  toISODate,
  todayISO,
} from "@/lib/dates";
import { eventLabel, logActivity } from "@/lib/activity";
import { isInstagram, normalizeLink } from "@/lib/links";
import { findOrAdd, leaveSets, renameInSets, resolveAct, resolveLineup, resolveMembers } from "@/lib/acts";
import { actName, connector, parseLineup, parseMembers, splitAct } from "@/lib/lineup";
import { collections, communityKey, isDuplicateKey, type DJDoc, type EventDoc } from "@/lib/mongo";
import { getAdmin, getMe, isOwner, isOwnerEmail, toObjectId } from "@/lib/session";
import {
  ARTIST_KIND_LABEL,
  ARTIST_KINDS,
  EVENT_STATUSES,
  EVENT_TYPES,
  STATUSES,
  guessArtistKind,
  type ArtistKind,
  type EventStatus,
  type EventType,
  type Status,
} from "@/lib/types";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string } | null;

const fail = (error: string) => ({ ok: false as const, error });

function safePath(v: unknown): string {
  const s = typeof v === "string" ? v : "/";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/";
}

const refreshAll = () => revalidatePath("/", "layout");

// Two simultaneous upserts on a unique index can race; the loser just needs
// a retry.
async function retryOnDuplicate(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (e) {
    if (e instanceof MongoServerError && e.code === 11000) await run();
    else throw e;
  }
}

// ---------- sign in / out ----------

export async function signInWithGoogle(formData: FormData) {
  await signIn("google", { redirectTo: safePath(formData.get("redirectTo")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

// ---------- account ----------

/** Deletes the signed-in user's account, picks, share link and every sharing
 *  connection in either direction, then signs them out. */
/** Removes a user and everything tied to them: picks, sharing in both
 *  directions, and their suggestions. */
async function deleteUserData(userId: ObjectId) {
  const { users, picks, shares, suggestions } = await collections();
  await Promise.all([
    picks.deleteMany({ userId }),
    shares.deleteMany({ $or: [{ ownerId: userId }, { viewerId: userId }] }),
    suggestions.deleteMany({ userId }),
  ]);
  await users.deleteOne({ _id: userId });
}

export async function deleteAccount() {
  const me = await getMe();
  if (me) {
    await deleteUserData(me._id);
    refreshAll();
  }
  await signOut({ redirectTo: "/discover?deleted=1" });
}

// ---------- picks ----------

export async function setPick(eventId: string, status: Status | null): Promise<ActionResult> {
  const me = await getMe();
  if (!me) return fail("Sign in to save your picks.");
  const eid = toObjectId(eventId);
  if (!eid) return fail("Unknown event.");
  if (status !== null && !STATUSES.includes(status)) return fail("Unknown status.");

  const { events, picks } = await collections();
  if (status === null) {
    await picks.deleteOne({ userId: me._id, eventId: eid });
    return { ok: true };
  }
  if (!(await events.findOne({ _id: eid }, { projection: { _id: 1 } }))) {
    return fail("That event was removed. Reload to see the latest list.");
  }
  await retryOnDuplicate(() =>
    picks.updateOne(
      { userId: me._id, eventId: eid },
      { $set: { status, updatedAt: new Date() } },
      { upsert: true },
    ),
  );
  return { ok: true };
}

// ---------- sharing ----------

const newToken = () => randomBytes(12).toString("base64url");

export async function createShareLink() {
  const me = await getMe();
  if (!me) redirect("/discover");
  if (!me.shareToken) {
    const { users } = await collections();
    await users.updateOne({ _id: me._id, shareToken: { $exists: false } }, { $set: { shareToken: newToken() } });
  }
  refreshAll();
}

/** After an event: say whether you went. Saying you went to an event you
 *  hadn't picked adds it to your picks. */
export async function setWent(eventId: string, went: boolean): Promise<ActionResult> {
  const me = await getMe();
  if (!me) return fail("Sign in first.");
  const eid = toObjectId(eventId);
  if (!eid) return fail("Unknown event.");
  const { events, picks } = await collections();
  const ev = await events.findOne({ _id: eid }, { projection: { date: 1 } });
  if (!ev) return fail("That event was removed.");
  if (ev.date > todayISO()) return fail("That hasn't happened yet.");
  await retryOnDuplicate(() =>
    picks.updateOne(
      { userId: me._id, eventId: eid },
      { $set: { went, updatedAt: new Date() }, $setOnInsert: { status: "want" } },
      { upsert: went },
    ),
  );
  refreshAll();
  return { ok: true };
}

// ---------- calendar sync ----------

// Longer than share links: anyone with this link can read your picks.
const newCalendarToken = () => randomBytes(18).toString("base64url");

/** Turns on your private calendar feed. */
export async function createCalendarLink() {
  const me = await getMe();
  if (!me) redirect("/discover");
  if (!me.calendarToken) {
    const { users } = await collections();
    await users.updateOne(
      { _id: me._id, calendarToken: { $exists: false } },
      { $set: { calendarToken: newCalendarToken() } },
    );
  }
  refreshAll();
}

/** Gives you a new feed link; calendars using the old one stop updating. */
export async function resetCalendarLink() {
  const me = await getMe();
  if (!me) redirect("/discover");
  const { users } = await collections();
  await users.updateOne({ _id: me._id }, { $set: { calendarToken: newCalendarToken() } });
  refreshAll();
}

/** Turns the feed off. */
export async function stopCalendarLink() {
  const me = await getMe();
  if (!me) redirect("/discover");
  const { users } = await collections();
  await users.updateOne({ _id: me._id }, { $unset: { calendarToken: "" } });
  refreshAll();
}

export async function resetShareLink() {
  const me = await getMe();
  if (!me) redirect("/discover");
  const { users } = await collections();
  await users.updateOne({ _id: me._id }, { $set: { shareToken: newToken() } });
  refreshAll();
}

/** Stop someone from seeing my calendar. */
export async function removeViewer(formData: FormData) {
  const me = await getMe();
  const viewerId = toObjectId(formData.get("userId"));
  if (!me || !viewerId) return;
  const { shares } = await collections();
  await shares.deleteOne({ ownerId: me._id, viewerId });
  refreshAll();
}

/** Stop seeing someone else's calendar. */
export async function stopViewing(formData: FormData) {
  const me = await getMe();
  const ownerId = toObjectId(formData.get("userId"));
  if (!me || !ownerId) return;
  const { shares } = await collections();
  await shares.deleteOne({ ownerId, viewerId: me._id });
  refreshAll();
}

/** Let someone who already shares with me see my calendar too. */
export async function shareBack(formData: FormData) {
  const me = await getMe();
  const friendId = toObjectId(formData.get("userId"));
  const back = safePath(formData.get("back"));
  if (!me || !friendId) redirect(back);

  const { shares } = await collections();
  const theyShare = await shares.findOne({ ownerId: friendId, viewerId: me._id });
  if (theyShare) {
    await retryOnDuplicate(() =>
      shares.updateOne(
        { ownerId: me._id, viewerId: friendId },
        { $setOnInsert: { createdAt: new Date() } },
        { upsert: true },
      ),
    );
  }
  refreshAll();
  redirect(back);
}

// ---------- admin: events ----------

function readLink(fd: FormData, field: string, label: string) {
  const link = normalizeLink(String(fd.get(field) ?? ""));
  return link === null ? fail(`The ${label} doesn't look right.`) : { ok: true as const, value: link };
}

/** Community ids ticked on the form, keeping only ones that exist. */
async function readCommunityIds(fd: FormData): Promise<ObjectId[]> {
  const ids = fd
    .getAll("communityIds")
    .map((v) => toObjectId(v))
    .filter((v): v is ObjectId => !!v);
  if (!ids.length) return [];
  const { communities } = await collections();
  const found = await communities.find({ _id: { $in: ids } }, { projection: { _id: 1 } }).toArray();
  return found.map((c) => c._id);
}

async function readEventForm(fd: FormData) {
  const date = String(fd.get("date") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  const type = String(fd.get("type") ?? "");

  if (!isValidISODate(date)) return fail("Pick a date.");
  if (!name || name.length > 120) return fail("Name must be 1 to 120 characters.");
  if (!EVENT_TYPES.includes(type as EventType)) return fail("Pick a type.");
  const ticket = readLink(fd, "ticketUrl", "ticket link");
  if (!ticket.ok) return ticket;
  const insta = readLink(fd, "instagramUrl", "Instagram link");
  if (!insta.ok) return insta;
  const startTime = String(fd.get("startTime") ?? "").trim();
  const endTime = String(fd.get("endTime") ?? "").trim();
  const venue = String(fd.get("venue") ?? "").trim().replace(/\s+/g, " ");
  if (startTime && !isValidTime(startTime)) return fail("The start time doesn't look right.");
  if (endTime && !isValidTime(endTime)) return fail("The end time doesn't look right.");
  if (endTime && !startTime) return fail("Add a start time too.");
  if (venue.length > 100) return fail("Keep the venue under 100 characters.");
  const status = String(fd.get("status") ?? "") as EventStatus;
  if (!EVENT_STATUSES.includes(status)) return fail("Pick a status.");
  const lineupActs = parseLineup(String(fd.get("lineup") ?? ""));
  if (lineupActs.flat().length > MAX_LINEUP) return fail(`Keep the lineup to ${MAX_LINEUP} names.`);
  if (lineupActs.flat().some((n) => n.length > 60)) return fail("Artist names must be under 60 characters.");
  const newKind = guessArtistKind(type as EventType);
  return {
    ok: true as const,
    value: {
      date,
      name,
      type: type as EventType,
      ticketUrl: ticket.value,
      instagramUrl: insta.value,
      communityIds: await readCommunityIds(fd),
      startTime,
      endTime,
      venue,
      status,
      lineup: lineupActs.length ? await resolveLineup((await collections()).djs, lineupActs, newKind) : [],
    },
  };
}

const MAX_LINEUP = 40;

const MAX_REPEATS = 52;

/** The dates for a new event: just its own, or one per week or two weeks up
 *  to the "until" date. */
function readRepeatDates(fd: FormData, first: string) {
  const every = String(fd.get("repeat") ?? "");
  if (!every) return { ok: true as const, value: [first] };
  const step = every === "weekly" ? 7 : every === "fortnightly" ? 14 : 0;
  if (!step) return fail("Pick how often it repeats.");
  const until = String(fd.get("repeatUntil") ?? "").trim();
  if (!isValidISODate(until) || until <= first) return fail("Pick an end date after the first one.");
  const dates: string[] = [];
  for (let t = parseISODate(first); toISODate(t) <= until; t = addDays(t, step)) dates.push(toISODate(t));
  if (dates.length > MAX_REPEATS) return fail(`That's more than ${MAX_REPEATS} repeats. Pick an earlier end date.`);
  return { ok: true as const, value: dates };
}

/** A short list of what changed on an event, for the activity log. */
async function describeEventChanges(
  before: EventDoc,
  after: {
    name: string;
    date: string;
    type: EventType;
    ticketUrl: string;
    instagramUrl: string;
    communityIds: ObjectId[];
    startTime: string;
    endTime: string;
    venue: string;
    status: EventStatus;
    lineup: ObjectId[];
  },
): Promise<string[]> {
  const out: string[] = [];
  if (before.name !== after.name) out.push(`renamed from ${before.name}`);
  if (before.date !== after.date) out.push(`moved from ${formatDay(before.date)} to ${formatDay(after.date)}`);
  if (before.type !== after.type) out.push(`type ${before.type} → ${after.type}`);
  const t0 = formatTimeRange(before.startTime ?? "", before.endTime ?? "");
  const t1 = formatTimeRange(after.startTime, after.endTime);
  if (t0 !== t1) out.push(t1 ? `time ${t1}` : "time removed");
  if ((before.venue ?? "") !== after.venue) out.push(after.venue ? `venue ${after.venue}` : "venue removed");
  const link = (a: string | undefined, b: string, what: string) => {
    if ((a ?? "") === b) return;
    out.push(!a ? `${what} added` : !b ? `${what} removed` : `${what} changed`);
  };
  link(before.ticketUrl, after.ticketUrl, "ticket link");
  link(before.instagramUrl, after.instagramUrl, "Instagram link");
  const was = new Set((before.communityIds ?? []).map((x) => x.toHexString()));
  const now = new Set(after.communityIds.map((x) => x.toHexString()));
  const changed = [...now].filter((x) => !was.has(x)).concat([...was].filter((x) => !now.has(x)));
  if (changed.length) {
    const { communities } = await collections();
    const names = new Map(
      (await communities.find({ _id: { $in: changed.map((x) => new ObjectId(x)) } }).toArray()).map((c) => [
        c._id.toHexString(),
        c.name,
      ]),
    );
    for (const x of changed) out.push(`${now.has(x) ? "added" : "removed"} ${names.get(x) ?? "a community"}`);
  }
  if ((before.status ?? "") !== after.status) out.push(after.status ? `marked ${after.status}` : "marked on again");
  const l0 = (before.lineup ?? []).map((x) => x.toHexString());
  const l1 = after.lineup.map((x) => x.toHexString());
  if (l0.join() !== l1.join()) {
    const { djs } = await collections();
    const ids = [...new Set([...l0, ...l1])].map((x) => new ObjectId(x));
    const names = new Map((await djs.find({ _id: { $in: ids } }).toArray()).map((d) => [d._id.toHexString(), d.name]));
    const added = l1.filter((x) => !l0.includes(x)).map((x) => names.get(x));
    const removed = l0.filter((x) => !l1.includes(x)).map((x) => names.get(x));
    const bits = [added.length && `added ${added.join(", ")}`, removed.length && `removed ${removed.join(", ")}`];
    out.push(`lineup ${bits.filter(Boolean).join("; ") || "reordered"}`);
  }
  return out;
}

const requireAdmin = getAdmin;

async function nextOrder(date: string) {
  const { events } = await collections();
  const last = await events.find({ date }).sort({ order: -1 }).limit(1).next();
  return (last?.order ?? -1) + 1;
}

export async function addEvent(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit events.");
  const form = await readEventForm(fd);
  if (!form.ok) return form;
  const dates = readRepeatDates(fd, form.value.date);
  if (!dates.ok) return dates;
  const { events } = await collections();
  const seriesId = dates.value.length > 1 ? new ObjectId() : null;
  const now = new Date();
  let firstId: ObjectId | null = null;
  for (const date of dates.value) {
    const r = await events.insertOne({ ...form.value, date, seriesId, order: await nextOrder(date), createdAt: now } as never);
    firstId ??= r.insertedId;
  }
  refreshAll();
  const n = dates.value.length;
  await logActivity(
    me,
    "events",
    n > 1
      ? `added ${form.value.name}, repeating ${n} times from ${formatDay(form.value.date)}`
      : `added ${eventLabel(form.value)}`,
  );
  // On to the new event's page, where the flyer goes.
  redirect(`/admin/events/${firstId!.toHexString()}?added=${n}`);
}

export async function saveEvent(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit events.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Unknown event.");
  const form = await readEventForm(fd);
  if (!form.ok) return form;
  const { events } = await collections();
  const current = await events.findOne({ _id: id });
  if (!current) return fail("That event was already deleted.");
  const order = current.date === form.value.date ? current.order : await nextOrder(form.value.date);
  await events.updateOne({ _id: id }, { $set: { ...form.value, order }, $unset: { url: "" } });
  refreshAll();
  const changes = await describeEventChanges(current, form.value);
  if (changes.length) await logActivity(me, "events", `edited ${eventLabel(form.value)}: ${changes.join(", ")}`);
  return { ok: true, message: "Saved" };
}

export async function deleteEvent(fd: FormData) {
  const me = await requireAdmin();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { events, picks } = await collections();
  const ev = await events.findOne({ _id: id }, { projection: { flyer: 1, name: 1, date: 1 } });
  await events.deleteOne({ _id: id });
  await picks.deleteMany({ eventId: id });
  await deleteImages(ev?.flyer ? [ev.flyer.id] : []);
  refreshAll();
  if (ev) await logActivity(me, "events", `deleted ${eventLabel(ev)}`);
  redirect("/admin");
}

async function deleteImages(ids: ObjectId[]) {
  if (!ids.length) return;
  const { images } = await collections();
  await images.deleteMany({ _id: { $in: ids } });
}

/** Deletes a repeating event and every later repeat in its series, with
 *  everyone's picks for them. Earlier repeats stay. */
export async function deleteSeriesFrom(fd: FormData) {
  const me = await requireAdmin();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { events, picks } = await collections();
  const ev = await events.findOne({ _id: id });
  if (!ev?.seriesId) return;
  const doomed = await events
    .find({ seriesId: ev.seriesId, date: { $gte: ev.date } }, { projection: { _id: 1, flyer: 1 } })
    .toArray();
  const ids = doomed.map((e) => e._id);
  await events.deleteMany({ _id: { $in: ids } });
  await picks.deleteMany({ eventId: { $in: ids } });
  await deleteImages(doomed.flatMap((e) => (e.flyer ? [e.flyer.id] : [])));
  refreshAll();
  await logActivity(me, "events", `deleted ${ev.name} from ${formatDay(ev.date)} on (${ids.length} repeats)`);
  redirect("/admin");
}

// ---------- admin: communities ----------

async function readCommunityForm(fd: FormData, selfId: ObjectId | null) {
  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!name || name.length > 60) return fail("Name must be 1 to 60 characters.");
  const insta = readLink(fd, "instagramUrl", "Instagram link");
  if (!insta.ok) return insta;

  // One level only: a parent can't itself have a parent, and a community
  // that has its own sub-communities can't go under another one.
  const { communities } = await collections();
  const parentRaw = String(fd.get("parentId") ?? "");
  let parentId: ObjectId | null = null;
  if (parentRaw) {
    parentId = toObjectId(parentRaw);
    const parent = parentId && (await communities.findOne({ _id: parentId }));
    if (!parent || (selfId && parent._id.equals(selfId))) return fail("Pick a different parent.");
    if (parent.parentId) return fail(`${parent.name} is already part of another community.`);
    if (selfId && (await communities.findOne({ parentId: selfId }))) {
      return fail("This community has its own sub-communities, so it can't go under another one.");
    }
  }
  return { ok: true as const, value: { name, nameKey: communityKey(name), instagramUrl: insta.value, parentId } };
}

export async function addCommunity(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit communities.");
  const form = await readCommunityForm(fd, null);
  if (!form.ok) return form;
  const { communities } = await collections();
  try {
    await communities.insertOne({ ...form.value, createdAt: new Date() } as never);
  } catch (e) {
    if (isDuplicateKey(e)) return fail(`${form.value.name} already exists.`);
    throw e;
  }
  refreshAll();
  await logActivity(me, "communities", `added the community ${form.value.name}`);
  return { ok: true, message: `Added ${form.value.name}` };
}

export async function saveCommunity(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit communities.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Unknown community.");
  const form = await readCommunityForm(fd, id);
  if (!form.ok) return form;
  const { communities } = await collections();
  try {
    const r = await communities.updateOne({ _id: id }, { $set: form.value });
    if (!r.matchedCount) return fail("That community was already deleted.");
  } catch (e) {
    if (isDuplicateKey(e)) return fail(`Another community is already called ${form.value.name}.`);
    throw e;
  }
  refreshAll();
  await logActivity(me, "communities", `edited the community ${form.value.name}`);
  return { ok: true, message: "Saved" };
}

/** Deletes a community. Its events stay; they just lose the label. Any
 *  sub-communities stay too, without a parent. */
export async function deleteCommunity(fd: FormData) {
  const me = await requireAdmin();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { communities, events } = await collections();
  const gone = await communities.findOne({ _id: id });
  await events.updateMany({ communityIds: id }, { $pull: { communityIds: id } });
  await communities.updateMany({ parentId: id }, { $set: { parentId: null } });
  const { users } = await collections();
  await users.updateMany({}, { $pull: { follows: { id } } });
  await communities.deleteOne({ _id: id });
  refreshAll();
  if (gone) await logActivity(me, "communities", `deleted the community ${gone.name}`);
  redirect("/admin/communities");
}

/** Sets which of the listed events a community is on: ticked ones get it,
 *  unticked ones lose it. Events not on the page aren't touched. */
export async function setCommunityEvents(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit communities.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Unknown community.");
  const { communities, events } = await collections();
  const community = await communities.findOne({ _id: id });
  if (!community) return fail("That community was deleted.");
  const ids = (name: string) =>
    fd
      .getAll(name)
      .map((v) => toObjectId(v))
      .filter((v): v is ObjectId => !!v);
  const shown = ids("shownIds");
  const ticked = new Set(ids("eventIds").map((x) => x.toHexString()));
  const on = shown.filter((x) => ticked.has(x.toHexString()));
  const off = shown.filter((x) => !ticked.has(x.toHexString()));
  // For the log: how many events actually gained or lost the community.
  const had = new Set(
    (await events.find({ _id: { $in: shown }, communityIds: id }, { projection: { _id: 1 } }).toArray()).map((e) =>
      e._id.toHexString(),
    ),
  );
  const added = on.filter((x) => !had.has(x.toHexString())).length;
  const removed = off.filter((x) => had.has(x.toHexString())).length;
  if (on.length) await events.updateMany({ _id: { $in: on } }, { $addToSet: { communityIds: id } });
  if (off.length) await events.updateMany({ _id: { $in: off } }, { $pull: { communityIds: id } });
  refreshAll();
  if (added || removed) {
    const parts = [added && `added to ${added} ${added === 1 ? "event" : "events"}`, removed && `removed from ${removed}`];
    await logActivity(me, "communities", `${community.name}: ${parts.filter(Boolean).join(", ")}`);
  }
  return { ok: true, message: `Saved. ${community.name} is on ${on.length} ${on.length === 1 ? "event" : "events"} here.` };
}

// ---------- owners: admins and members ----------

async function requireOwner() {
  const me = await getMe();
  return isOwner(me) ? me : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function addAdmin(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireOwner();
  if (!me) return fail("Only owners can add admins.");
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 200) return fail("Enter the Google email they sign in with.");
  if (isOwnerEmail(email)) return fail("That's an owner already.");
  const { admins } = await collections();
  try {
    await admins.insertOne({ email, addedBy: me._id, createdAt: new Date() } as never);
  } catch (e) {
    if (isDuplicateKey(e)) return fail("They're already an admin.");
    throw e;
  }
  refreshAll();
  await logActivity(me, "people", `made ${email} an admin`);
  return { ok: true, message: `${email} is now an admin` };
}

export async function removeAdmin(fd: FormData) {
  const me = await requireOwner();
  if (!me) return;
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const { admins } = await collections();
  const r = await admins.deleteOne({ email });
  if (r.deletedCount) await logActivity(me, "people", `removed ${email} as an admin`);
  refreshAll();
}

/** Removes a member's account and sharing. With block=1, they also can't
 *  sign in again until unblocked. Owners and yourself can't be removed. */
export async function removeMember(fd: FormData) {
  const me = await requireOwner();
  if (!me) return;
  const id = toObjectId(fd.get("userId"));
  if (!id || id.equals(me._id)) return;
  const { users, admins, blocks } = await collections();
  const user = await users.findOne({ _id: id });
  if (!user || isOwner(user)) return;
  if (fd.get("block") === "1") {
    await blocks.updateOne(
      { googleId: user.googleId },
      { $setOnInsert: { email: user.email, name: user.name, blockedBy: me._id, createdAt: new Date() } },
      { upsert: true },
    );
  }
  await admins.deleteOne({ email: user.email.toLowerCase() });
  await deleteUserData(id);
  await logActivity(
    me,
    "people",
    `${fd.get("block") === "1" ? "removed and blocked" : "removed"} ${user.name} (${user.email})`,
  );
  refreshAll();
}

export async function unblock(fd: FormData) {
  const me = await requireOwner();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { blocks } = await collections();
  const b = await blocks.findOneAndDelete({ _id: id });
  if (b) await logActivity(me, "people", `unblocked ${b.name} (${b.email})`);
  refreshAll();
}

// ---------- suggestions ----------

const MAX_PENDING_PER_PERSON = 10;

function readSuggestionForm(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  const date = String(fd.get("date") ?? "").trim();
  const type = String(fd.get("type") ?? "");
  const note = String(fd.get("note") ?? "").trim();
  if (!name || name.length > 120) return fail("Name must be 1 to 120 characters.");
  if (!isValidISODate(date)) return fail("Pick a date.");
  if (!EVENT_TYPES.includes(type as EventType)) return fail("Pick a type.");
  if (note.length > 300) return fail("Keep the note under 300 characters.");
  const link = readLink(fd, "url", "link");
  if (!link.ok) return link;
  return { ok: true as const, value: { name, date, type: type as EventType, url: link.value, note } };
}

/** Any signed-in member can suggest an event for admins to review. */
export async function suggestEvent(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await getMe();
  if (!me) return fail("Sign in to suggest an event.");
  const form = readSuggestionForm(fd);
  if (!form.ok) return form;
  const { suggestions } = await collections();
  const pending = await suggestions.countDocuments({ userId: me._id, status: "pending" });
  if (pending >= MAX_PENDING_PER_PERSON) {
    return fail(`You have ${pending} suggestions waiting. Give the admins a moment to catch up.`);
  }
  await suggestions.insertOne({ ...form.value, userId: me._id, status: "pending", createdAt: new Date() } as never);
  refreshAll();
  return { ok: true, message: `Thanks! ${form.value.name} is with the admins.` };
}

/** Adds a suggestion to the calendar, with any edits the admin made. A link
 *  goes in as the Instagram link if it's an Instagram page, otherwise as the
 *  ticket link. */
export async function addSuggestion(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can add suggestions.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Unknown suggestion.");
  const form = readSuggestionForm(fd);
  if (!form.ok) return form;
  const { suggestions, events } = await collections();
  const suggestion = await suggestions.findOne({ _id: id, status: "pending" });
  if (!suggestion) return fail("Someone already handled this one.");
  const { name, date, type, url } = form.value;
  const insta = isInstagram(url);
  const r = await events.insertOne({
    date,
    name,
    type,
    ticketUrl: insta ? "" : url,
    instagramUrl: insta ? url : "",
    communityIds: [],
    startTime: "",
    endTime: "",
    venue: "",
    seriesId: null,
    order: await nextOrder(date),
    createdAt: new Date(),
  } as never);
  await suggestions.updateOne(
    { _id: id },
    { $set: { status: "added", eventId: r.insertedId, handledBy: me._id, handledAt: new Date() } },
  );
  refreshAll();
  const by = await (await collections()).users.findOne({ _id: suggestion.userId });
  await logActivity(me, "suggestions", `added ${eventLabel({ name, date })} from ${by ? `${by.name}'s` : "a"} suggestion`);
  return { ok: true, message: `Added ${name}. Open it under Events to add the rest.` };
}

export async function dismissSuggestion(fd: FormData) {
  const me = await requireAdmin();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { suggestions } = await collections();
  const sug = await suggestions.findOne({ _id: id, status: "pending" });
  await suggestions.updateOne(
    { _id: id, status: "pending" },
    { $set: { status: "dismissed", handledBy: me._id, handledAt: new Date() } },
  );
  refreshAll();
  if (sug) await logActivity(me, "suggestions", `dismissed the suggestion ${eventLabel(sug)}`);
}

// ---------- flyers ----------

/** Flyers are shrunk in the browser first, so anything near this size means
 *  something went wrong. Keeps uploads under the 1 MB server action limit. */
const MAX_FLYER_BYTES = 950_000;
const FLYER_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Instagram's and Facebook's image servers. Only these, so this can't be
// used to make the server fetch anything else.
const IMAGE_HOSTS = ["cdninstagram.com", "fbcdn.net"];
const MAX_FETCHED_BYTES = 5_000_000;

/** Fetches an image dragged or pasted in from Instagram (the browser only
 *  gets its address, and can't load it itself), so it can be cropped and
 *  uploaded like any other photo. */
export async function fetchImageForUpload(
  raw: string,
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!(await requireAdmin())) return fail("Only admins can add photos.");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail("That isn't an image.");
  }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || !IMAGE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
    return fail("Only images from Instagram can be dragged in. Save it and drop the file instead.");
  }
  const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!res?.ok) return fail("Couldn't load that image. Save it and drop the file instead.");
  const type = res.headers.get("content-type")?.split(";")[0].trim() ?? "";
  if (!FLYER_TYPES.includes(type)) return fail("That isn't a JPEG, PNG or WebP image.");
  if (Number(res.headers.get("content-length") ?? 0) > MAX_FETCHED_BYTES) return fail("That image is too big.");
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_FETCHED_BYTES) return fail("That image is too big.");
  return { ok: true, dataUrl: `data:${type};base64,${bytes.toString("base64")}` };
}

/** Checks an uploaded image (shrunk in the browser) and stores it. */
async function storeImage(fd: FormData, field: string, by: ObjectId) {
  const file = fd.get(field);
  if (!(file instanceof File)) return fail("Pick an image.");
  if (!FLYER_TYPES.includes(file.type)) return fail("Use a JPEG, PNG or WebP image.");
  if (file.size > MAX_FLYER_BYTES) return fail("That image is too big. Try a smaller one.");
  const width = Math.round(Number(fd.get("width")));
  const height = Math.round(Number(fd.get("height")));
  if (!(width > 0 && width <= 4000 && height > 0 && height <= 4000)) return fail("Couldn't read the image size.");
  const { images } = await collections();
  const r = await images.insertOne({
    data: new Binary(Buffer.from(await file.arrayBuffer())),
    contentType: file.type,
    width,
    height,
    bytes: file.size,
    createdBy: by,
    createdAt: new Date(),
  } as never);
  return { ok: true as const, value: { id: r.insertedId, width, height } };
}

/** Sets an event's flyer, replacing any old one. */
export async function setFlyer(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can add flyers.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Pick an image.");
  const { events } = await collections();
  const ev = await events.findOne({ _id: id }, { projection: { flyer: 1, name: 1, date: 1 } });
  if (!ev) return fail("That event was deleted.");
  const img = await storeImage(fd, "flyer", me._id);
  if (!img.ok) return img;
  await events.updateOne({ _id: id }, { $set: { flyer: img.value } });
  await deleteImages(ev.flyer ? [ev.flyer.id] : []);
  refreshAll();
  await logActivity(me, "events", `${ev.flyer ? "changed the flyer on" : "added a flyer to"} ${eventLabel(ev)}`);
  return { ok: true, message: "Flyer saved" };
}

export async function removeFlyer(fd: FormData) {
  const me = await requireAdmin();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { events } = await collections();
  const ev = await events.findOne({ _id: id }, { projection: { flyer: 1, name: 1, date: 1 } });
  if (!ev?.flyer) return;
  await events.updateOne({ _id: id }, { $unset: { flyer: "" } });
  await deleteImages([ev.flyer.id]);
  refreshAll();
  await logActivity(me, "events", `removed the flyer from ${eventLabel(ev)}`);
}

// ---------- following communities ----------

/** Follow or unfollow a community. */
export async function setFollow(communityId: string, on: boolean): Promise<ActionResult> {
  const me = await getMe();
  if (!me) return fail("Sign in to follow communities.");
  const id = toObjectId(communityId);
  if (!id) return fail("Unknown community.");
  const { users, communities } = await collections();
  if (on) {
    if (!(await communities.findOne({ _id: id }))) return fail("That community was deleted.");
    // Only add it once, keeping the original "since" date.
    await users.updateOne({ _id: me._id, "follows.id": { $ne: id } }, { $push: { follows: { id, since: new Date() } } });
  } else {
    await users.updateOne({ _id: me._id }, { $pull: { follows: { id } } });
  }
  refreshAll();
  return { ok: true };
}

/** Form version of unfollowing, for the Friends page. */
export async function unfollowCommunity(fd: FormData) {
  await setFollow(String(fd.get("communityId") ?? ""), false);
}

// ---------- admin: artists (DJs, live acts, comedians, hosts) ----------

const readKind = (v: unknown) => (ARTIST_KINDS.includes(v as ArtistKind) ? (v as ArtistKind) : null);

async function readDJForm(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!name || name.length > 60) return fail("Name must be 1 to 60 characters.");
  const kind = readKind(fd.get("kind"));
  if (!kind) return fail("Pick what they do.");
  const insta = readLink(fd, "instagramUrl", "Instagram link");
  if (!insta.ok) return insta;
  return { ok: true as const, value: { name, nameKey: communityKey(name), kind, instagramUrl: insta.value } };
}

export async function addDJ(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit artists.");
  const form = await readDJForm(fd);
  if (!form.ok) return form;
  const { djs } = await collections();
  const names = splitAct(form.value.name);
  try {
    if (names.length > 1) {
      // "A b2b B" is a set of A and B, made the same way as from a lineup.
      if (await djs.findOne({ nameKey: form.value.nameKey })) return fail(`${form.value.name} is already on the list.`);
      const id = await resolveAct(djs, names, form.value.kind);
      await djs.updateOne({ _id: id }, { $set: { kind: form.value.kind, instagramUrl: form.value.instagramUrl } });
    } else {
      await djs.insertOne({ ...form.value, createdAt: new Date() } as never);
    }
  } catch (e) {
    if (isDuplicateKey(e)) return fail(`${form.value.name} is already on the list.`);
    throw e;
  }
  refreshAll();
  await logActivity(me, "djs", `added the ${ARTIST_KIND_LABEL[form.value.kind]} ${form.value.name}`);
  return { ok: true, message: `Added ${form.value.name}` };
}

export async function saveDJ(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit artists.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Unknown artist.");
  const typed = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (typed.length > 60) return fail("Keep the name under 60 characters.");
  const kind = readKind(fd.get("kind"));
  if (!kind) return fail("Pick what they do.");
  const insta = readLink(fd, "instagramUrl", "Instagram link");
  if (!insta.ok) return insta;
  const { djs } = await collections();
  const before = await djs.findOne({ _id: id });
  if (!before) return fail("That artist was already deleted.");

  // Who's in it: only sent for a set, or once "Make this a set" is open.
  // Left out, the members stay as they are; emptied, they're a solo artist.
  const membersRaw = fd.get("members");
  let members: DJDoc[] | null = null;
  if (typeof membersRaw === "string") {
    const names = parseMembers(membersRaw);
    if (names.length === 1) return fail("A set needs two or more artists. Empty the box to make them one artist.");
    if (names.some((n) => n.length > 60)) return fail("Artist names must be under 60 characters.");
    if (names.length > 1) {
      if (names.some((n) => [before.nameKey, communityKey(typed)].includes(communityKey(n)))) {
        return fail(`${typed || before.name} can't be in their own set.`);
      }
      const inSet = await djs.findOne({ members: id });
      if (inSet) return fail(`${before.name} plays in ${inSet.name}, so they can't be a set themselves.`);
      members = await resolveMembers(djs, names, kind);
      if (members.length < 2) return fail("A set needs two or more different artists.");
      const ids = members.map((m) => m._id);
      const same = await djs.findOne({ _id: { $ne: id }, members: { $all: ids, $size: ids.length } });
      if (same) return fail(`That's already ${same.name}. Open it to give it a nickname.`);
    } else {
      members = [];
    }
  }
  const memberNames = (members ?? []).map((m) => m.name);
  const isSet = members ? members.length > 1 : !!before.members?.length;
  // A set without a nickname is named after who's in it.
  const name = typed || (isSet && members ? actName(memberNames) : "");
  if (!name) return fail(isSet ? "Give them a nickname or say who's in it." : "Give them a name.");
  const nameKey = communityKey(name);
  if (await djs.findOne({ nameKey, _id: { $ne: id } })) return fail(`Another artist is already called ${name}.`);

  // Alter ego of: their main artist. Left out, it stays as it is; emptied,
  // they're their own artist again.
  const mainRaw = fd.get("aliasOf");
  let main: DJDoc | null | undefined;
  if (typeof mainRaw === "string") {
    const mainName = mainRaw.trim().replace(/\s+/g, " ");
    if (!mainName) {
      main = null;
    } else {
      if (isSet) return fail("A b2b or b3b set can't be someone's alter ego.");
      if ([nameKey, before.nameKey].includes(communityKey(mainName))) return fail(`${name} can't be their own alter ego.`);
      if (await djs.findOne({ aliasOf: id })) {
        return fail(`${before.name} has alter egos of their own, so it can't be someone else's.`);
      }
      main = await findOrAdd(djs, mainName, kind);
      // Naming someone's alter ego means the artist behind it.
      if (main.aliasOf) main = (await djs.findOne({ _id: main.aliasOf })) ?? main;
      if (main._id.equals(id)) return fail(`${name} can't be their own alter ego.`);
      if (main.members?.length) return fail(`${main.name} is a b2b or b3b set, not one artist.`);
    }
  }

  // Sets named after them ("Old b2b B") follow the new name.
  await renameInSets(djs, id, name);
  const $set: Partial<DJDoc> = { name, nameKey, kind, instagramUrl: insta.value };
  const $unset: Record<string, ""> = {};
  if (members?.length) $set.members = members.map((m) => m._id);
  else if (members) $unset.members = "";
  if (main) $set.aliasOf = main._id;
  else if (main === null) $unset.aliasOf = "";
  try {
    await djs.updateOne({ _id: id }, Object.keys($unset).length ? { $set, $unset } : { $set });
  } catch (e) {
    if (isDuplicateKey(e)) return fail(`Another artist is already called ${name}.`);
    throw e;
  }
  refreshAll();
  const changes: string[] = [];
  if (before.name !== name) changes.push(`renamed from ${before.name}`);
  const kindWas = before.kind ?? "dj";
  if (kindWas !== kind) changes.push(`${ARTIST_KIND_LABEL[kindWas]} → ${ARTIST_KIND_LABEL[kind]}`);
  const [was, now] = [before.instagramUrl || null, insta.value || null];
  if (was !== now) changes.push(`Instagram link ${!was ? "added" : !now ? "removed" : "changed"}`);
  const wasIds = (before.members ?? []).map(String).join();
  if (members && wasIds !== members.map((m) => String(m._id)).join()) {
    changes.push(members.length ? `${connector(members.length)} of ${memberNames.join(", ")}` : "no longer a set");
  }
  if (main !== undefined && String(before.aliasOf ?? "") !== String(main?._id ?? "")) {
    changes.push(main ? `alter ego of ${main.name}` : "no longer an alter ego");
  }
  if (changes.length) await logActivity(me, "djs", `edited the artist ${name}: ${changes.join(", ")}`);
  return { ok: true, message: "Saved" };
}

/** Changes just what an artist does, from the artists list. */
export async function setArtistKind(id: string, kindRaw: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can edit artists.");
  const _id = toObjectId(id);
  const kind = readKind(kindRaw);
  if (!_id || !kind) return fail("Unknown artist.");
  const { djs } = await collections();
  const before = await djs.findOneAndUpdate({ _id }, { $set: { kind } }, { returnDocument: "before" });
  if (!before) return fail("That artist was already deleted.");
  const was = before.kind ?? "dj";
  if (was === kind) return { ok: true };
  refreshAll();
  await logActivity(me, "djs", `edited the artist ${before.name}: ${ARTIST_KIND_LABEL[was]} → ${ARTIST_KIND_LABEL[kind]}`);
  return { ok: true };
}

/** Sets an artist's photo, replacing any old one. */
export async function setArtistPhoto(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return fail("Only admins can add photos.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Pick an image.");
  const { djs } = await collections();
  const dj = await djs.findOne({ _id: id }, { projection: { photo: 1, name: 1 } });
  if (!dj) return fail("That artist was deleted.");
  const img = await storeImage(fd, "photo", me._id);
  if (!img.ok) return img;
  await djs.updateOne({ _id: id }, { $set: { photo: img.value } });
  await deleteImages(dj.photo ? [dj.photo.id] : []);
  refreshAll();
  await logActivity(me, "djs", `${dj.photo ? "changed the photo of" : "added a photo of"} ${dj.name}`);
  return { ok: true, message: "Photo saved" };
}

export async function removeArtistPhoto(fd: FormData) {
  const me = await requireAdmin();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { djs } = await collections();
  const dj = await djs.findOne({ _id: id }, { projection: { photo: 1, name: 1 } });
  if (!dj?.photo) return;
  await djs.updateOne({ _id: id }, { $unset: { photo: "" } });
  await deleteImages([dj.photo.id]);
  refreshAll();
  await logActivity(me, "djs", `removed the photo of ${dj.name}`);
}

/** Deletes an artist and takes them off every lineup. */
export async function deleteDJ(fd: FormData) {
  const me = await requireAdmin();
  if (!me) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { djs, events } = await collections();
  const dj = await djs.findOne({ _id: id });
  await leaveSets(djs, events, id);
  // Their alter egos become artists of their own.
  await djs.updateMany({ aliasOf: id }, { $unset: { aliasOf: "" } });
  await events.updateMany({ lineup: id }, { $pull: { lineup: id } });
  await djs.deleteOne({ _id: id });
  await deleteImages(dj?.photo ? [dj.photo.id] : []);
  refreshAll();
  if (dj) await logActivity(me, "djs", `deleted the artist ${dj.name}`);
  redirect("/admin/artists");
}

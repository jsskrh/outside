"use server";

// Every function here is callable from the browser, so each one checks who is
// signed in and validates its input before touching the database.

import { randomBytes } from "node:crypto";
import { MongoServerError, ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { addDays, isValidISODate, isValidTime, parseISODate, toISODate } from "@/lib/dates";
import { normalizeLink } from "@/lib/links";
import { collections, communityKey, isDuplicateKey } from "@/lib/mongo";
import { getMe, isAdmin, toObjectId } from "@/lib/session";
import { EVENT_TYPES, STATUSES, type EventType, type Status } from "@/lib/types";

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
export async function deleteAccount() {
  const me = await getMe();
  if (me) {
    const { users, picks, shares } = await collections();
    await Promise.all([
      picks.deleteMany({ userId: me._id }),
      shares.deleteMany({ $or: [{ ownerId: me._id }, { viewerId: me._id }] }),
    ]);
    await users.deleteOne({ _id: me._id });
    refreshAll();
  }
  await signOut({ redirectTo: "/?deleted=1" });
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
  if (!me) redirect("/");
  if (!me.shareToken) {
    const { users } = await collections();
    await users.updateOne({ _id: me._id, shareToken: { $exists: false } }, { $set: { shareToken: newToken() } });
  }
  refreshAll();
}

export async function resetShareLink() {
  const me = await getMe();
  if (!me) redirect("/");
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
    },
  };
}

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

async function requireAdmin() {
  const me = await getMe();
  return isAdmin(me) ? me : null;
}

async function nextOrder(date: string) {
  const { events } = await collections();
  const last = await events.find({ date }).sort({ order: -1 }).limit(1).next();
  return (last?.order ?? -1) + 1;
}

export async function addEvent(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return fail("Only admins can edit events.");
  const form = await readEventForm(fd);
  if (!form.ok) return form;
  const dates = readRepeatDates(fd, form.value.date);
  if (!dates.ok) return dates;
  const { events } = await collections();
  const seriesId = dates.value.length > 1 ? new ObjectId() : null;
  const now = new Date();
  for (const date of dates.value) {
    await events.insertOne({ ...form.value, date, seriesId, order: await nextOrder(date), createdAt: now } as never);
  }
  refreshAll();
  const n = dates.value.length;
  return { ok: true, message: n > 1 ? `Added ${form.value.name} ${n} times` : `Added ${form.value.name}` };
}

export async function saveEvent(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return fail("Only admins can edit events.");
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
  return { ok: true, message: "Saved" };
}

export async function deleteEvent(fd: FormData) {
  if (!(await requireAdmin())) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { events, picks } = await collections();
  await events.deleteOne({ _id: id });
  await picks.deleteMany({ eventId: id });
  refreshAll();
}

/** Deletes a repeating event and every later repeat in its series, with
 *  everyone's picks for them. Earlier repeats stay. */
export async function deleteSeriesFrom(fd: FormData) {
  if (!(await requireAdmin())) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { events, picks } = await collections();
  const ev = await events.findOne({ _id: id });
  if (!ev?.seriesId) return;
  const doomed = await events
    .find({ seriesId: ev.seriesId, date: { $gte: ev.date } }, { projection: { _id: 1 } })
    .toArray();
  const ids = doomed.map((e) => e._id);
  await events.deleteMany({ _id: { $in: ids } });
  await picks.deleteMany({ eventId: { $in: ids } });
  refreshAll();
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
  if (!(await requireAdmin())) return fail("Only admins can edit communities.");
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
  return { ok: true, message: `Added ${form.value.name}` };
}

export async function saveCommunity(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return fail("Only admins can edit communities.");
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
  return { ok: true, message: "Saved" };
}

/** Deletes a community. Its events stay; they just lose the label. Any
 *  sub-communities stay too, without a parent. */
export async function deleteCommunity(fd: FormData) {
  if (!(await requireAdmin())) return;
  const id = toObjectId(fd.get("id"));
  if (!id) return;
  const { communities, events } = await collections();
  await events.updateMany({ communityIds: id }, { $pull: { communityIds: id } });
  await communities.updateMany({ parentId: id }, { $set: { parentId: null } });
  await communities.deleteOne({ _id: id });
  refreshAll();
}

/** Sets which of the listed events a community is on: ticked ones get it,
 *  unticked ones lose it. Events not on the page aren't touched. */
export async function setCommunityEvents(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return fail("Only admins can edit communities.");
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
  if (on.length) await events.updateMany({ _id: { $in: on } }, { $addToSet: { communityIds: id } });
  if (off.length) await events.updateMany({ _id: { $in: off } }, { $pull: { communityIds: id } });
  refreshAll();
  return { ok: true, message: `Saved. ${community.name} is on ${on.length} ${on.length === 1 ? "event" : "events"} here.` };
}

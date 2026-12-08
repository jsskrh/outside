"use server";

// Every function here is callable from the browser, so each one checks who is
// signed in and validates its input before touching the database.

import { randomBytes } from "node:crypto";
import { MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { isValidISODate } from "@/lib/dates";
import { collections } from "@/lib/mongo";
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
const isToken = (t: string) => /^[A-Za-z0-9_-]{8,64}$/.test(t);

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

/** Redeem a share link: the link's owner now shares with me. */
export async function acceptShare(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const back = `/s/${encodeURIComponent(token)}`;
  const me = await getMe();
  if (!me || !isToken(token)) redirect(back);

  const { users, shares } = await collections();
  const owner = await users.findOne({ shareToken: token });
  if (owner && !owner._id.equals(me._id)) {
    await retryOnDuplicate(() =>
      shares.updateOne(
        { ownerId: owner._id, viewerId: me._id },
        { $setOnInsert: { createdAt: new Date() } },
        { upsert: true },
      ),
    );
  }
  refreshAll();
  redirect(back);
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

function readEventForm(fd: FormData) {
  const date = String(fd.get("date") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  const type = String(fd.get("type") ?? "");
  let url = String(fd.get("url") ?? "").trim();

  if (!isValidISODate(date)) return fail("Pick a date.");
  if (!name || name.length > 120) return fail("Name must be 1 to 120 characters.");
  if (!EVENT_TYPES.includes(type as EventType)) return fail("Pick a type.");
  if (url) {
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      url = u.toString();
    } catch {
      return fail("That link doesn't look right.");
    }
    if (url.length > 600) return fail("That link is too long.");
  }
  return { ok: true as const, value: { date, name, type: type as EventType, url } };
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
  const form = readEventForm(fd);
  if (!form.ok) return form;
  const { events } = await collections();
  await events.insertOne({
    ...form.value,
    order: await nextOrder(form.value.date),
    createdAt: new Date(),
  } as never);
  refreshAll();
  return { ok: true, message: `Added ${form.value.name}` };
}

export async function saveEvent(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await requireAdmin())) return fail("Only admins can edit events.");
  const id = toObjectId(fd.get("id"));
  if (!id) return fail("Unknown event.");
  const form = readEventForm(fd);
  if (!form.ok) return form;
  const { events } = await collections();
  const current = await events.findOne({ _id: id });
  if (!current) return fail("That event was already deleted.");
  const order = current.date === form.value.date ? current.order : await nextOrder(form.value.date);
  await events.updateOne({ _id: id }, { $set: { ...form.value, order } });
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

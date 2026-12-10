import "server-only";
import { cache } from "react";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { collections, type UserDoc } from "./mongo";

export function toObjectId(id: unknown): ObjectId | null {
  return typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) ? new ObjectId(id) : null;
}

const HOUR = 60 * 60 * 1000;

/** The signed-in user, or null. Cached for the length of one request. Also
 *  notes when they were last active, at most once an hour. */
export const getMe = cache(async (): Promise<UserDoc | null> => {
  const session = await auth();
  const id = toObjectId(session?.user?.id);
  if (!id) return null;
  const { users } = await collections();
  const me = await users.findOne({ _id: id });
  if (me && (!me.lastSeenAt || Date.now() - me.lastSeenAt.getTime() > HOUR)) {
    me.lastSeenAt = new Date();
    await users.updateOne({ _id: id }, { $set: { lastSeenAt: me.lastSeenAt } });
  }
  return me;
});

const ownerEmails = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

/** Owners are the emails in ADMIN_EMAILS. They can do everything, including
 *  managing admins and members, and can't be removed from inside the app. */
export function isOwner(user: UserDoc | null): boolean {
  return !!user?.email && ownerEmails().includes(user.email.toLowerCase());
}

export function isOwnerEmail(email: string): boolean {
  return ownerEmails().includes(email.toLowerCase());
}

/** Owners, plus anyone an owner added as an admin. Admins can edit events,
 *  communities and suggestions. */
export const isAdmin = cache(async (user: UserDoc | null): Promise<boolean> => {
  if (!user?.email) return false;
  if (isOwner(user)) return true;
  const { admins } = await collections();
  return !!(await admins.findOne({ email: user.email.toLowerCase() }));
});

/** The signed-in user if they're an admin, otherwise null. Every admin page
 *  and action checks this itself: the admin layout's sign-in screen doesn't
 *  stop a page from rendering. */
export async function getAdmin(): Promise<UserDoc | null> {
  const me = await getMe();
  return (await isAdmin(me)) ? me : null;
}

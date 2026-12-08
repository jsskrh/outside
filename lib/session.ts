import "server-only";
import { cache } from "react";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { collections, type UserDoc } from "./mongo";

export function toObjectId(id: unknown): ObjectId | null {
  return typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) ? new ObjectId(id) : null;
}

/** The signed-in user, or null. Cached for the length of one request. */
export const getMe = cache(async (): Promise<UserDoc | null> => {
  const session = await auth();
  const id = toObjectId(session?.user?.id);
  if (!id) return null;
  const { users } = await collections();
  return users.findOne({ _id: id });
});

export function isAdmin(user: UserDoc | null): boolean {
  if (!user?.email) return false;
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(user.email.toLowerCase());
}

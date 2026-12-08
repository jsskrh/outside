import "server-only";
import { collections } from "./mongo";

export async function upsertGoogleUser(p: {
  googleId: string;
  email: string;
  name: string;
  image: string | null;
}): Promise<string> {
  const { users } = await collections();
  const now = new Date();
  const user = await users.findOneAndUpdate(
    { googleId: p.googleId },
    {
      $set: { email: p.email, name: p.name, image: p.image, lastSignInAt: now },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true, returnDocument: "after" },
  );
  if (!user) throw new Error("Could not save user");
  return user._id.toHexString();
}

/** True if an owner removed and blocked this Google account. */
export async function isBlocked(googleId: string): Promise<boolean> {
  const { blocks } = await collections();
  return !!(await blocks.findOne({ googleId }));
}

import "server-only";
import { formatDay } from "./dates";
import { collections, type ActivityDoc, type UserDoc } from "./mongo";

/** Records an admin or owner change. Never throws: a failed log entry
 *  shouldn't undo the change itself. */
export async function logActivity(actor: UserDoc, area: ActivityDoc["area"], text: string) {
  try {
    const { activity } = await collections();
    await activity.insertOne({ at: new Date(), actorId: actor._id, actorName: actor.name || "Someone", area, text } as never);
  } catch (e) {
    console.error("Couldn't log activity", e);
  }
}

/** "Klub Aniko (Fri 11 Dec)" */
export const eventLabel = (e: { name: string; date: string }) => `${e.name} (${formatDay(e.date)})`;

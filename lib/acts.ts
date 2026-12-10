import "server-only";
import { MongoServerError, type Collection, type ObjectId } from "mongodb";
import { actName, BACK_TO_BACK, communityKey, hasNickname, splitAct } from "./lineup";
import type { DJDoc, EventDoc } from "./mongo";
import type { ArtistKind } from "./types";

// Lineups hold acts. An act is an artist, or a b2b or b3b set: an artist of
// its own (so it can have a nickname and an Instagram) whose `members` are
// the artists playing. The same people in any order are the same set.

type DJs = Collection<DJDoc>;

/** Finds an artist by name (any capitalisation), adding them as `kind` if new. */
export async function findOrAdd(djs: DJs, name: string, kind: ArtistKind): Promise<DJDoc> {
  const nameKey = communityKey(name);
  const doc = await djs.findOneAndUpdate(
    { nameKey },
    { $setOnInsert: { name, nameKey, instagramUrl: "", kind, createdAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  return doc!;
}

/** The artists for names playing back to back, found or added as `kind`, in
 *  order and each once. Members are solo artists: a set named among them
 *  stands for its own members. */
export async function resolveMembers(djs: DJs, names: string[], kind: ArtistKind): Promise<DJDoc[]> {
  const members: DJDoc[] = [];
  for (const name of names) {
    const d = await findOrAdd(djs, name, kind);
    const inSet = d.members?.length ? await djs.find({ _id: { $in: d.members } }).toArray() : [];
    // In the set's own billing order.
    const add = d.members?.length
      ? d.members.flatMap((id) => inSet.filter((m) => m._id.equals(id)))
      : [d];
    for (const m of add) if (!members.some((x) => x._id.equals(m._id))) members.push(m);
  }
  return members;
}

/** The act for one lineup slot: one name, or the names playing back to back. */
export async function resolveAct(djs: DJs, names: string[], kind: ArtistKind): Promise<ObjectId> {
  if (names.length === 1) return (await findOrAdd(djs, names[0], kind))._id;
  const members = await resolveMembers(djs, names, kind);
  if (members.length === 1) return members[0]._id;

  const ids = members.map((m) => m._id);
  const existing = await djs.findOne({ members: { $all: ids, $size: ids.length } });
  if (existing) return existing._id;
  // An artist may already be called "A b2b B" from before sets had members.
  const set = await findOrAdd(djs, actName(members.map((m) => m.name)), members[0].kind ?? kind);
  if (!set.members?.length) await djs.updateOne({ _id: set._id }, { $set: { members: ids } });
  return set._id;
}

/** A lineup's acts in order, each once. */
export async function resolveLineup(djs: DJs, slots: string[][], kind: ArtistKind): Promise<ObjectId[]> {
  const out: ObjectId[] = [];
  for (const names of slots) {
    if (!names.length) continue;
    const id = await resolveAct(djs, names, kind);
    if (!out.some((x) => x.equals(id))) out.push(id);
  }
  return out;
}

/** Each artist's current name, in the order given. */
async function namesOf(djs: DJs, ids: ObjectId[]): Promise<string[]> {
  const people = await djs.find({ _id: { $in: ids } }).toArray();
  return ids.map((id) => people.find((p) => p._id.equals(id))?.name ?? "");
}

/** Renames a set, unless another artist already has that name. */
async function renameSet(djs: DJs, id: ObjectId, name: string) {
  try {
    await djs.updateOne({ _id: id }, { $set: { name, nameKey: communityKey(name) } });
  } catch (e) {
    if (!(e instanceof MongoServerError && e.code === 11000)) throw e;
  }
}

/** Call before renaming an artist: sets called "Old b2b B" become "New b2b B".
 *  Sets with a nickname keep it. */
export async function renameInSets(djs: DJs, id: ObjectId, newName: string) {
  for (const set of await djs.find({ members: id }).toArray()) {
    const names = await namesOf(djs, set.members!);
    if (hasNickname(set.name, names)) continue;
    await renameSet(djs, set._id, actName(set.members!.map((m, i) => (m.equals(id) ? newName : names[i]))));
  }
}

/** Call before deleting an artist: takes them out of every set they're in. A
 *  set left with one person is replaced by that person on lineups, and goes. */
export async function leaveSets(djs: DJs, events: Collection<EventDoc>, id: ObjectId) {
  for (const set of await djs.find({ members: id }).toArray()) {
    const rest = set.members!.filter((m) => !m.equals(id));
    if (rest.length >= 2) {
      const nickname = hasNickname(set.name, await namesOf(djs, set.members!));
      await djs.updateOne({ _id: set._id }, { $pull: { members: id } });
      if (!nickname) await renameSet(djs, set._id, actName(await namesOf(djs, rest)));
      continue;
    }
    const [solo] = rest;
    if (!solo) {
      await events.updateMany({ lineup: set._id }, { $pull: { lineup: set._id } });
      await djs.deleteOne({ _id: set._id });
      continue;
    }
    await events.updateMany({ lineup: { $all: [set._id, solo] } }, { $pull: { lineup: set._id } });
    await events.updateMany({ lineup: set._id }, { $set: { "lineup.$[x]": solo } }, { arrayFilters: [{ x: set._id }] });
    await djs.deleteOne({ _id: set._id });
  }
}

/** Gives artists called "A b2b B" from before sets had members their members,
 *  adding A and B as artists if they're new. Safe to repeat. */
export async function splitBackToBacks(djs: DJs) {
  const combos = await djs
    .find({ members: { $exists: false }, name: { $regex: BACK_TO_BACK.source, $options: "i" } })
    .toArray();
  for (const combo of combos) {
    const names = splitAct(combo.name);
    if (names.length < 2) continue;
    const ids: ObjectId[] = [];
    for (const name of names) ids.push((await findOrAdd(djs, name, combo.kind ?? "dj"))._id);
    await djs.updateOne({ _id: combo._id }, { $set: { members: ids } });
  }
}

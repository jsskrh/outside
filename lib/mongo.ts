import "server-only";
import { MongoClient, MongoServerError, type Db, type ObjectId } from "mongodb";
import { SEED_EVENTS } from "./seed-events";
import type { EventType, Status } from "./types";

export type UserDoc = {
  _id: ObjectId;
  googleId: string;
  email: string;
  name: string;
  image: string | null;
  shareToken?: string;
  createdAt: Date;
  lastSignInAt: Date;
};

export type EventDoc = {
  _id: ObjectId;
  date: string; // YYYY-MM-DD
  name: string;
  type: EventType;
  url: string;
  order: number;
  createdAt: Date;
};

export type PickDoc = {
  _id: ObjectId;
  userId: ObjectId;
  eventId: ObjectId;
  status: Status;
  updatedAt: Date;
};

// ownerId lets viewerId see their calendar.
export type ShareDoc = {
  _id: ObjectId;
  ownerId: ObjectId;
  viewerId: ObjectId;
  createdAt: Date;
};

type MetaDoc = { _id: string; at: Date };

// Reuse one client across hot reloads and warm serverless invocations.
const g = globalThis as unknown as {
  _mongoClient?: Promise<MongoClient>;
  _mongoSetup?: Promise<void>;
};

function getClient(): Promise<MongoClient> {
  if (!g._mongoClient) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (and to Vercel).");
    g._mongoClient = new MongoClient(uri, { maxPoolSize: 10 })
      .connect()
      .catch((e) => {
        g._mongoClient = undefined;
        throw e;
      });
  }
  return g._mongoClient;
}

export async function db(): Promise<Db> {
  const client = await getClient();
  const d = client.db(process.env.MONGODB_DB || "outside");
  if (!g._mongoSetup) {
    g._mongoSetup = setup(d).catch((e) => {
      g._mongoSetup = undefined;
      throw e;
    });
  }
  await g._mongoSetup;
  return d;
}

export async function collections() {
  const d = await db();
  return {
    users: d.collection<UserDoc>("users"),
    events: d.collection<EventDoc>("events"),
    picks: d.collection<PickDoc>("picks"),
    shares: d.collection<ShareDoc>("shares"),
  };
}

export const isDuplicateKey = (e: unknown) => e instanceof MongoServerError && e.code === 11000;

// Indexes, plus a one-time load of the starting event list. The `meta` marker
// means deleting every event later won't bring the originals back.
async function setup(d: Db) {
  await Promise.all([
    d.collection("users").createIndex({ googleId: 1 }, { unique: true }),
    d.collection("users").createIndex({ shareToken: 1 }, { unique: true, sparse: true }),
    d.collection("events").createIndex({ date: 1, order: 1 }),
    d.collection("picks").createIndex({ userId: 1, eventId: 1 }, { unique: true }),
    d.collection("picks").createIndex({ eventId: 1 }),
    d.collection("shares").createIndex({ ownerId: 1, viewerId: 1 }, { unique: true }),
    d.collection("shares").createIndex({ viewerId: 1 }),
  ]);

  let firstRun = false;
  try {
    const r = await d
      .collection<MetaDoc>("meta")
      .updateOne({ _id: "seeded" }, { $setOnInsert: { at: new Date() } }, { upsert: true });
    firstRun = r.upsertedCount === 1;
  } catch (e) {
    if (!isDuplicateKey(e)) throw e; // another instance seeded at the same moment
  }
  if (!firstRun) return;

  const now = new Date();
  const perDay: Record<string, number> = {};
  await d.collection("events").insertMany(
    SEED_EVENTS.map(([date, name, type]) => ({
      date,
      name,
      type,
      url: "",
      order: (perDay[date] = (perDay[date] ?? -1) + 1),
      createdAt: now,
    })),
  );
}

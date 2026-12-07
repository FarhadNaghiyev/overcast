import { MongoClient, type Db } from "mongodb";

declare global {
  var __overcastMongoClientPromise: Promise<MongoClient> | undefined;
  var __overcastMongoInitPromise: Promise<void> | undefined;
}

const LEGACY_DEMO_SCAN_ID = "00000000-0000-0000-0000-00000000de40";

function getMongoUri(): string {
  return process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017/overcast";
}

function getDatabaseName(uri: string): string {
  if (process.env.MONGODB_DB?.trim()) {
    return process.env.MONGODB_DB.trim();
  }
  try {
    const parsed = new URL(uri);
    const dbPath = parsed.pathname.replace(/^\/+/, "").trim();
    if (dbPath) return dbPath;
  } catch {
    // Fallback to default database name below.
  }
  return "overcast";
}

async function getMongoClient(): Promise<MongoClient> {
  if (!globalThis.__overcastMongoClientPromise) {
    const uri = getMongoUri();
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    globalThis.__overcastMongoClientPromise = client.connect().catch((err) => {
      globalThis.__overcastMongoClientPromise = undefined;
      throw err;
    });
  }
  return globalThis.__overcastMongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(getDatabaseName(getMongoUri()));
}

export async function ensureDbReady(): Promise<Db> {
  const db = await getDb();

  if (!globalThis.__overcastMongoInitPromise) {
    globalThis.__overcastMongoInitPromise = (async () => {
      const users = db.collection("users");
      await users.createIndex({ id: 1 }, { unique: true });
      await users.createIndex({ email: 1 }, { unique: true });

      const sessions = db.collection("sessions");
      await sessions.createIndex({ tokenHash: 1 }, { unique: true });
      await sessions.createIndex({ userId: 1 });
      await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

      const organizations = db.collection("organizations");
      await organizations.createIndex({ id: 1 }, { unique: true });
      await organizations.createIndex({ ownerId: 1 });
      await organizations.createIndex({ "members.email": 1 });
      await organizations.createIndex({ "members.userId": 1 });

      const scans = db.collection("scans");
      await scans.createIndex({ id: 1 }, { unique: true });
      await scans.createIndex({ userId: 1, createdAt: -1 });
      await scans.createIndex({ userId: 1, organizationId: 1, createdAt: -1 });
      await scans.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

      // Remove legacy unauthenticated/demo scan documents so user isolation is strict.
      await scans.deleteMany({
        $or: [{ id: LEGACY_DEMO_SCAN_ID }, { userId: { $exists: false } }],
      });
    })().catch((err) => {
      globalThis.__overcastMongoInitPromise = undefined;
      throw err;
    });
  }

  await globalThis.__overcastMongoInitPromise;
  return db;
}

export async function pingDb(): Promise<boolean> {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

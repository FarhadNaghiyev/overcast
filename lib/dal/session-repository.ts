import type { SessionDocument } from "../core/types";
import { ensureDbReady } from "./mongodb";

export async function insertSession(session: SessionDocument): Promise<void> {
  const db = await ensureDbReady();
  await db.collection<SessionDocument>("sessions").insertOne(session);
}

export async function findValidSessionByTokenHash(
  tokenHash: string
): Promise<SessionDocument | null> {
  const db = await ensureDbReady();
  const doc = await db.collection<SessionDocument>("sessions").findOne(
    {
      tokenHash,
      expiresAt: { $gt: new Date() },
    },
    { projection: { _id: 0 } }
  );
  return doc ?? null;
}

export async function updateSessionActiveOrg(
  tokenHash: string,
  activeOrganizationId: string | null
): Promise<void> {
  const db = await ensureDbReady();
  await db
    .collection<SessionDocument>("sessions")
    .updateOne({ tokenHash }, { $set: { activeOrganizationId } });
}

export async function deleteSessionByTokenHash(
  tokenHash: string
): Promise<void> {
  const db = await ensureDbReady();
  await db.collection<SessionDocument>("sessions").deleteOne({ tokenHash });
}

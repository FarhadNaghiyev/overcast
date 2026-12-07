import type { UserDocument } from "../core/types";
import { ensureDbReady } from "./mongodb";

export async function insertUser(user: UserDocument): Promise<void> {
  const db = await ensureDbReady();
  await db.collection<UserDocument>("users").insertOne(user);
}

export async function findUserByEmail(
  email: string
): Promise<UserDocument | null> {
  const db = await ensureDbReady();
  const normalized = email.trim().toLowerCase();
  const doc = await db
    .collection<UserDocument>("users")
    .findOne({ email: normalized }, { projection: { _id: 0 } });
  return doc ?? null;
}

export async function findUserById(id: string): Promise<UserDocument | null> {
  const db = await ensureDbReady();
  const doc = await db
    .collection<UserDocument>("users")
    .findOne({ id }, { projection: { _id: 0 } });
  return doc ?? null;
}

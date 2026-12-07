import type {
  OrganizationDocument,
  OrganizationMember,
} from "../core/types";
import { ensureDbReady } from "./mongodb";

export async function insertOrganization(
  org: OrganizationDocument
): Promise<void> {
  const db = await ensureDbReady();
  await db.collection<OrganizationDocument>("organizations").insertOne(org);
}

export async function findOrganizationById(
  id: string
): Promise<OrganizationDocument | null> {
  const db = await ensureDbReady();
  const doc = await db
    .collection<OrganizationDocument>("organizations")
    .findOne({ id }, { projection: { _id: 0 } });
  return doc ?? null;
}

export async function listOrganizationsForUser(
  userId: string,
  email: string
): Promise<OrganizationDocument[]> {
  const db = await ensureDbReady();
  const normalizedEmail = email.trim().toLowerCase();
  return db
    .collection<OrganizationDocument>("organizations")
    .find(
      {
        $or: [
          { "members.userId": userId },
          { "members.email": normalizedEmail },
        ],
      },
      { projection: { _id: 0 } }
    )
    .sort({ createdAt: 1 })
    .toArray();
}

export async function addOrganizationMember(
  orgId: string,
  member: OrganizationMember
): Promise<OrganizationDocument | null> {
  const db = await ensureDbReady();
  const normalizedEmail = member.email.trim().toLowerCase();
  const result = await db
    .collection<OrganizationDocument>("organizations")
    .findOneAndUpdate(
      {
        id: orgId,
        "members.email": { $ne: normalizedEmail },
      },
      {
        $push: {
          members: {
            ...member,
            email: normalizedEmail,
          },
        },
      },
      {
        returnDocument: "after",
        projection: { _id: 0 },
      }
    );
  return result ?? null;
}

export async function removeOrganizationMember(
  orgId: string,
  email: string
): Promise<OrganizationDocument | null> {
  const db = await ensureDbReady();
  const normalizedEmail = email.trim().toLowerCase();
  const result = await db
    .collection<OrganizationDocument>("organizations")
    .findOneAndUpdate(
      { id: orgId },
      {
        $pull: {
          members: {
            email: { $eq: normalizedEmail },
            role: { $ne: "owner" },
          },
        },
      },
      {
        returnDocument: "after",
        projection: { _id: 0 },
      }
    );
  return result ?? null;
}

export async function linkPendingMemberships(
  email: string,
  userId: string
): Promise<void> {
  const db = await ensureDbReady();
  const normalizedEmail = email.trim().toLowerCase();
  await db.collection<OrganizationDocument>("organizations").updateMany(
    {
      members: {
        $elemMatch: {
          email: normalizedEmail,
          userId: null,
        },
      },
    },
    {
      $set: {
        "members.$[elem].userId": userId,
      },
    },
    {
      arrayFilters: [{ "elem.email": normalizedEmail, "elem.userId": null }],
    }
  );
}

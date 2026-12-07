import {
  SCAN_TTL_MS,
  type CloudProvider,
  type ScanDocument,
  type ScanSummaryDto,
} from "../core/types";
import { roundCurrency } from "../core/types";
import { ensureDbReady } from "./mongodb";

interface ScanSummaryProjection {
  id: string;
  organizationId?: string;
  organizationName?: string;
  fileName: string;
  provider: CloudProvider;
  createdAt: Date | string;
  expiresAt?: Date | string;
  totalMonthlyCost: number;
  totalMonthlySavings: number;
  findingCount: number;
  aiSummary: string | null;
}

export async function purgeExpiredScans(): Promise<number> {
  const db = await ensureDbReady();
  const res = await db
    .collection<ScanDocument>("scans")
    .deleteMany({ expiresAt: { $lte: new Date() } });
  return res.deletedCount ?? 0;
}

export async function getScanByIdForUser(
  id: string,
  userId: string
): Promise<ScanDocument | null> {
  const db = await ensureDbReady();
  const doc = await db.collection<ScanDocument>("scans").findOne(
    {
      id,
      userId,
      expiresAt: { $gt: new Date() },
    },
    { projection: { _id: 0 } }
  );
  return doc ?? null;
}

export async function listUserScans(
  userId: string,
  options?: { organizationId?: string; limit?: number }
): Promise<ScanSummaryDto[]> {
  const db = await ensureDbReady();
  const limit = options?.limit ?? 100;
  const now = new Date();

  const match: Record<string, unknown> = {
    userId,
    expiresAt: { $gt: now },
  };
  if (options?.organizationId) {
    match.organizationId = options.organizationId;
  }

  const rows = await db
    .collection<ScanDocument>("scans")
    .aggregate<ScanSummaryProjection>([
      { $match: match },
      { $sort: { createdAt: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 0,
          id: 1,
          organizationId: 1,
          organizationName: 1,
          fileName: 1,
          provider: 1,
          createdAt: 1,
          expiresAt: 1,
          totalMonthlyCost: 1,
          totalMonthlySavings: 1,
          aiSummary: 1,
          findingCount: { $size: { $ifNull: ["$findings", []] } },
        },
      },
    ])
    .toArray();

  return rows.map((row) => {
    const createdDate =
      row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt);
    const expiresDate =
      row.expiresAt instanceof Date
        ? row.expiresAt
        : row.expiresAt
          ? new Date(row.expiresAt)
          : new Date(createdDate.getTime() + SCAN_TTL_MS);

    return {
      id: row.id,
      organizationId: row.organizationId ?? "",
      organizationName: row.organizationName ?? "Şəxsi təşkilat",
      fileName: row.fileName,
      provider: row.provider,
      createdAt: createdDate.toISOString(),
      expiresAt: expiresDate.toISOString(),
      totalMonthlyCost: roundCurrency(row.totalMonthlyCost),
      totalMonthlySavings: roundCurrency(row.totalMonthlySavings),
      findingCount: row.findingCount,
      aiSummary: row.aiSummary ?? null,
    };
  });
}

export async function insertScan(scan: ScanDocument): Promise<void> {
  const db = await ensureDbReady();
  await db.collection<ScanDocument>("scans").insertOne(scan);
}

export async function deleteScanByIdForUser(
  id: string,
  userId: string
): Promise<boolean> {
  const db = await ensureDbReady();
  const res = await db
    .collection<ScanDocument>("scans")
    .deleteOne({ id, userId });
  return (res.deletedCount ?? 0) > 0;
}

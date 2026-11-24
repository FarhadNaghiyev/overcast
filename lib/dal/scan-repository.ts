import type { ScanDocument, ScanSummaryDto } from "../core/types";
import { roundCurrency } from "../core/types";
import { ensureDbReady } from "./mongodb";

interface ScanSummaryProjection {
  id: string;
  fileName: string;
  provider: "azure" | "aws";
  createdAt: Date | string;
  totalMonthlyCost: number;
  totalMonthlySavings: number;
  findingCount: number;
  aiSummary: string | null;
}

export async function getScanById(id: string): Promise<ScanDocument | null> {
  const db = await ensureDbReady();
  const doc = await db
    .collection<ScanDocument>("scans")
    .findOne({ id }, { projection: { _id: 0 } });
  return doc ?? null;
}

export async function listRecentScans(limit = 100): Promise<ScanSummaryDto[]> {
  const db = await ensureDbReady();
  const rows = await db
    .collection<ScanDocument>("scans")
    .aggregate<ScanSummaryProjection>([
      { $sort: { createdAt: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 0,
          id: 1,
          fileName: 1,
          provider: 1,
          createdAt: 1,
          totalMonthlyCost: 1,
          totalMonthlySavings: 1,
          aiSummary: 1,
          findingCount: { $size: { $ifNull: ["$findings", []] } },
        },
      },
    ])
    .toArray();

  return rows.map((row) => ({
    id: row.id,
    fileName: row.fileName,
    provider: row.provider,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : new Date(row.createdAt).toISOString(),
    totalMonthlyCost: roundCurrency(row.totalMonthlyCost),
    totalMonthlySavings: roundCurrency(row.totalMonthlySavings),
    findingCount: row.findingCount,
    aiSummary: row.aiSummary ?? null,
  }));
}

export async function insertScan(scan: ScanDocument): Promise<void> {
  const db = await ensureDbReady();
  await db.collection<ScanDocument>("scans").insertOne(scan);
}

export async function scanExists(id: string): Promise<boolean> {
  const db = await ensureDbReady();
  const found = await db
    .collection<ScanDocument>("scans")
    .findOne({ id }, { projection: { _id: 1 } });
  return found !== null;
}

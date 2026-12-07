import "server-only";

import crypto from "node:crypto";
import {
  SCAN_TTL_MS,
  type FindingDto,
  type ScanDetailDto,
  type ScanDocument,
  type ScanSummaryDto,
} from "../core/types";
import { roundCurrency, toScanDetail } from "../core/types";
import {
  deleteScanByIdForUser,
  getScanByIdForUser,
  insertScan,
  listUserScans,
  purgeExpiredScans,
} from "../dal/scan-repository";
import { summarizeFindings } from "./ai-summary-service";
import { parseCostCsv } from "./cost-csv-parser";
import { getFindingsCache, type CacheStatus } from "./findings-cache";
import { evaluateWasteRules } from "./waste-rules";

export interface CreateScanInput {
  userId: string;
  organizationId: string;
  organizationName: string;
  fileName: string;
  csvText: string;
}

export async function createScan(
  input: CreateScanInput
): Promise<ScanDetailDto> {
  const { provider, records } = parseCostCsv(input.csvText);
  const findings = evaluateWasteRules(records);

  const totalMonthlyCost = roundCurrency(
    records.reduce((sum, r) => sum + r.monthlyCost, 0)
  );
  const totalMonthlySavings = roundCurrency(
    findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)
  );

  const aiSummary = await summarizeFindings(findings, totalMonthlySavings);

  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SCAN_TTL_MS);

  const scan: ScanDocument = {
    id: crypto.randomUUID(),
    userId: input.userId,
    organizationId: input.organizationId,
    organizationName: input.organizationName,
    fileName: input.fileName,
    provider,
    createdAt,
    expiresAt,
    totalMonthlyCost,
    totalMonthlySavings,
    aiSummary,
    findings,
  };

  await purgeExpiredScans().catch(() => 0);
  await insertScan(scan);
  return toScanDetail(scan);
}

export async function listScansForUser(
  userId: string,
  options?: { organizationId?: string; limit?: number }
): Promise<ScanSummaryDto[]> {
  await purgeExpiredScans().catch(() => 0);
  return listUserScans(userId, options);
}

export async function getScanForUser(
  id: string,
  userId: string
): Promise<ScanDetailDto | null> {
  const doc = await getScanByIdForUser(id, userId);
  return doc ? toScanDetail(doc) : null;
}

export async function getFindingsCachedForUser(
  id: string,
  userId: string
): Promise<{
  findings: FindingDto[] | null;
  cacheStatus: CacheStatus;
}> {
  const cache = getFindingsCache();
  const { value, cacheStatus } = await cache.getOrCreate(
    `findings:${userId}:${id}`,
    async () => {
      const doc = await getScanByIdForUser(id, userId);
      return doc ? doc.findings : null;
    }
  );
  return { findings: value, cacheStatus };
}

/**
 * Intentionally bypasses the in-memory cache and returns findings sorted
 * by estimatedMonthlySavings descending.
 */
export async function getOptimizedScanForUser(
  id: string,
  userId: string
): Promise<ScanDetailDto | null> {
  const doc = await getScanByIdForUser(id, userId);
  if (!doc) return null;

  const sortedFindings = [...doc.findings].sort(
    (a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings
  );
  return toScanDetail(doc, sortedFindings);
}

export async function deleteScanForUser(
  id: string,
  userId: string
): Promise<boolean> {
  getFindingsCache().invalidate(`findings:${userId}:${id}`);
  return deleteScanByIdForUser(id, userId);
}

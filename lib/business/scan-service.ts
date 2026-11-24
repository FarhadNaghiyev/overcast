import crypto from "node:crypto";
import type {
  FindingDto,
  ScanDetailDto,
  ScanDocument,
  ScanSummaryDto,
} from "../core/types";
import { roundCurrency, toScanDetail } from "../core/types";
import {
  getScanById,
  insertScan,
  listRecentScans,
} from "../dal/scan-repository";
import { summarizeFindings } from "./ai-summary-service";
import { parseCostCsv } from "./cost-csv-parser";
import { getFindingsCache, type CacheStatus } from "./findings-cache";
import { evaluateWasteRules } from "./waste-rules";

export async function createScan(
  fileName: string,
  csvText: string
): Promise<ScanDetailDto> {
  const { provider, records } = parseCostCsv(csvText);
  const findings = evaluateWasteRules(records);

  const totalMonthlyCost = roundCurrency(
    records.reduce((sum, r) => sum + r.monthlyCost, 0)
  );
  const totalMonthlySavings = roundCurrency(
    findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)
  );

  const aiSummary = await summarizeFindings(findings, totalMonthlySavings);

  const scan: ScanDocument = {
    id: crypto.randomUUID(),
    fileName,
    provider,
    createdAt: new Date(),
    totalMonthlyCost,
    totalMonthlySavings,
    aiSummary,
    findings,
  };

  await insertScan(scan);
  return toScanDetail(scan);
}

export async function listScans(): Promise<ScanSummaryDto[]> {
  return listRecentScans(100);
}

export async function getScan(id: string): Promise<ScanDetailDto | null> {
  const doc = await getScanById(id);
  return doc ? toScanDetail(doc) : null;
}

export async function getFindingsCached(id: string): Promise<{
  findings: FindingDto[] | null;
  cacheStatus: CacheStatus;
}> {
  const cache = getFindingsCache();
  const { value, cacheStatus } = await cache.getOrCreate(
    `findings:${id}`,
    async () => {
      const doc = await getScanById(id);
      return doc ? doc.findings : null;
    }
  );
  return { findings: value, cacheStatus };
}

/**
 * Intentionally bypasses the in-memory cache and returns findings sorted
 * by estimatedMonthlySavings descending.
 */
export async function getOptimizedScan(
  id: string
): Promise<ScanDetailDto | null> {
  const doc = await getScanById(id);
  if (!doc) return null;

  const sortedFindings = [...doc.findings].sort(
    (a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings
  );
  return toScanDetail(doc, sortedFindings);
}

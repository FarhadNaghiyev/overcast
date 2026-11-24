export type FindingCategory =
  | "UnattachedDisk"
  | "IdlePublicIp"
  | "OversizedVm";

export type CloudProvider = "azure" | "aws";

export interface FindingDto {
  id: string;
  resourceId: string;
  resourceName: string;
  resourceType: string;
  category: FindingCategory;
  reason: string;
  recommendation: string;
  monthlyCost: number;
  estimatedMonthlySavings: number;
}

export interface ScanSummaryDto {
  id: string;
  fileName: string;
  provider: CloudProvider;
  createdAt: string;
  totalMonthlyCost: number;
  totalMonthlySavings: number;
  findingCount: number;
  aiSummary: string | null;
}

export interface ScanDetailDto {
  scan: ScanSummaryDto;
  findings: FindingDto[];
}

/** Normalized representation of a single aggregated CSV resource record (Azure & AWS). */
export interface CostRecord {
  resourceId: string;
  resourceName: string;
  resourceType: string;
  skuOrSize: string | null;
  attachedTo: string | null;
  monthlyCost: number;
  avgCpuPercent: number | null;
}

export interface ScanDocument {
  id: string;
  fileName: string;
  provider: CloudProvider;
  createdAt: Date;
  totalMonthlyCost: number;
  totalMonthlySavings: number;
  aiSummary: string | null;
  findings: FindingDto[];
}

export interface WasteRule {
  /** Returns a FindingDto when the rule triggers, or null otherwise. */
  evaluate(record: CostRecord): FindingDto | null;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toScanSummary(doc: ScanDocument): ScanSummaryDto {
  return {
    id: doc.id,
    fileName: doc.fileName,
    provider: doc.provider,
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : new Date(doc.createdAt).toISOString(),
    totalMonthlyCost: roundCurrency(doc.totalMonthlyCost),
    totalMonthlySavings: roundCurrency(doc.totalMonthlySavings),
    findingCount: doc.findings.length,
    aiSummary: doc.aiSummary ?? null,
  };
}

export function toScanDetail(
  doc: ScanDocument,
  findingsOverride?: FindingDto[]
): ScanDetailDto {
  return {
    scan: toScanSummary(doc),
    findings: findingsOverride ?? doc.findings,
  };
}

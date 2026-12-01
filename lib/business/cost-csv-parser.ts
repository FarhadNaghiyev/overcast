import { parse } from "csv-parse/sync";
import type { CloudProvider, CostRecord } from "../core/types";
import { roundCurrency } from "../core/types";

const ID_COLS = ["ResourceId", "lineItem/ResourceId", "resource_id"];
const NAME_COLS = ["ResourceName", "resource_name"];
const TYPE_COLS = [
  "ResourceType",
  "MeterCategory",
  "lineItem/ProductCode",
  "ServiceName",
  "resource_type",
];
const COST_COLS = [
  "CostInBillingCurrency",
  "Cost",
  "PreTaxCost",
  "lineItem/UnblendedCost",
  "cost",
];
const SKU_COLS = [
  "MeterSubCategory",
  "InstanceType",
  "product/instanceType",
  "Sku",
  "size",
];
const ATTACH_COLS = ["ManagedBy", "AttachedTo", "AttachedResource", "attached_to"];
const CPU_COLS = ["AvgCpu", "AvgCpuPercent", "avg_cpu"];

function resolveColumnIndices(
  normalizedHeaders: string[],
  candidates: string[]
): number[] {
  const indices: number[] = [];
  for (const cand of candidates) {
    const index = normalizedHeaders.indexOf(cand.toLowerCase());
    if (index !== -1) {
      indices.push(index);
    }
  }
  return indices;
}

function getFieldByIndices(row: string[], indices: number[]): string | null {
  for (let i = 0; i < indices.length; i++) {
    const value = row[indices[i]];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

function parseNumber(raw: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/**
 * Parses Azure Cost Management and AWS CUR CSV exports with flexible column headers.
 * Mirrors OvercastBackend CostCsvParser behavior 1:1.
 */
export function parseCostCsv(csvText: string): {
  provider: CloudProvider;
  records: CostRecord[];
} {
  if (!csvText.trim()) {
    return { provider: "azure", records: [] };
  }

  let rows: string[][];
  try {
    rows = parse(csvText, {
      columns: false,
      relax_column_count: true,
      relax_quotes: true,
      skip_empty_lines: true,
      bom: true,
    }) as string[][];
  } catch {
    return { provider: "azure", records: [] };
  }

  if (rows.length === 0) {
    return { provider: "azure", records: [] };
  }

  const normalizedHeaders = rows[0].map((h) => String(h ?? "").trim().toLowerCase());
  const provider: CloudProvider = normalizedHeaders.some((h) =>
    h.startsWith("lineitem/")
  )
    ? "aws"
    : "azure";

  const idIdx = resolveColumnIndices(normalizedHeaders, ID_COLS);
  const nameIdx = resolveColumnIndices(normalizedHeaders, NAME_COLS);
  const typeIdx = resolveColumnIndices(normalizedHeaders, TYPE_COLS);
  const costIdx = resolveColumnIndices(normalizedHeaders, COST_COLS);
  const skuIdx = resolveColumnIndices(normalizedHeaders, SKU_COLS);
  const attachIdx = resolveColumnIndices(normalizedHeaders, ATTACH_COLS);
  const cpuIdx = resolveColumnIndices(normalizedHeaders, CPU_COLS);

  const byResourceId = new Map<string, CostRecord>();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const id = getFieldByIndices(row, idIdx);
    if (!id) continue;

    const cost = parseNumber(getFieldByIndices(row, costIdx)) ?? 0;
    const cpu = parseNumber(getFieldByIndices(row, cpuIdx));

    const existing = byResourceId.get(id);
    if (existing) {
      existing.monthlyCost = roundCurrency(existing.monthlyCost + cost);
      continue;
    }

    const rawName = getFieldByIndices(row, nameIdx);
    const fallbackName = id.split("/").pop() || id;

    byResourceId.set(id, {
      resourceId: id,
      resourceName: rawName ?? fallbackName,
      resourceType: getFieldByIndices(row, typeIdx) ?? "",
      skuOrSize: getFieldByIndices(row, skuIdx),
      attachedTo: getFieldByIndices(row, attachIdx),
      monthlyCost: roundCurrency(cost),
      avgCpuPercent: cpu,
    });
  }

  return {
    provider,
    records: Array.from(byResourceId.values()),
  };
}

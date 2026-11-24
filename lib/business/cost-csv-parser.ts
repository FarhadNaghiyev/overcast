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

function getField(
  row: string[],
  normalizedHeaders: string[],
  candidates: string[]
): string | null {
  for (const cand of candidates) {
    const target = cand.toLowerCase();
    const index = normalizedHeaders.indexOf(target);
    if (index !== -1) {
      const value = row[index];
      if (typeof value === "string" && value.trim().length > 0) {
        return value.trim();
      }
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

  const byResourceId = new Map<string, CostRecord>();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const id = getField(row, normalizedHeaders, ID_COLS);
    if (!id) continue;

    const cost = parseNumber(getField(row, normalizedHeaders, COST_COLS)) ?? 0;
    const cpu = parseNumber(getField(row, normalizedHeaders, CPU_COLS));

    const existing = byResourceId.get(id);
    if (existing) {
      existing.monthlyCost = roundCurrency(existing.monthlyCost + cost);
      continue;
    }

    const rawName = getField(row, normalizedHeaders, NAME_COLS);
    const fallbackName = id.split("/").pop() || id;

    byResourceId.set(id, {
      resourceId: id,
      resourceName: rawName ?? fallbackName,
      resourceType: getField(row, normalizedHeaders, TYPE_COLS) ?? "",
      skuOrSize: getField(row, normalizedHeaders, SKU_COLS),
      attachedTo: getField(row, normalizedHeaders, ATTACH_COLS),
      monthlyCost: roundCurrency(cost),
      avgCpuPercent: cpu,
    });
  }

  return {
    provider,
    records: Array.from(byResourceId.values()),
  };
}

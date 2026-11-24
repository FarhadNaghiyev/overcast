import crypto from "node:crypto";
import type { CostRecord, FindingDto, WasteRule } from "../core/types";
import { roundCurrency } from "../core/types";

const CPU_THRESHOLD = 20.0;
const OVERSIZED_SAVINGS_RATIO = 0.5;

function formatCpu(cpu: number): string {
  const rounded = Math.round(cpu * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export const unattachedDiskRule: WasteRule = {
  evaluate(r: CostRecord): FindingDto | null {
    const type = r.resourceType.toLowerCase();
    const isDisk = type.includes("disk") || type.includes("volume");
    if (!isDisk || (r.attachedTo && r.attachedTo.trim().length > 0)) {
      return null;
    }

    const cost = roundCurrency(r.monthlyCost);
    return {
      id: crypto.randomUUID(),
      resourceId: r.resourceId,
      resourceName: r.resourceName,
      resourceType: r.resourceType,
      category: "UnattachedDisk",
      reason: "Disk heç bir VM-ə qoşulmayıb, amma ödəniş davam edir.",
      recommendation: "Snapshot götürüb diski silin.",
      monthlyCost: cost,
      estimatedMonthlySavings: cost,
    };
  },
};

export const idlePublicIpRule: WasteRule = {
  evaluate(r: CostRecord): FindingDto | null {
    const type = r.resourceType.toLowerCase();
    const isIp =
      type.includes("public ip") ||
      type.includes("publicip") ||
      type.includes("elastic ip");
    if (!isIp || (r.attachedTo && r.attachedTo.trim().length > 0)) {
      return null;
    }

    const cost = roundCurrency(r.monthlyCost);
    return {
      id: crypto.randomUUID(),
      resourceId: r.resourceId,
      resourceName: r.resourceName,
      resourceType: r.resourceType,
      category: "IdlePublicIp",
      reason: "Public IP heç bir resursa bağlı deyil.",
      recommendation: "İstifadə olunmayan IP-ni azad edin.",
      monthlyCost: cost,
      estimatedMonthlySavings: cost,
    };
  },
};

export const oversizedVmRule: WasteRule = {
  evaluate(r: CostRecord): FindingDto | null {
    const type = r.resourceType.toLowerCase();
    const isVm =
      type.includes("virtual machine") ||
      type.includes("ec2") ||
      type === "vm";
    if (!isVm || r.avgCpuPercent === null || r.avgCpuPercent >= CPU_THRESHOLD) {
      return null;
    }

    const cost = roundCurrency(r.monthlyCost);
    return {
      id: crypto.randomUUID(),
      resourceId: r.resourceId,
      resourceName: r.resourceName,
      resourceType: r.resourceType,
      category: "OversizedVm",
      reason: `Orta CPU istifadəsi cəmi ${formatCpu(r.avgCpuPercent)}% (ölçü: ${r.skuOrSize ?? "?"}).`,
      recommendation: "Bir kiçik ölçüyə (SKU) keçin.",
      monthlyCost: cost,
      estimatedMonthlySavings: roundCurrency(cost * OVERSIZED_SAVINGS_RATIO),
    };
  },
};

export const DEFAULT_WASTE_RULES: readonly WasteRule[] = [
  unattachedDiskRule,
  idlePublicIpRule,
  oversizedVmRule,
];

/**
 * Evaluates all rules in order (first match wins per resource) and sorts
 * resulting findings by estimatedMonthlySavings descending.
 */
export function evaluateWasteRules(
  records: CostRecord[],
  rules: readonly WasteRule[] = DEFAULT_WASTE_RULES
): FindingDto[] {
  const findings: FindingDto[] = [];

  for (const record of records) {
    for (const rule of rules) {
      const finding = rule.evaluate(record);
      if (finding) {
        findings.push(finding);
        break;
      }
    }
  }

  findings.sort((a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings);
  return findings;
}

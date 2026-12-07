import type { CloudProvider, FindingCategory } from "@/lib/core/types";

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPercent(part: number, total: number): string {
  if (!total || total <= 0) return "0%";
  const pct = (part / total) * 100;
  return `${pct.toFixed(1)}%`;
}

export function formatDateTimeAz(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    new Intl.DateTimeFormat("az-AZ", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(d) + " UTC"
  );
}

export function formatRemainingTtlAz(
  expiresAtIso: string,
  nowMs = Date.now()
): string {
  const expiresMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(expiresMs)) return "24 saat";
  const diffMs = expiresMs - nowMs;
  if (diffMs <= 0) return "Müddəti bitib";

  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes} dəq qalıb`;
  }
  if (minutes === 0) {
    return `${hours} saat qalıb`;
  }
  return `${hours} saat ${minutes} dəq qalıb`;
}

export const CATEGORY_LABELS: Record<FindingCategory, string> = {
  UnattachedDisk: "Qoşulmamış disk",
  IdlePublicIp: "Boş Public IP",
  OversizedVm: "Böyük VM",
};

export const PROVIDER_LABELS: Record<CloudProvider, string> = {
  azure: "Microsoft Azure",
  aws: "Amazon AWS",
};

import Link from "next/link";
import {
  ArrowRight,
  Cloud,
  FileSpreadsheet,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import type { ScanSummaryDto } from "@/lib/core/types";
import { DEMO_SCAN_ID } from "@/lib/dal/demo-seeder";
import {
  formatDateTimeAz,
  formatPercent,
  formatUsd,
  PROVIDER_LABELS,
} from "@/lib/ui/format";

interface ScanHistoryListProps {
  scans: ScanSummaryDto[];
}

export function ScanHistoryList({ scans }: ScanHistoryListProps) {
  if (scans.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <FileSpreadsheet
          className="w-8 h-8 mx-auto text-[var(--muted)] mb-3"
          aria-hidden="true"
        />
        <p className="font-medium text-sm">Hələ heç bir skan tapılmadı</p>
        <p className="text-xs text-[var(--muted)] mt-1">
          Yuxarıdakı form vasitəsilə ilk Azure və ya AWS CSV faylınızı yükləyin.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {scans.map((scan) => {
        const href =
          scan.id === DEMO_SCAN_ID ? "/scans/demo" : `/scans/${scan.id}`;
        const savingsRatio =
          scan.totalMonthlyCost > 0
            ? Math.min(100, (scan.totalMonthlySavings / scan.totalMonthlyCost) * 100)
            : 0;

        return (
          <Link
            key={scan.id}
            href={href}
            className="group block rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 hover:border-[var(--accent)] transition-colors"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      scan.provider === "aws"
                        ? "bg-amber-500/15 text-[var(--warning)]"
                        : "bg-sky-500/15 text-[var(--accent)]"
                    }`}
                  >
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    {PROVIDER_LABELS[scan.provider]}
                  </span>

                  {scan.id === DEMO_SCAN_ID && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--surface-subtle)] text-[var(--foreground)] border border-[var(--border)]">
                      Demo
                    </span>
                  )}

                  {scan.aiSummary && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-[var(--savings)]">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      AI Xülasə
                    </span>
                  )}
                </div>

                <h3 className="font-semibold text-base truncate group-hover:text-[var(--accent)] transition-colors">
                  {scan.fileName}
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                  <time dateTime={scan.createdAt} suppressHydrationWarning>
                    {formatDateTimeAz(scan.createdAt)}
                  </time>
                  <span>{scan.findingCount} tapıntı</span>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-6 shrink-0">
                <div className="text-start md:text-end">
                  <div className="text-xs text-[var(--muted)]">Aylıq xərc</div>
                  <div className="font-mono font-semibold text-sm">
                    {formatUsd(scan.totalMonthlyCost)}
                  </div>
                </div>

                <div className="text-start md:text-end min-w-32">
                  <div className="inline-flex items-center gap-1 text-xs text-[var(--savings)] font-medium">
                    <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                    Qənaət ({formatPercent(scan.totalMonthlySavings, scan.totalMonthlyCost)})
                  </div>
                  <div className="font-mono font-bold text-base text-[var(--savings)]">
                    {formatUsd(scan.totalMonthlySavings)}
                  </div>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--savings)]"
                      style={{ width: `${savingsRatio}%` }}
                    />
                  </div>
                </div>

                <ArrowRight
                  className="w-5 h-5 text-[var(--muted)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all"
                  aria-hidden="true"
                />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

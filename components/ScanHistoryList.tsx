import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Clock,
  Cloud,
  FileSpreadsheet,
  Sparkles,
  Trash2,
  TrendingDown,
} from "lucide-react";
import type { ScanSummaryDto } from "@/lib/core/types";
import {
  formatDateTimeAz,
  formatPercent,
  formatRemainingTtlAz,
  formatUsd,
  PROVIDER_LABELS,
} from "@/lib/ui/format";

interface ScanHistoryListProps {
  scans: ScanSummaryDto[];
  onDelete?: (id: string) => void;
  deletingId?: string | null;
}

export function ScanHistoryList({
  scans,
  onDelete,
  deletingId,
}: ScanHistoryListProps) {
  if (scans.length === 0) {
    return (
      <div className="bento-card rounded-3xl p-10 text-center space-y-2.5">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)] mx-auto">
          <FileSpreadsheet className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="font-display font-bold text-base text-[var(--foreground)]">
          Hələ heç bir skan tapılmadı
        </p>
        <p className="text-xs sm:text-sm text-[var(--muted)] max-w-md mx-auto">
          Yuxarıdakı CSV Skan Studiyası vasitəsilə ilk Azure və ya AWS hesab-fakturanızı analiz edin.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {scans.map((scan) => {
        const href = `/scans/${scan.id}`;
        const savingsRatio =
          scan.totalMonthlyCost > 0
            ? Math.min(100, (scan.totalMonthlySavings / scan.totalMonthlyCost) * 100)
            : 0;
        const isDeleting = deletingId === scan.id;
        const isAws = scan.provider === "aws";

        return (
          <div
            key={scan.id}
            className="group bento-card bento-card-interactive rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <Link
              href={href}
              className="min-w-0 flex-1 flex items-start gap-3.5"
            >
              <span
                aria-hidden="true"
                className={`hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-2xl border shrink-0 mt-0.5 ${
                  isAws
                    ? "bg-amber-50 border-amber-200/80 text-[var(--warning)]"
                    : "bg-[var(--secondary-soft)] border-sky-200/80 text-[var(--secondary)]"
                }`}
              >
                <Cloud className="w-5 h-5" />
              </span>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                      isAws
                        ? "bg-amber-50 text-[var(--warning)] border-amber-200/80"
                        : "bg-[var(--secondary-soft)] text-[var(--secondary)] border-sky-200/80"
                    }`}
                  >
                    {PROVIDER_LABELS[scan.provider]}
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--surface-subtle)] text-[var(--foreground)] border border-[var(--border)]">
                    <Building2
                      className="w-3 h-3 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                    {scan.organizationName}
                  </span>

                  {scan.aiSummary && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--accent-soft)] text-[var(--savings)] border border-emerald-200/80">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      AI Xülasə
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--surface-subtle)] text-[var(--muted)]">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {formatRemainingTtlAz(scan.expiresAt)}
                  </span>
                </div>

                <h3 className="font-display font-bold text-base truncate text-[var(--foreground)] group-hover:text-[var(--accent)] transition-colors">
                  {scan.fileName}
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                  <time dateTime={scan.createdAt} suppressHydrationWarning>
                    {formatDateTimeAz(scan.createdAt)}
                  </time>
                  <span className="font-medium text-[var(--foreground)]/75">
                    {scan.findingCount} tapıntı
                  </span>
                </div>
              </div>
            </Link>

            <div className="flex items-center justify-between md:justify-end gap-5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--border)]">
              <Link href={href} className="text-start md:text-end">
                <div className="text-[11px] font-medium text-[var(--muted)]">
                  Aylıq xərc
                </div>
                <div className="font-mono tabular-nums-mono font-semibold text-sm text-[var(--foreground)]">
                  {formatUsd(scan.totalMonthlyCost)}
                </div>
              </Link>

              <Link href={href} className="text-start md:text-end min-w-36">
                <div className="inline-flex items-center gap-1 text-[11px] text-[var(--savings)] font-semibold">
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  Qənaət (
                  {formatPercent(scan.totalMonthlySavings, scan.totalMonthlyCost)}
                  )
                </div>
                <div className="font-display font-mono tabular-nums-mono font-extrabold text-base text-[var(--savings)]">
                  {formatUsd(scan.totalMonthlySavings)}
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#059669] via-[#10b981] to-[#38bdf8]"
                    style={{ width: `${savingsRatio}%` }}
                  />
                </div>
              </Link>

              <div className="flex items-center gap-2">
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(scan.id)}
                    disabled={isDeleting}
                    aria-label={`${scan.fileName} skanını sil`}
                    className="p-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--danger)] hover:border-[var(--danger)]/60 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <Link
                  href={href}
                  aria-label={`${scan.fileName} hesabatını aç`}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 text-[var(--muted)] group-hover:border-emerald-300 group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all"
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

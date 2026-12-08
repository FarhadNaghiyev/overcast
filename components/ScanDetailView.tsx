"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Clock,
  Cloud,
  Cpu,
  Download,
  Globe,
  HardDrive,
  History,
  Loader2,
  Sparkles,
  Trash2,
  TrendingDown,
  Wallet,
  Zap,
} from "lucide-react";
import type { FindingCategory, ScanDetailDto } from "@/lib/core/types";
import {
  CATEGORY_LABELS,
  formatDateTimeAz,
  formatPercent,
  formatRemainingTtlAz,
  formatUsd,
  PROVIDER_LABELS,
} from "@/lib/ui/format";
import { FindingsTable } from "./FindingsTable";
import { SavingsRing } from "./ui/SavingsRing";
import { TiltCard } from "./ui/TiltCard";

interface ScanDetailViewProps {
  initialData: ScanDetailDto;
}

export function ScanDetailView({ initialData }: ScanDetailViewProps) {
  const router = useRouter();
  const { scan, findings } = initialData;
  const [deleting, setDeleting] = useState(false);

  function handleDownloadReport() {
    const json = JSON.stringify(initialData, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const baseName = scan.fileName.replace(/\.csv$/i, "") || "overcast-scan";
    const link = document.createElement("a");
    link.href = url;
    link.download = `${baseName}-hesabat.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/scans/${scan.id}`, { method: "DELETE" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) {
        router.push("/history");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  const breakdown = useMemo(() => {
    const totals: Record<
      FindingCategory,
      { count: number; savings: number; cost: number }
    > = {
      UnattachedDisk: { count: 0, savings: 0, cost: 0 },
      IdlePublicIp: { count: 0, savings: 0, cost: 0 },
      OversizedVm: { count: 0, savings: 0, cost: 0 },
    };

    for (const f of findings) {
      totals[f.category].count += 1;
      totals[f.category].savings += f.estimatedMonthlySavings;
      totals[f.category].cost += f.monthlyCost;
    }
    return totals;
  }, [findings]);

  const annualSavings = scan.totalMonthlySavings * 12;
  const savingsPct =
    scan.totalMonthlyCost > 0
      ? (scan.totalMonthlySavings / scan.totalMonthlyCost) * 100
      : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bento-card rounded-3xl overflow-hidden">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
        />
        <div className="p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[var(--muted)]">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                İdarə panelinə qayıt
              </Link>
              <Link
                href="/history"
                className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)]"
              >
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                Skan tarixçəsi
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight break-all">
                {scan.fileName}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${
                  scan.provider === "aws"
                    ? "bg-amber-50 text-[var(--warning)] border-amber-200/80"
                    : "bg-[var(--secondary-soft)] text-[var(--secondary)] border-sky-200/80"
                }`}
              >
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                {PROVIDER_LABELS[scan.provider]}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--surface-subtle)] border border-[var(--border)]">
                <Building2 className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                {scan.organizationName}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--accent-soft)] border border-emerald-200/80 text-[var(--accent)]">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {formatRemainingTtlAz(scan.expiresAt)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
              <span>
                Tarix:{" "}
                <time dateTime={scan.createdAt} suppressHydrationWarning>
                  {formatDateTimeAz(scan.createdAt)}
                </time>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Hesabatı yüklə (.json)
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--danger)] hover:border-[var(--danger)] hover:bg-rose-50/50 cursor-pointer transition-colors disabled:opacity-60"
            >
              {deleting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Hesabatı sil
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Aylıq ümumi xərc</span>
            <Wallet className="w-4 h-4 text-[var(--secondary)]" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono">
            {formatUsd(scan.totalMonthlyCost)}
          </div>
          <p className="text-xs text-[var(--muted)]">
            Bütün oxunmuş resurslar üzrə
          </p>
        </div>

        <TiltCard className="bento-hero-emerald rounded-2xl p-5">
          <div className="h-full flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--savings)]">
              <span>Təxmini aylıq qənaət</span>
              <TrendingDown className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono text-[var(--savings)]">
              {formatUsd(scan.totalMonthlySavings)}
            </div>
            <p className="text-xs text-[var(--muted)]">
              İllik proqnoz:{" "}
              <span className="font-mono tabular-nums-mono font-semibold text-[var(--foreground)]">
                {formatUsd(annualSavings)}
              </span>
            </p>
          </div>
        </TiltCard>

        <div className="bento-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Qənaət potensialı</span>
            <Zap className="w-4 h-4 text-[var(--warning)]" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono">
            {formatPercent(scan.totalMonthlySavings, scan.totalMonthlyCost)}
          </div>
          <p className="text-xs text-[var(--muted)]">
            Ümumi aylıq hesab-fakturanın payı
          </p>
        </div>

        <div className="bento-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Tapılan israf sayı</span>
            <AlertTriangle
              className="w-4 h-4 text-[var(--danger)]"
              aria-hidden="true"
            />
          </div>
          <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono">
            {findings.length}
          </div>
          <p className="text-xs text-[var(--muted)]">
            3 FinOps qaydası üzrə aşkarlanıb
          </p>
        </div>
      </div>

      {/* AI Executive Summary + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 bento-card rounded-2xl overflow-hidden flex flex-col bg-gradient-to-br from-white via-emerald-50/30 to-sky-50/30">
          <div
            aria-hidden="true"
            className="h-0.5 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
          />
          <div className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <h2 className="font-display font-bold">AI FinOps Xülasəsi</h2>
            </div>
            {scan.aiSummary ? (
              <p className="text-sm leading-relaxed text-[var(--foreground)]">
                {scan.aiSummary}
              </p>
            ) : (
              <p className="text-sm text-[var(--muted)]">
                {findings.length === 0
                  ? "Bu skanda israfçı resurs tapılmadığı üçün AI xülasəsi tələb olunmadı."
                  : "Bu skan üçün AI xülasəsi hazırda mövcud deyil."}
              </p>
            )}
          </div>
        </section>

        <section className="bento-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold">Kateqoriya üzrə qənaət</h2>
            <SavingsRing
              percent={savingsPct}
              size={74}
              strokeWidth={7}
              label="Pay"
            />
          </div>
          <div className="space-y-3">
            {(
              [
                {
                  key: "OversizedVm" as const,
                  icon: Cpu,
                  barClass: "bg-rose-500",
                },
                {
                  key: "UnattachedDisk" as const,
                  icon: HardDrive,
                  barClass: "bg-amber-500",
                },
                {
                  key: "IdlePublicIp" as const,
                  icon: Globe,
                  barClass: "bg-sky-500",
                },
              ] as const
            ).map(({ key, icon: Icon, barClass }) => {
              const stat = breakdown[key];
              const pct =
                scan.totalMonthlySavings > 0
                  ? (stat.savings / scan.totalMonthlySavings) * 100
                  : 0;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Icon className="w-3.5 h-3.5 text-[var(--muted)]" aria-hidden="true" />
                      {CATEGORY_LABELS[key]} ({stat.count})
                    </span>
                    <span className="font-mono font-semibold">
                      {formatUsd(stat.savings)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Findings Table */}
      <FindingsTable findings={findings} />
    </div>
  );
}

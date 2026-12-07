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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--muted)]">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)]"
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
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight break-all">
              {scan.fileName}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                scan.provider === "aws"
                  ? "bg-amber-500/15 text-[var(--warning)]"
                  : "bg-sky-500/15 text-[var(--accent)]"
              }`}
            >
              <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
              {PROVIDER_LABELS[scan.provider]}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--surface-subtle)] border border-[var(--border)]">
              <Building2 className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              {scan.organizationName}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--muted)]">
              <Clock className="w-3.5 h-3.5 text-[var(--warning)]" aria-hidden="true" />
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
            <span className="font-mono">ID: {scan.id}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium hover:border-[var(--accent)] cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Hesabatı yüklə (.json)
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--danger)] hover:border-[var(--danger)] cursor-pointer transition-colors disabled:opacity-60"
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Aylıq ümumi xərc</span>
            <Wallet className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold font-mono">
            {formatUsd(scan.totalMonthlyCost)}
          </div>
          <p className="text-xs text-[var(--muted)]">
            Bütün oxunmuş resurslar üzrə
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--savings)]/40 bg-[var(--surface)] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--savings)]">
            <span>Təxmini aylıq qənaət</span>
            <TrendingDown className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold font-mono text-[var(--savings)]">
            {formatUsd(scan.totalMonthlySavings)}
          </div>
          <p className="text-xs text-[var(--muted)]">
            İllik proqnoz:{" "}
            <span className="font-mono font-semibold text-[var(--foreground)]">
              {formatUsd(annualSavings)}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Qənaət potensialı</span>
            <Zap className="w-4 h-4 text-[var(--warning)]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold font-mono">
            {formatPercent(scan.totalMonthlySavings, scan.totalMonthlyCost)}
          </div>
          <p className="text-xs text-[var(--muted)]">
            Ümumi aylıq hesab-fakturanın payı
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Tapılan israf sayı</span>
            <AlertTriangle
              className="w-4 h-4 text-[var(--danger)]"
              aria-hidden="true"
            />
          </div>
          <div className="text-2xl font-bold font-mono">{findings.length}</div>
          <p className="text-xs text-[var(--muted)]">
            3 FinOps qaydası üzrə aşkarlanıb
          </p>
        </div>
      </div>

      {/* AI Executive Summary + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles
              className="w-4 h-4 text-[var(--accent)]"
              aria-hidden="true"
            />
            <h2>AI FinOps Xülasəsi</h2>
          </div>
          {scan.aiSummary ? (
            <p className="text-sm leading-relaxed text-[var(--foreground)]">
              {scan.aiSummary}
            </p>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              {findings.length === 0
                ? "Bu skanda israfçı resurs tapılmadığı üçün AI xülasəsi tələb olunmadı."
                : "Bu skan üçün AI xülasəsi yaradılmayıb. AI_API_KEY konfiqurasiyasını yoxlayın."}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="text-sm font-semibold">Kateqoriya üzrə qənaət</h2>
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

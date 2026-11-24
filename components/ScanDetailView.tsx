"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Cloud,
  Cpu,
  ExternalLink,
  Globe,
  HardDrive,
  RefreshCw,
  Sparkles,
  TrendingDown,
  Wallet,
  Zap,
} from "lucide-react";
import type {
  FindingCategory,
  FindingDto,
  ScanDetailDto,
} from "@/lib/core/types";
import {
  CATEGORY_LABELS,
  formatDateTimeAz,
  formatPercent,
  formatUsd,
  PROVIDER_LABELS,
} from "@/lib/ui/format";
import { FindingsTable } from "./FindingsTable";

type EndpointMode = "optimized" | "findings";

interface ScanDetailViewProps {
  initialData: ScanDetailDto;
  isDemo?: boolean;
}

export function ScanDetailView({ initialData, isDemo = false }: ScanDetailViewProps) {
  const [scan] = useState(initialData.scan);
  const [findings, setFindings] = useState<FindingDto[]>(initialData.findings);
  const [mode, setMode] = useState<EndpointMode>("optimized");
  const [cacheHeader, setCacheHeader] = useState<string>("BYPASS");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const apiBase = isDemo ? "/api/scans/demo" : `/api/scans/${scan.id}`;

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

  async function loadEndpoint(targetMode: EndpointMode) {
    setIsRefreshing(true);
    setMode(targetMode);
    const url =
      targetMode === "optimized" ? `${apiBase}/optimized` : `${apiBase}/findings`;
    const started = performance.now();

    try {
      const res = await fetch(url, { cache: "no-store" });
      const elapsed = Math.round(performance.now() - started);
      setLatencyMs(elapsed);
      setCacheHeader(res.headers.get("X-Cache") ?? "—");

      if (!res.ok) return;

      if (targetMode === "optimized") {
        const detail = (await res.json()) as ScanDetailDto;
        setFindings(detail.findings);
      } else {
        const list = (await res.json()) as FindingDto[];
        setFindings(list);
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  const annualSavings = scan.totalMonthlySavings * 12;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            İdarə panelinə qayıt
          </Link>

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
            {isDemo && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--surface-subtle)] border border-[var(--border)]">
                Demo məlumatı
              </span>
            )}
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
          <a
            href={apiBase}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium hover:border-[var(--accent)]"
          >
            JSON API
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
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
              Bu skan üçün AI xülasəsi yaradılmayıb. Avtomatik Claude xülasəsini aktivləşdirmək üçün{" "}
              <code className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] font-mono text-xs">
                AI_API_KEY
              </code>{" "}
              mühit dəyişənini təyin edin.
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

      {/* Live Endpoint Mode Switcher (Cached vs Optimized) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Endpoint rejimi:
          </span>
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => loadEndpoint("optimized")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              mode === "optimized"
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)]"
            }`}
          >
            Optimallaşdırılmış (/optimized)
          </button>
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => loadEndpoint("findings")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              mode === "findings"
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)]"
            }`}
          >
            Keşlənmiş tapıntılar (/findings — 60s)
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span>
            Keş:{" "}
            <strong
              className={`font-mono ${
                cacheHeader === "HIT"
                  ? "text-[var(--savings)]"
                  : "text-[var(--foreground)]"
              }`}
            >
              {cacheHeader}
            </strong>
          </span>
          {latencyMs !== null && (
            <span className="font-mono">{latencyMs} ms</span>
          )}
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => loadEndpoint(mode)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] text-[var(--foreground)] cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Yenilə
          </button>
        </div>
      </div>

      {/* Findings Table */}
      <FindingsTable findings={findings} />
    </div>
  );
}

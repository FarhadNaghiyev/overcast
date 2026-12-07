"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Cloud,
  Download,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import type { CloudProvider } from "@/lib/core/types";
import {
  calculateFinOpsEstimate,
  SIMULATOR_PRESETS,
  type SimulatorInput,
} from "./data/landing-content";

function formatMoney(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function SavingsSimulator() {
  const [input, setInput] = useState<SimulatorInput>(SIMULATOR_PRESETS.azure);

  const spendId = useId();
  const diskId = useId();
  const ipId = useId();
  const vmId = useId();

  const estimate = useMemo(() => calculateFinOpsEstimate(input), [input]);

  function selectProvider(provider: CloudProvider) {
    setInput(SIMULATOR_PRESETS[provider]);
  }

  const maxCategorySavings = Math.max(
    1,
    estimate.vmSavings,
    estimate.diskSavings,
    estimate.ipSavings
  );

  return (
    <section
      id="simulator"
      aria-labelledby="simulator-heading"
      className="relative border-b border-[var(--border)] py-20 lg:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-block text-xs font-mono uppercase tracking-widest text-[#34d399]">
              02 · İnteraktiv FinOps Kalkulyatoru
            </span>
            <h2
              id="simulator-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--foreground)]"
            >
              Bulud hesab-fakturanızdakı qənaət potensialını yoxlayın
            </h2>
            <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
              Azure və ya AWS şablonunu seçib resurs sayını dəyişin — Overcast
              qayda mühərriki ilə aylıq, illik qənaəti və AI xülasə önizləməsini
              canlı görün.
            </p>
          </div>

          <div
            role="group"
            aria-label="Bulud provayderi şablonu"
            className="inline-flex p-1 rounded-xl border border-[var(--border-strong)] bg-[#11151d]/90 self-start"
          >
            {(["azure", "aws"] as const).map((provider) => {
              const active = input.provider === provider;
              return (
                <button
                  key={provider}
                  type="button"
                  onClick={() => selectProvider(provider)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-11 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#34d399] text-[#031911]"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Cloud className="w-4 h-4" aria-hidden="true" />
                  {provider === "azure" ? "Azure Şablonu" : "AWS CUR Şablonu"}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Controls */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-strong)] bg-[#11151d]/88 backdrop-blur-xl p-6 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor={spendId}
                  className="font-medium text-[var(--foreground)]"
                >
                  Aylıq ümumi bulud xərci
                </label>
                <span className="font-mono font-semibold text-[#38bdf8]">
                  {formatMoney(input.monthlySpend)}
                </span>
              </div>
              <input
                id={spendId}
                type="range"
                min={2000}
                max={60000}
                step={500}
                value={input.monthlySpend}
                onChange={(e) =>
                  setInput((prev) => ({
                    ...prev,
                    monthlySpend: Number(e.target.value),
                  }))
                }
                className="landing-range w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor={diskId}
                  className="font-medium text-[var(--foreground)]"
                >
                  Qoşulmamış disklər (100% qənaət)
                </label>
                <span className="font-mono font-semibold text-[#fbbf24]">
                  {input.unattachedDisks} ədəd
                </span>
              </div>
              <input
                id={diskId}
                type="range"
                min={0}
                max={30}
                step={1}
                value={input.unattachedDisks}
                onChange={(e) =>
                  setInput((prev) => ({
                    ...prev,
                    unattachedDisks: Number(e.target.value),
                  }))
                }
                className="landing-range w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor={ipId}
                  className="font-medium text-[var(--foreground)]"
                >
                  Boş Public / Elastic IP-lər (100% qənaət)
                </label>
                <span className="font-mono font-semibold text-[#38bdf8]">
                  {input.idleIps} ədəd
                </span>
              </div>
              <input
                id={ipId}
                type="range"
                min={0}
                max={40}
                step={1}
                value={input.idleIps}
                onChange={(e) =>
                  setInput((prev) => ({
                    ...prev,
                    idleIps: Number(e.target.value),
                  }))
                }
                className="landing-range w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor={vmId}
                  className="font-medium text-[var(--foreground)]"
                >
                  Böyük VM / EC2 (CPU &lt; 20%, ~50% qənaət)
                </label>
                <span className="font-mono font-semibold text-[#fb7185]">
                  {input.oversizedVms} ədəd
                </span>
              </div>
              <input
                id={vmId}
                type="range"
                min={0}
                max={20}
                step={1}
                value={input.oversizedVms}
                onChange={(e) =>
                  setInput((prev) => ({
                    ...prev,
                    oversizedVms: Number(e.target.value),
                  }))
                }
                className="landing-range w-full"
              />
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[var(--muted)]">Real nümunə CSV:</span>
              <a
                href="/api/sample-csv?provider=azure"
                download
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 rounded-lg border border-[var(--border)] bg-white/[0.03] text-[var(--foreground)] hover:border-[#38bdf8]/60"
              >
                <Download className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
                Azure CSV
              </a>
              <a
                href="/api/sample-csv?provider=aws"
                download
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 rounded-lg border border-[var(--border)] bg-white/[0.03] text-[var(--foreground)] hover:border-[#fbbf24]/60"
              >
                <Download className="w-3.5 h-3.5 text-[#fbbf24]" aria-hidden="true" />
                AWS CSV
              </a>
            </div>
          </div>

          {/* Right Live Output Readout */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border-strong)] bg-[#11151d]/88 backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-[#34d399]/35 bg-[#34d399]/10 p-4 space-y-1">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#34d399]">
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  Təxmini aylıq qənaət
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-[#34d399]">
                  {formatMoney(estimate.monthlySavings)}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[#090b10]/70 p-4 space-y-1">
                <span className="text-xs text-[var(--muted)] block">
                  İllik proqnoz (×12)
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-[var(--foreground)]">
                  {formatMoney(estimate.annualSavings)}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[#090b10]/70 p-4 space-y-1">
                <span className="text-xs text-[var(--muted)] block">
                  Aşkarlanan israf payı
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-[#fbbf24]">
                  {estimate.wastePercent.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Semantic Category Breakdown */}
            <div className="space-y-3">
              {[
                {
                  label: "OversizedVm (CPU < 20%)",
                  value: estimate.vmSavings,
                  barClass: "bg-[#fb7185]",
                },
                {
                  label: "UnattachedDisk",
                  value: estimate.diskSavings,
                  barClass: "bg-[#fbbf24]",
                },
                {
                  label: "IdlePublicIp",
                  value: estimate.ipSavings,
                  barClass: "bg-[#38bdf8]",
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#cbd5e1]">
                      {row.label}
                    </span>
                    <span className="font-mono font-semibold text-[var(--foreground)]">
                      {formatMoney(row.value)}/ay
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${row.barClass}`}
                      style={{
                        width: `${Math.min(100, (row.value / maxCategorySavings) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* AI Executive Summary Preview */}
            <div
              aria-live="polite"
              className="rounded-xl border border-[var(--border)] bg-[#090b10]/80 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38bdf8]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  AI FinOps Xülasəsi (Önizləmə)
                </span>
                <span className="text-[11px] font-mono text-[var(--muted)]">
                  Gemini / Claude uyğun
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                {estimate.aiPreview}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs font-mono text-[var(--muted)]">
                Cəmi {estimate.totalFindings} potensial tapıntı simulyasiya
                olunur
              </span>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-3 min-h-11 rounded-xl bg-[#34d399] text-[#031911] text-sm font-semibold hover:bg-[#4ade80] transition-colors"
              >
                Öz CSV faylınızla yoxlayın
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

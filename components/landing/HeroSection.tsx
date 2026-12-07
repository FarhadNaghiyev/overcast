import Link from "next/link";
import { ArrowRight, ShieldCheck, TrendingDown, UserPlus } from "lucide-react";
import { HERO_STRIP_METRICS, HERO_TELEMETRY } from "./data/landing-content";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative min-h-[calc(100svh-4rem)] flex flex-col justify-between border-b border-[var(--border)]"
    >
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-12 pb-10 lg:pt-20 lg:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-end flex-1">
        {/* Left Editorial Column — Immediately visible at opacity 1 */}
        <div className="lg:col-span-7 space-y-6 lg:pb-6">
          <div className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] bg-[#11151d]/85 backdrop-blur-md text-xs font-mono tracking-wide text-[#94a3b8]">
            <span className="inline-block w-2 h-2 rounded-full bg-[#34d399]" />
            <span>AZURE COST MANAGEMENT · AWS CUR · ZERO IAM</span>
          </div>

          <h1
            id="hero-heading"
            className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-tight leading-[1.03] text-[var(--foreground)]"
          >
            Bulud xərcindəki{" "}
            <span className="text-[#34d399]">gizli israfı</span> saniyələr
            içində görün.
          </h1>

          <p className="text-base sm:text-lg text-[#cbd5e1] max-w-2xl leading-relaxed">
            Overcast heç bir IAM açarı və ya bulud icazəsi tələb etmədən Azure
            və AWS CSV hesab-faktura export-larını oxuyur — qoşulmamış diskləri,
            boş Public IP-ləri və aşağı yüklü VM-ləri avtomatik aşkarlayır.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-12 rounded-xl bg-[#34d399] text-[#031911] font-semibold text-sm sm:text-base shadow-lg shadow-emerald-950/40 hover:bg-[#4ade80] transition-colors"
            >
              CSV Skanını Başlat
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-12 rounded-xl border border-[var(--border-strong)] bg-[#11151d]/80 backdrop-blur-md text-[var(--foreground)] font-medium text-sm sm:text-base hover:border-[#38bdf8]/60 hover:bg-[#171c26] transition-colors"
            >
              <UserPlus className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
              Pulsuz Hesab Yarat
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="w-4 h-4 text-[#34d399]"
                aria-hidden="true"
              />
              Məlumatlar yalnız sizin təhlükəsiz MongoDB bazanızda 24 saat saxlanılır
            </span>
          </div>
        </div>

        {/* Right Open Stage + Bottom Telemetry Readout Card */}
        <div className="lg:col-span-5 flex flex-col justify-end">
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[#11151d]/82 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
              <div className="space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#38bdf8]">
                  Nümunə Analiz Telemetriyası
                </span>
                <p className="text-sm font-mono font-medium text-[var(--foreground)] truncate">
                  {HERO_TELEMETRY.sourceFile}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#34d399]/15 text-[#34d399] border border-[#34d399]/30 shrink-0">
                {HERO_TELEMETRY.findingCount} tapıntı
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-xs text-[var(--muted)]">
                  Aylıq ümumi xərc
                </span>
                <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--foreground)]">
                  ${HERO_TELEMETRY.totalMonthlyCost.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 text-xs text-[#34d399]">
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  Aylıq qənaət
                </span>
                <div className="text-xl sm:text-2xl font-bold font-mono text-[#34d399]">
                  ${HERO_TELEMETRY.totalMonthlySavings.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border)] text-xs">
              <div>
                <span className="text-[var(--muted)] block">İllik proqnoz</span>
                <span className="font-mono font-semibold text-[var(--foreground)]">
                  ${HERO_TELEMETRY.annualSavings.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div>
                <span className="text-[var(--muted)] block">İsraf payı</span>
                <span className="font-mono font-semibold text-[#fbbf24]">
                  {HERO_TELEMETRY.wastePercent}
                </span>
              </div>
              <div>
                <span className="text-[var(--muted)] block">Provayder</span>
                <span className="font-mono font-semibold text-[#38bdf8]">
                  Azure
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Swiss Hairline Strip */}
      <div className="border-t border-[var(--border)] bg-[#090b10]/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono text-[var(--muted)]">
          {HERO_STRIP_METRICS.map((item, idx) => (
            <div key={item} className="flex items-center gap-2">
              <span className="text-[#34d399]">0{idx + 1}</span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

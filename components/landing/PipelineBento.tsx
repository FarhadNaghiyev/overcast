import { CheckCircle2, FileSpreadsheet, Layers, Sparkles } from "lucide-react";
import { GUARANTEE_METRICS, PIPELINE_STEPS } from "./data/landing-content";

const STEP_ICONS = [FileSpreadsheet, Layers, Sparkles] as const;

export function PipelineBento() {
  return (
    <>
      <section
        id="pipeline"
        aria-labelledby="pipeline-heading"
        className="relative border-b border-[var(--border)] py-20 lg:py-28"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-3">
            <span className="inline-block text-xs font-mono uppercase tracking-widest text-[#38bdf8]">
              03 · Təhlükəsiz &amp; Sürətli İş Axını
            </span>
            <h2
              id="pipeline-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--foreground)]"
            >
              CSV yükləməsindən AI icraçı xülasəsinə qədər 3 mərhələ
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PIPELINE_STEPS.map((item, index) => {
              const Icon = STEP_ICONS[index];
              return (
                <article
                  key={item.step}
                  className="rounded-2xl border border-[var(--border-strong)] bg-[#11151d]/85 backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`font-mono text-sm font-bold ${item.accentClass}`}
                      >
                        {item.step}
                      </span>
                      <span className="text-[11px] font-mono px-2.5 py-1 rounded-full border border-[var(--border)] bg-white/[0.03] text-[var(--muted)]">
                        {item.tag}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`w-5 h-5 shrink-0 ${item.accentClass}`}
                        aria-hidden="true"
                      />
                      <h3 className="font-display text-xl font-bold text-[var(--foreground)]">
                        {item.title}
                      </h3>
                    </div>

                    <p className="text-sm text-[#cbd5e1] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <ul className="space-y-2 pt-4 border-t border-[var(--border)] text-xs text-[var(--muted)]">
                    {item.highlights.map((bullet) => (
                      <li key={bullet} className="flex items-center gap-2">
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[#34d399] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="architecture"
        aria-labelledby="architecture-heading"
        className="relative border-b border-[var(--border)] py-16 lg:py-20 bg-[#090b10]/65 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#34d399]">
                04 · Texniki Zəmanət
              </span>
              <h2
                id="architecture-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--foreground)] mt-1"
              >
                İstehsala hazır FinOps arxitekturası
              </h2>
            </div>
            <p className="text-xs font-mono text-[var(--muted)]">
              Next.js App Router · MongoDB · Multi-Cloud CSV
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GUARANTEE_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-[var(--border)] bg-[#11151d]/80 p-5 space-y-2"
              >
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#34d399]">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-[var(--foreground)]">
                  {metric.label}
                </div>
                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  {metric.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

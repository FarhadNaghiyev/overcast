"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Cpu, Crosshair, Globe, HardDrive } from "lucide-react";
import {
  WASTE_RULES,
  type RuleChapterId,
  type WasteRuleShowcaseItem,
} from "./data/landing-content";
import { useLandingExperience } from "./LandingExperienceProvider";

const RULE_ICONS: Record<RuleChapterId, typeof HardDrive> = {
  disk: HardDrive,
  ip: Globe,
  vm: Cpu,
};

export function RulesShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { focusedRule, setFocusedRule, setActiveChapter } =
    useLandingExperience();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = sectionRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-rule-card]");
      cards.forEach((card) => {
        const ruleId = card.dataset.ruleCard as RuleChapterId | undefined;
        if (!ruleId) return;

        ScrollTrigger.create({
          trigger: card,
          start: "top 60%",
          end: "bottom 40%",
          onEnter: () => setActiveChapter(ruleId),
          onEnterBack: () => setActiveChapter(ruleId),
        });
      });
    }, root);

    return () => ctx.revert();
  }, [setActiveChapter]);

  function toggleFocus(rule: WasteRuleShowcaseItem) {
    setFocusedRule(focusedRule === rule.id ? null : rule.id);
  }

  return (
    <section
      id="rules"
      ref={sectionRef}
      aria-labelledby="rules-heading"
      className="relative border-b border-[var(--border)] py-20 lg:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left Sticky Editorial Column */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 space-y-5 rounded-2xl border border-[var(--border)] bg-[#0d1118]/85 backdrop-blur-xl p-6 sm:p-7">
            <span className="inline-block text-xs font-mono uppercase tracking-widest text-[#38bdf8]">
              01 · Deterministik FinOps Mühərriki
            </span>
            <h2
              id="rules-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[var(--foreground)]"
            >
              Hər hesab-fakturada təkrarlanan 3 əsas bulud israfı
            </h2>
            <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
              Səhifəni aşağı sürüşdürdükcə 3D telemetriya kamerası hər israf
              növünün üzərinə fokuslanır. İstənilən qayda kartına klikləyərək 3D
              artefaktı birbaşa yaxından yoxlaya bilərsiniz.
            </p>

            <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center gap-2 text-xs">
              {WASTE_RULES.map((rule) => {
                const isPinned = focusedRule === rule.id;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => toggleFocus(rule)}
                    aria-pressed={isPinned}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-11 rounded-lg border font-mono transition-colors cursor-pointer ${
                      isPinned
                        ? `${rule.accentBorderClass} bg-white/[0.08] text-[var(--foreground)]`
                        : "border-[var(--border)] bg-white/[0.03] text-[var(--muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    {rule.code} · {rule.category}
                  </button>
                );
              })}
              {focusedRule && (
                <button
                  type="button"
                  onClick={() => setFocusedRule(null)}
                  className="inline-flex items-center px-3 py-2 min-h-11 rounded-lg text-xs font-medium text-[#34d399] hover:underline cursor-pointer"
                >
                  Sərbəst kamera
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Rule Chapters Column */}
        <div className="lg:col-span-7 space-y-6">
          {WASTE_RULES.map((rule) => {
            const Icon = RULE_ICONS[rule.id];
            const isPinned = focusedRule === rule.id;

            return (
              <article
                key={rule.id}
                data-rule-card={rule.id}
                className={`rounded-2xl border bg-[#11151d]/84 backdrop-blur-xl p-6 sm:p-7 transition-colors ${
                  isPinned
                    ? rule.accentBorderClass
                    : "border-[var(--border-strong)] hover:border-white/25"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border ${rule.accentBadgeClass}`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="text-[11px] font-mono text-[var(--muted)] block">
                          QAYDA {rule.code} · {rule.subtitle}
                        </span>
                        <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--foreground)]">
                          {rule.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-mono font-semibold ${rule.accentBadgeClass}`}
                    >
                      {rule.savingsBadge}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFocus(rule)}
                      aria-pressed={isPinned}
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-11 rounded-lg border border-[var(--border)] bg-white/[0.04] text-xs font-medium text-[var(--foreground)] hover:bg-white/[0.09] cursor-pointer"
                    >
                      <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                      {isPinned ? "Fokusdan çıx" : "3D Fokus"}
                    </button>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#cbd5e1] leading-relaxed mb-5">
                  {rule.description}
                </p>

                <div className="rounded-xl border border-[var(--border)] bg-[#090b10]/80 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-[var(--muted)] block">
                      Nümunə resurs
                    </span>
                    <span className="font-mono font-semibold text-[var(--foreground)] break-all">
                      {rule.exampleResource}
                    </span>
                    <span className="block text-[11px] text-[var(--muted)]">
                      {rule.exampleType}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[var(--muted)] block">
                      Aylıq xərc → Qənaət
                    </span>
                    <span className="font-mono font-semibold text-[var(--foreground)]">
                      ${rule.exampleMonthlyCost.toFixed(2)} →{" "}
                      <span className={rule.accentTextClass}>
                        ${rule.exampleMonthlySavings.toFixed(2)}/ay
                      </span>
                    </span>
                    <span className="block text-[11px] text-[var(--muted)]">
                      {rule.exampleMetric}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[var(--muted)] block">Tövsiyə</span>
                    <span className="font-medium text-[#34d399] block">
                      {rule.recommendation}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

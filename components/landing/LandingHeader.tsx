"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CloudLightning, LogIn, Menu, X } from "lucide-react";
import { useLandingExperience } from "./LandingExperienceProvider";

const NAV_LINKS = [
  { href: "#rules", label: "Qaydalar" },
  { href: "#simulator", label: "Simulyator" },
  { href: "#pipeline", label: "Axın" },
  { href: "#architecture", label: "Arxitektura" },
] as const;

export function LandingHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollToSection } = useLandingExperience();

  function handleAnchorClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) {
    e.preventDefault();
    setMobileOpen(false);
    scrollToSection(href);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[#090b10]/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-3 font-semibold tracking-tight text-[var(--foreground)] min-h-11"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#34d399]/15 border border-[#34d399]/40 text-[#34d399]">
            <CloudLightning className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-base font-bold tracking-tight">
              Overcast
            </span>
            <span className="text-[11px] font-mono text-[var(--muted)]">
              FINOPS OBSERVATORY
            </span>
          </span>
        </Link>

        <nav
          aria-label="Səhifə bölmələri"
          className="hidden md:flex items-center gap-1"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchorClick(e, item.href)}
              className="inline-flex items-center px-3.5 py-2 min-h-11 rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-white/[0.05] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-11 rounded-lg border border-[var(--border-strong)] bg-white/[0.04] text-sm font-medium text-[var(--foreground)] hover:border-[#38bdf8]/60 hover:bg-white/[0.08] transition-colors"
          >
            <LogIn className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
            Daxil ol
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-11 rounded-lg bg-[#34d399] text-[#031911] text-sm font-semibold hover:bg-[#4ade80] transition-colors"
          >
            İdarə paneli
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="landing-mobile-menu"
          aria-label={mobileOpen ? "Menyunu bağla" : "Menyunu aç"}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[var(--border-strong)] bg-white/[0.04] text-[var(--foreground)]"
        >
          {mobileOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="landing-mobile-menu"
          className="md:hidden border-t border-[var(--border)] bg-[#090b10]/95 backdrop-blur-xl px-4 py-4 space-y-2"
        >
          <nav aria-label="Mobil naviqasiya" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleAnchorClick(e, item.href)}
                className="inline-flex items-center px-3 py-2.5 min-h-11 rounded-lg text-sm font-medium text-[var(--foreground)] hover:bg-white/[0.06]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="pt-2 border-t border-[var(--border)] grid grid-cols-2 gap-2">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-11 rounded-lg border border-[var(--border-strong)] bg-white/[0.04] text-sm font-medium text-[var(--foreground)]"
            >
              <LogIn className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
              Daxil ol
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-11 rounded-lg bg-[#34d399] text-[#031911] text-sm font-semibold"
            >
              İdarə paneli
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

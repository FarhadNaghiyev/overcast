"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CloudLightning, Activity, Database, Sparkles, LayoutDashboard } from "lucide-react";

type HealthState = "checking" | "healthy" | "unhealthy";

function NavLinks({ activePath }: { activePath?: string }) {
  const isHome = activePath === "/";
  const isDemo = activePath === "/scans/demo";

  return (
    <nav aria-label="Əsas naviqasiya" className="hidden sm:flex items-center gap-1">
      <Link
        href="/"
        aria-current={isHome ? "page" : undefined}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isHome
            ? "bg-[var(--surface-subtle)] text-[var(--accent)]"
            : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
        }`}
      >
        <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
        İdarə paneli
      </Link>
      <Link
        href="/scans/demo"
        aria-current={isDemo ? "page" : undefined}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isDemo
            ? "bg-[var(--surface-subtle)] text-[var(--accent)]"
            : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
        }`}
      >
        <Sparkles className="w-4 h-4" aria-hidden="true" />
        Demo skan
      </Link>
    </nav>
  );
}

function ActiveNavLinks() {
  const pathname = usePathname();
  return <NavLinks activePath={pathname} />;
}

export function Navbar() {
  const [health, setHealth] = useState<HealthState>("checking");

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        const res = await fetch("/actuator/health/readiness", {
          cache: "no-store",
        });
        if (!active) return;
        setHealth(res.ok ? "healthy" : "unhealthy");
      } catch {
        if (!active) return;
        setHealth("unhealthy");
      }
    }

    void checkHealth();
    const timer = setInterval(checkHealth, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-semibold text-base tracking-tight text-[var(--foreground)]"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)]">
              <CloudLightning className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span>Overcast</span>
              <span className="text-[11px] font-normal text-[var(--muted)]">
                FinOps Analitikası
              </span>
            </span>
          </Link>

          <Suspense fallback={<NavLinks />}>
            <ActiveNavLinks />
          </Suspense>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/scans/demo"
            className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--surface-subtle)] text-[var(--foreground)]"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Demo
          </Link>

          <a
            href="/actuator/health/readiness"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-medium"
            title="MongoDB hazırlıq yoxlaması (/actuator/health/readiness)"
          >
            {health === "checking" && (
              <>
                <Activity
                  className="w-3.5 h-3.5 animate-pulse text-[var(--muted)]"
                  aria-hidden="true"
                />
                <span className="text-[var(--muted)]">Yoxlanılır...</span>
              </>
            )}
            {health === "healthy" && (
              <>
                <Database
                  className="w-3.5 h-3.5 text-[var(--savings)]"
                  aria-hidden="true"
                />
                <span className="text-[var(--savings)]">MongoDB aktivdir</span>
              </>
            )}
            {health === "unhealthy" && (
              <>
                <Database
                  className="w-3.5 h-3.5 text-[var(--danger)]"
                  aria-hidden="true"
                />
                <span className="text-[var(--danger)]">MongoDB əlçatan deyil</span>
              </>
            )}
          </a>
        </div>
      </div>
    </header>
  );
}

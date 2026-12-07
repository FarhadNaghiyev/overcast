"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Activity,
  Building2,
  CloudLightning,
  Database,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import type { AuthContextDto } from "@/lib/core/types";

type HealthState = "checking" | "healthy" | "unhealthy";

const NAV_ITEMS = [
  { href: "/dashboard", label: "İdarə paneli", icon: LayoutDashboard },
  { href: "/history", label: "Tarixçə", icon: History },
  { href: "/organizations", label: "Təşkilatlar", icon: Building2 },
] as const;

function NavLinks({ activePath }: { activePath?: string }) {
  return (
    <nav aria-label="Əsas naviqasiya" className="hidden md:flex items-center gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = activePath === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? "bg-[var(--surface-subtle)] text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveNavLinks({
  onRouteChange,
}: {
  onRouteChange: (pathname: string) => void;
}) {
  const pathname = usePathname();
  useEffect(() => {
    onRouteChange(pathname);
  }, [pathname, onRouteChange]);

  return <NavLinks activePath={pathname} />;
}

export function Navbar() {
  const router = useRouter();
  const [health, setHealth] = useState<HealthState>("checking");
  const [auth, setAuth] = useState<AuthContextDto | null>(null);
  const [routeKey, setRouteKey] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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

  useEffect(() => {
    let active = true;
    async function loadMe() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          setAuth(null);
          return;
        }
        const payload = (await res.json()) as AuthContextDto;
        if (active) setAuth(payload);
      } catch {
        if (active) setAuth(null);
      }
    }
    void loadMe();
    return () => {
      active = false;
    };
  }, [routeKey]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAuth(null);
      setMobileOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const activeOrg = auth?.organizations.find(
    (org) => org.id === auth.activeOrganizationId
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/dashboard"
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
            <ActiveNavLinks onRouteChange={setRouteKey} />
          </Suspense>
        </div>

        <div className="flex items-center gap-2.5">
          {activeOrg && (
            <Link
              href="/organizations"
              title={`Aktiv təşkilat: ${activeOrg.name}`}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)] transition-colors max-w-48 truncate"
            >
              <Building2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
              <span className="truncate">{activeOrg.name}</span>
            </Link>
          )}

          <div
            role="status"
            aria-live="polite"
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-medium select-none"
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
          </div>

          {auth && (
            <div className="hidden md:flex items-center gap-2 pl-1">
              <span className="text-xs text-[var(--muted)] max-w-36 truncate" title={auth.user.email}>
                {auth.user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--foreground)] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Çıxış
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Menyunu bağla" : "Menyunu aç"}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--foreground)]"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-2">
          <nav aria-label="Mobil naviqasiya" className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                  routeKey === href
                    ? "bg-[var(--surface-subtle)] text-[var(--accent)]"
                    : "text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>

          {auth && (
            <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-medium truncate">{auth.user.name}</p>
                <p className="text-[var(--muted)] truncate">{auth.user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] text-xs font-medium text-[var(--danger)]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Çıxış
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

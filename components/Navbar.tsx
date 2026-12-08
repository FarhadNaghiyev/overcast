"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  Building2,
  Check,
  ChevronsUpDown,
  CloudLightning,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import type { AuthContextDto } from "@/lib/core/types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "İdarə paneli", icon: LayoutDashboard },
  { href: "/history", label: "Skan tarixçəsi", icon: History },
  { href: "/organizations", label: "Təşkilatlar", icon: Building2 },
] as const;

function SidebarNavList({
  activePath,
  onNavigate,
}: {
  activePath?: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Əsas naviqasiya" className="flex flex-col gap-1.5">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive =
          activePath === href ||
          (href === "/history" && activePath?.startsWith("/scans/"));

        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`group flex items-center justify-between gap-2.5 px-3.5 py-2.5 min-h-11 rounded-xl text-sm transition-all ${
              isActive
                ? "bg-emerald-50/90 text-[var(--accent)] font-semibold border border-emerald-200/70 shadow-[0_1px_2px_rgba(4,120,87,0.06)]"
                : "text-[var(--muted)] font-medium border border-transparent hover:text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive
                    ? "text-[var(--accent)]"
                    : "text-[var(--muted)] group-hover:text-[var(--foreground)]"
                }`}
                aria-hidden="true"
              />
              <span>{label}</span>
            </span>
            {isActive && (
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)]"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveNavList({
  onRouteChange,
  onNavigate,
}: {
  onRouteChange: (pathname: string) => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  useEffect(() => {
    onRouteChange(pathname);
  }, [pathname, onRouteChange]);

  return <SidebarNavList activePath={pathname} onNavigate={onNavigate} />;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "O";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const router = useRouter();
  const [auth, setAuth] = useState<AuthContextDto | null>(null);
  const [routeKey, setRouteKey] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [switchingOrgId, setSwitchingOrgId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const orgMenuRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (!orgMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        orgMenuRef.current &&
        !orgMenuRef.current.contains(e.target as Node)
      ) {
        setOrgMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [orgMenuOpen]);

  async function handleSelectOrg(orgId: string) {
    if (!auth || orgId === auth.activeOrganizationId || switchingOrgId) {
      setOrgMenuOpen(false);
      return;
    }

    setSwitchingOrgId(orgId);
    try {
      const res = await fetch("/api/organizations/active", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: orgId }),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) {
        setAuth((prev) =>
          prev ? { ...prev, activeOrganizationId: orgId } : prev
        );
        setOrgMenuOpen(false);
        setMobileOpen(false);
        router.refresh();
      }
    } finally {
      setSwitchingOrgId(null);
    }
  }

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

  const activeOrg =
    auth?.organizations.find((org) => org.id === auth.activeOrganizationId) ??
    auth?.organizations[0] ??
    null;

  return (
    <>
      {/* Desktop Fixed Light-Mode Sidebar Workbench */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[264px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--border)] bg-white/88 backdrop-blur-xl z-30">
        {/* Brand Header */}
        <div className="px-5 h-16 border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-3 tracking-tight text-[var(--foreground)]"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#10b981] to-[#047857] text-white shadow-[0_6px_16px_-4px_rgba(16,185,129,0.5)]">
              <CloudLightning className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="flex items-center gap-2">
              <span className="font-display font-extrabold text-lg tracking-tight">
                Overcast
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent)] border border-emerald-200/80">
                FinOps
              </span>
            </span>
          </Link>
        </div>

        {/* Workspace Switcher + Primary Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          {auth && activeOrg && (
            <div ref={orgMenuRef} className="relative space-y-1.5">
              <span className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--muted)]">
                Aktiv Təşkilat
              </span>
              <button
                type="button"
                onClick={() => setOrgMenuOpen((prev) => !prev)}
                aria-expanded={orgMenuOpen}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 hover:bg-[var(--surface)] hover:border-emerald-300 transition-colors text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)] shrink-0">
                    <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[var(--foreground)] truncate">
                      {activeOrg.name}
                    </span>
                    <span className="block text-[10px] text-[var(--muted)]">
                      {activeOrg.memberCount} üzv ·{" "}
                      {activeOrg.role === "owner" ? "Sahib" : "Üzv"}
                    </span>
                  </span>
                </span>
                <ChevronsUpDown
                  className="w-3.5 h-3.5 text-[var(--muted)] shrink-0"
                  aria-hidden="true"
                />
              </button>

              {orgMenuOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl p-1.5 space-y-1">
                  <div className="max-h-52 overflow-y-auto space-y-0.5">
                    {auth.organizations.map((org) => {
                      const isSelected = org.id === activeOrg.id;
                      const isBusy = switchingOrgId === org.id;
                      return (
                        <button
                          key={org.id}
                          type="button"
                          onClick={() => void handleSelectOrg(org.id)}
                          disabled={Boolean(switchingOrgId)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                              : "text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
                          }`}
                        >
                          <span className="truncate">{org.name}</span>
                          {isBusy ? (
                            <Loader2
                              className="w-3.5 h-3.5 animate-spin shrink-0"
                              aria-hidden="true"
                            />
                          ) : isSelected ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                  <div className="pt-1 border-t border-[var(--border)]">
                    <Link
                      href="/organizations"
                      onClick={() => setOrgMenuOpen(false)}
                      className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                    >
                      <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Təşkilatları idarə et
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <span className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--muted)]">
              İş Sahəsi
            </span>
            <Suspense fallback={<SidebarNavList />}>
              <ActiveNavList onRouteChange={setRouteKey} />
            </Suspense>
          </div>
        </div>

        {/* Bottom Dock: Privacy Badge + User Profile */}
        <div className="p-4 border-t border-[var(--border)] space-y-3 shrink-0 bg-white/70">
          <div className="rounded-2xl border border-emerald-200/80 bg-[var(--accent-soft)]/70 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent)]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sıfır IAM · 24s Məxfilik</span>
            </div>
            <p className="text-[11px] text-[var(--muted)] leading-snug">
              Hesabatlar 24 saat sonra avtomatik silinir.
            </p>
          </div>

          {auth && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 text-white text-xs font-bold shrink-0 shadow-xs"
                >
                  {getUserInitials(auth.user.name)}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--foreground)] truncate">
                    {auth.user.name}
                  </p>
                  <p className="text-[11px] text-[var(--muted)] truncate">
                    {auth.user.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label="Çıxış"
                title="Çıxış"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-colors cursor-pointer disabled:opacity-60 shrink-0"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Sticky Top Header + Drawer */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-[var(--border)] bg-white/90 backdrop-blur-xl">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-[var(--foreground)]"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#10b981] to-[#047857] text-white shadow-sm">
              <CloudLightning className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-display font-extrabold text-base">
              Overcast
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {activeOrg && (
              <Link
                href="/organizations"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-200 bg-[var(--accent-soft)] text-xs font-medium text-[var(--accent)] max-w-44 truncate"
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{activeOrg.name}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Menyunu bağla" : "Menyunu aç"}
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] cursor-pointer"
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
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-4">
            <Suspense
              fallback={
                <SidebarNavList onNavigate={() => setMobileOpen(false)} />
              }
            >
              <ActiveNavList
                onRouteChange={setRouteKey}
                onNavigate={() => setMobileOpen(false)}
              />
            </Suspense>

            {auth && activeOrg && auth.organizations.length > 1 && (
              <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)]">
                  Təşkilatı dəyiş
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {auth.organizations.map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => void handleSelectOrg(org.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        org.id === activeOrg.id
                          ? "border-emerald-300 bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                          : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--foreground)]"
                      }`}
                    >
                      {org.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {auth && (
              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 text-white text-xs font-bold shrink-0"
                  >
                    {getUserInitials(auth.user.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{auth.user.name}</p>
                    <p className="text-[var(--muted)] truncate">
                      {auth.user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold text-[var(--danger)] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Çıxış
                </button>
              </div>
            )}
          </div>
        )}
      </header>
    </>
  );
}

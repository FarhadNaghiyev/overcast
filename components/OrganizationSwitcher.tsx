"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Check,
  ChevronDown,
  Loader2,
  Settings2,
  Users,
} from "lucide-react";
import type { OrganizationDto } from "@/lib/core/types";

interface OrganizationSwitcherProps {
  organizations: OrganizationDto[];
  activeOrganizationId: string | null;
}

export function OrganizationSwitcher({
  organizations,
  activeOrganizationId,
}: OrganizationSwitcherProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeOrg =
    organizations.find((org) => org.id === activeOrganizationId) ??
    organizations[0] ??
    null;

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  async function handleSelect(orgId: string) {
    if (orgId === activeOrganizationId || switchingId) {
      setOpen(false);
      return;
    }
    setSwitchingId(orgId);
    setError(null);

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

      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(payload?.error || "Təşkilat dəyişdirilə bilmədi.");
        return;
      }

      setOpen(false);
      router.refresh();
    } catch {
      setError(
        "Bağlantı zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin."
      );
    } finally {
      setSwitchingId(null);
    }
  }

  if (!activeOrg) {
    return null;
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Aktiv təşkilatı dəyiş"
        className="inline-flex items-center gap-2.5 px-3.5 py-2 min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs hover:border-emerald-300 transition-colors text-xs font-medium text-[var(--foreground)] cursor-pointer"
      >
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)] shrink-0">
          <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
        <span className="font-semibold max-w-44 truncate">{activeOrg.name}</span>
        <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[10px] font-mono text-[var(--muted)]">
          <Users className="w-3 h-3" aria-hidden="true" />
          {activeOrg.memberCount}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--muted)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-30 w-72 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl p-2 space-y-1.5">
          <div className="px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--muted)]">
            Təşkilatlarınız ({organizations.length})
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1">
            {organizations.map((org) => {
              const isSelected = org.id === activeOrg.id;
              const isBusy = switchingId === org.id;
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => void handleSelect(org.id)}
                  disabled={Boolean(switchingId)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                      : "text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="truncate">{org.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[var(--border)] text-[10px] font-medium text-[var(--muted)] shrink-0">
                      {org.role === "owner" ? "Sahib" : "Üzv"}
                    </span>
                  </span>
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

          {error && (
            <p role="alert" className="px-2.5 text-[11px] text-[var(--danger)]">
              {error}
            </p>
          )}

          <div className="pt-1.5 border-t border-[var(--border)]">
            <Link
              href="/organizations"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                Üzvləri və təşkilatları idarə et
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
